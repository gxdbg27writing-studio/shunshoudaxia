/** 应用元信息：版本号、仓库地址、许可证。改版本时这里与 package.json 一起改。 */
export const APP_VERSION = '1.0.4';
export const BUILD_ID = (import.meta.env.VITE_BUILD_ID as string | undefined) ?? '';
export const REPO_URL = 'https://github.com/gxdbg27writing-studio/shunshoudaxia';
export const LICENSE = 'GPL-3.0-or-later';
