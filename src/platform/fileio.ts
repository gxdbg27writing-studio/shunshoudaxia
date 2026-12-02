import { invoke } from '@tauri-apps/api/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { isCapacitor, isTauri } from './storage/backend';

/**
 * 保存一个文本文件。
 * - 桌面 Tauri：调 Rust 命令写进系统下载目录，返回绝对路径
 * - 安卓 APK：写进应用文档目录，再拉起系统分享面板，让用户自己选保存位置
 * - 浏览器 PWA：走 blob 下载，拿不到真实路径（返回 null）
 */
export async function saveTextFile(
  name: string,
  text: string,
  mime = 'application/json',
  shareTitle = '顺手大匣 · 数据备份',
): Promise<string | null> {
  if (isTauri()) {
    return invoke<string>('save_text', { name, content: text });
  }

  if (isCapacitor()) {
    // 写应用缓存目录：安卓 10+ 分区存储下公共 Documents 不可直接写，
    // 缓存目录无需权限，且 Capacitor 的 FileProvider 已暴露 cache-path，可分享出去。
    const { uri } = await Filesystem.writeFile({
      path: name,
      data: text,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: name,
      text: shareTitle,
      url: uri,
      dialogTitle: '保存文件',
    });
    return uri;
  }

  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return null;
}
