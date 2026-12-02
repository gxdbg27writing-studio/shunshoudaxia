/**
 * 语音输入适配层：原生壳走系统识别，网页走 Web Speech API。
 * 只返回识别文本，不保存音频、不自动提交；失败统一抛 VoiceError，界面给降级路径。
 */
import { Capacitor } from '@capacitor/core';

export type VoiceErrorCode =
  'unsupported' | 'permission' | 'no-speech' | 'network' | 'microphone' | 'busy' | 'unknown';

export class VoiceError extends Error {
  code: VoiceErrorCode;
  constructor(code: VoiceErrorCode, message: string = code) {
    super(message);
    this.code = code;
    this.name = 'VoiceError';
  }
}

export interface VoiceHandle {
  stop: () => Promise<void>;
}

interface WebRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: WebResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface WebResultEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

type WebRecognitionCtor = new () => WebRecognition;

function webCtor(): WebRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: WebRecognitionCtor;
    webkitSpeechRecognition?: WebRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function voiceSupported(): boolean {
  return Capacitor.isNativePlatform() || Boolean(webCtor());
}

function webError(code: string): VoiceError {
  if (code === 'not-allowed' || code === 'service-not-allowed') return new VoiceError('permission');
  if (code === 'no-speech') return new VoiceError('no-speech');
  if (code === 'network') return new VoiceError('network');
  if (code === 'audio-capture') return new VoiceError('microphone');
  if (code === 'language-not-supported') return new VoiceError('unsupported');
  return new VoiceError('unknown', code);
}

/**
 * 开始一次识别，resolve 后返回停止句柄；最终文本通过 onResult 回调。
 * 原生端优先系统识别，网页端要求浏览器支持 Web Speech API。
 */
export async function startVoice(
  lang: string,
  onResult: (text: string) => void,
  onListeningChange: (listening: boolean) => void,
): Promise<VoiceHandle> {
  if (Capacitor.isNativePlatform()) return startNative(lang, onResult, onListeningChange);
  return startWeb(lang, onResult, onListeningChange);
}

async function startNative(
  lang: string,
  onResult: (text: string) => void,
  onListeningChange: (listening: boolean) => void,
): Promise<VoiceHandle> {
  const { SpeechRecognition } = await import('@capacitor-community/speech-recognition');
  try {
    const available = await SpeechRecognition.available();
    if (!available.available) throw new VoiceError('unsupported');
    const permission = await SpeechRecognition.checkPermissions();
    if (permission.speechRecognition !== 'granted') {
      const requested = await SpeechRecognition.requestPermissions();
      if (requested.speechRecognition !== 'granted') throw new VoiceError('permission');
    }
    onListeningChange(true);
    let stopped = false;
    const startPromise = SpeechRecognition.start({
      language: lang,
      maxResults: 1,
      partialResults: false,
      popup: false,
    });
    startPromise
      .then((result) => {
        const text = result.matches?.[0]?.trim();
        if (text) onResult(text);
      })
      .catch((err: unknown) => {
        console.warn('[voice] native recognition failed', err);
      })
      .finally(() => {
        onListeningChange(false);
      });
    return {
      stop: async () => {
        if (stopped) return;
        stopped = true;
        try {
          await SpeechRecognition.stop();
        } finally {
          onListeningChange(false);
        }
      },
    };
  } catch (err) {
    onListeningChange(false);
    if (err instanceof VoiceError) throw err;
    throw new VoiceError('unknown', String(err));
  }
}

async function startWeb(
  lang: string,
  onResult: (text: string) => void,
  onListeningChange: (listening: boolean) => void,
): Promise<VoiceHandle> {
  const Ctor = webCtor();
  if (!Ctor) throw new VoiceError('unsupported');
  const recognition = new Ctor();
  recognition.lang = lang;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalText = '';
  let settled = false;
  let rejectStart: ((err: VoiceError) => void) | null = null;
  let resolveStart: (() => void) | null = null;

  const started = new Promise<void>((resolve, reject) => {
    resolveStart = resolve;
    rejectStart = reject;
  });

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const item = event.results[i];
      if (!item) continue;
      if (item.isFinal) finalText += item[0].transcript;
      else interim += item[0].transcript;
    }
    if (interim && finalText) finalText += '';
  };
  recognition.onerror = (event) => {
    const err = webError(event.error);
    if (!settled) {
      settled = true;
      rejectStart?.(err);
    }
    onListeningChange(false);
  };
  recognition.onend = () => {
    onListeningChange(false);
    if (!settled) {
      settled = true;
      resolveStart?.();
    }
    const text = finalText.trim();
    if (text) onResult(text);
  };

  try {
    recognition.start();
    onListeningChange(true);
    // 浏览器不会在 start() 立刻抛权限错误；短暂等待首个事件，
    // 让组件能区分“已开始”与“启动即失败”，又不拖住点击。
    await Promise.race([started, new Promise((resolve) => setTimeout(resolve, 120))]);
  } catch (err) {
    onListeningChange(false);
    if (err instanceof VoiceError) throw err;
    throw new VoiceError('unknown', String(err));
  }

  return {
    stop: async () => {
      try {
        recognition.stop();
      } catch {
        recognition.abort();
      }
    },
  };
}
