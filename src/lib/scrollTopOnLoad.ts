/**
 * 刷新时回到页面顶部（Hero 区）
 *
 * 原先写在 index.html 的内联 <script> 里，会被 CSP 的 script-src 'self' 拦截，
 * 因此改为模块化引入。
 * 修正：带 hash 的链接（如 /#contact）不再被强制拉回顶部。
 */
export function scrollTopOnLoad(): void {
  if (typeof window === 'undefined') return;
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  if (window.location.hash) return; // 分享出去的锚点链接要能正常定位
  window.addEventListener(
    'load',
    () => {
      window.scrollTo(0, 0);
    },
    { once: true },
  );
}
