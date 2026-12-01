/**
 * 版本检查：只在用户点「检查更新」时请求一次 GitHub，平常不发任何网络请求。
 * 取 releases，没有 release 就退到 tags；取到的最新版本比当前新才提示下载。
 */
import { APP_VERSION, REPO_URL } from '../ui/app-meta';

const API = 'https://api.github.com/repos/gxdbg27writing-studio/shunshoudaxia';

export interface UpdateResult {
  ok: boolean;
  latest?: string;
  url?: string;
  newer?: boolean;
}

function cmp(a: string, b: string): number {
  const pa = a.replace(/^v/, '').split('.').map(Number);
  const pb = b.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

async function getJson(path: string, signal: AbortSignal): Promise<unknown> {
  const res = await fetch(`${API}${path}`, {
    headers: { Accept: 'application/vnd.github+json' },
    signal,
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  return res.json();
}

export async function checkUpdate(): Promise<UpdateResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    let tag = '';
    let url = REPO_URL + '/releases';

    const releases = (await getJson('/releases', ctrl.signal)) as {
      tag_name?: string;
      html_url?: string;
      draft?: boolean;
    }[];
    const rel = Array.isArray(releases) ? releases.find((r) => !r.draft) : undefined;
    if (rel?.tag_name) {
      tag = rel.tag_name;
      url = rel.html_url ?? url;
    } else {
      const tags = (await getJson('/tags', ctrl.signal)) as { name?: string }[];
      if (!Array.isArray(tags) || !tags.length) return { ok: true };
      tag = tags[0].name ?? '';
    }

    if (!tag) return { ok: true };
    return { ok: true, latest: tag.replace(/^v/, ''), url, newer: cmp(tag, APP_VERSION) > 0 };
  } catch (err) {
    console.warn('[update] 检查失败', err);
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}
