import { useEffect, useRef } from 'react';
import { scrollToAnchor } from '@/lib/utils';

/**
 * 平滑滚动 hook — 桌面端接管 wheel/键盘滚动
 * 用 easeInOutCubic 缓动曲线实现减速缓冲，一滚跳一页
 * 移动端不接管 wheel（由 CSS scroll-snap 处理），但仍拦截锚点点击
 *
 * 重要修正：如果某个区块比视口还高（笔记本小屏、字体放大、内容变多），
 * 原来的实现会无条件 preventDefault，导致该区块下半部分永远看不到。
 * 现在只有在区块内容已经滚到尽头时才整页跳转。
 */

// easeInOutCubic 缓动：两端慢、中间快，过渡自然流畅
const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// 动画时长（ms）— 控制减速缓冲的持续时间
const DURATION = 600;
// wheel 冷却期（ms）— 动画结束后短暂忽略惯性滚动
const COOLDOWN = 140;
// wheel 最小触发阈值 — 忽略微小滚动
const WHEEL_THRESHOLD = 5;
// 边缘判定容差（px）
const EDGE_TOLERANCE = 2;

const FORM_SELECTOR = 'textarea, input, select, [contenteditable="true"], [data-native-scroll]';

export function useSmoothScroll() {
  const isAnimating = useRef(false);
  const cooldownTimer = useRef<number | null>(null);

  // 锚点点击拦截 — 所有设备生效（桌面+移动），不依赖 React onClick
  useEffect(() => {
    const handleAnchorClick = (e: MouseEvent) => {
      if (e.button !== 0) return;
      // 允许 Ctrl/Cmd/Shift + 点击的原生行为（新标签页等）
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement;
      const anchor = target.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#' || !href.startsWith('#')) return;
      if (anchor.target === '_blank') return;
      if (!document.querySelector(href)) return;
      e.preventDefault();
      scrollToAnchor(href);
    };
    document.addEventListener('click', handleAnchorClick, true);
    return () => document.removeEventListener('click', handleAnchorClick, true);
  }, []);

  useEffect(() => {
    // 仅桌面端（精细指针）且未偏好减少动画时接管 wheel/键盘
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (!isFinePointer || prefersReducedMotion) return;

    /** 获取所有滚动目标页（按 DOM 顺序） */
    const getPages = (): HTMLElement[] =>
      Array.from(
        document.querySelectorAll<HTMLElement>('main > section, footer'),
      );

    /** 距离当前 scrollY 最近的页面索引（用于整页吸附） */
    const getNearestIndex = (pages: HTMLElement[]): number => {
      const scrollY = window.scrollY;
      let closest = 0;
      let minDist = Infinity;
      pages.forEach((page, i) => {
        const dist = Math.abs(scrollY - page.offsetTop);
        if (dist < minDist) {
          minDist = dist;
          closest = i;
        }
      });
      return closest;
    };

    /** 视口顶部实际落在哪一页里 */
    const getContainingIndex = (pages: HTMLElement[]): number => {
      const y = window.scrollY + 1;
      for (let i = pages.length - 1; i >= 0; i -= 1) {
        if (y >= pages[i].offsetTop) return i;
      }
      return 0;
    };

    /** 用缓动曲线平滑滚动到目标页面 */
    const scrollToIndex = (targetIndex: number) => {
      const pages = getPages();
      if (targetIndex < 0 || targetIndex >= pages.length) return;

      const target = pages[targetIndex];
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const targetY = Math.min(target.offsetTop, Math.max(maxScroll, 0));
      const startY = window.scrollY;
      const distance = targetY - startY;
      if (Math.abs(distance) < 2) return;

      const startTime = performance.now();
      isAnimating.current = true;

      const animate = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / DURATION, 1);
        const eased = easeInOutCubic(progress);
        window.scrollTo(0, startY + distance * eased);

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          if (cooldownTimer.current) clearTimeout(cooldownTimer.current);
          cooldownTimer.current = window.setTimeout(() => {
            isAnimating.current = false;
          }, COOLDOWN);
        }
      };

      requestAnimationFrame(animate);
    };

    /**
     * 当前区块是否还有内容没看完 —— 有的话交还给原生滚动
     */
    const shouldYieldToNative = (dir: 1 | -1, pages: HTMLElement[]): boolean => {
      const idx = getContainingIndex(pages);
      const current = pages[idx];
      if (!current) return false;
      const viewport = window.innerHeight;
      if (current.offsetHeight <= viewport + EDGE_TOLERANCE) return false;

      const top = current.offsetTop;
      const bottom = top + current.offsetHeight;
      const atTop = window.scrollY <= top + EDGE_TOLERANCE;
      const atBottom = window.scrollY + viewport >= bottom - EDGE_TOLERANCE;
      return (dir > 0 && !atBottom) || (dir < 0 && !atTop);
    };

    const onWheel = (e: WheelEvent) => {
      // 在表单元素内滚动时不拦截
      const target = e.target as HTMLElement | null;
      if (target && typeof target.closest === 'function' && target.closest(FORM_SELECTOR)) {
        return;
      }

      const pages = getPages();
      if (!pages.length) return;

      const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;

      // 高于视口的长区块：先让用户看完内容，不劫持
      if (!isAnimating.current && shouldYieldToNative(dir, pages)) return;

      e.preventDefault();

      if (isAnimating.current) return;
      if (Math.abs(e.deltaY) < WHEEL_THRESHOLD) return;

      const from = pages[getContainingIndex(pages)].offsetHeight > window.innerHeight
        ? getContainingIndex(pages)
        : getNearestIndex(pages);

      scrollToIndex(from + dir);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isAnimating.current) return;
      const target = e.target as HTMLElement | null;
      if (target && typeof target.closest === 'function' && target.closest(FORM_SELECTOR)) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const pages = getPages();
      if (!pages.length) return;
      const nearest = getNearestIndex(pages);

      switch (e.key) {
        case 'ArrowDown':
        case 'PageDown':
          if (shouldYieldToNative(1, pages)) return;
          e.preventDefault();
          scrollToIndex(nearest + 1);
          break;
        case 'ArrowUp':
        case 'PageUp':
          if (shouldYieldToNative(-1, pages)) return;
          e.preventDefault();
          scrollToIndex(nearest - 1);
          break;
        case 'Home':
          e.preventDefault();
          scrollToIndex(0);
          break;
        case 'End':
          e.preventDefault();
          scrollToIndex(pages.length - 1);
          break;
        case ' ': {
          const dir: 1 | -1 = e.shiftKey ? -1 : 1;
          if (shouldYieldToNative(dir, pages)) return;
          e.preventDefault();
          scrollToIndex(nearest + dir);
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      if (cooldownTimer.current) clearTimeout(cooldownTimer.current);
    };
  }, []);
}
