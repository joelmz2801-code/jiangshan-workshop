/**
 * 资源路径助手
 *
 * vite.config.ts 使用 base: './'，所以 public 下的资源必须走相对路径，
 * 否则部署到 GitHub Pages 子路径时会 404。
 * 统一用 asset() 生成，避免代码里混用 '/assets/x.jpg' 与 './assets/x.jpg'。
 */
const RAW_BASE = import.meta.env.BASE_URL || './';
const BASE = RAW_BASE.endsWith('/') ? RAW_BASE : `${RAW_BASE}/`;

export function asset(path: string): string {
  return `${BASE}${path.replace(/^\/+/, '')}`;
}
