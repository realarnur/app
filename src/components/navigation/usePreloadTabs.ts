/**
 * Renders the other tabs in the background, one at a time, once the first screen has settled.
 *
 * Tabs are lazy: without this a tab's page is built only when it is first opened, and on a slow
 * device that takes long enough for the tab cross-fade to show an empty screen. Preloaded tabs
 * stay mounted, so every later switch only has to fade.
 */
import { router, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';
import type { RoleTab } from './roleTabs';

/** Wait after the first screen appears, so its entrance animation is not interrupted. */
const START_MS = 900;
/** Gap between two preloaded tabs, so a tap in between is answered quickly. */
const GAP_MS = 300;

type IdleWindow = { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };

export function usePreloadTabs(tabs: RoleTab[]) {
  const pathname = usePathname();
  const startPath = useRef(pathname);

  useEffect(() => {
    const queue = tabs.map((t) => t.href).filter((href) => href !== startPath.current);
    const idle = globalThis as IdleWindow;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let idleId: number | undefined;
    let stopped = false;

    const next = () => {
      const href = queue.shift();
      if (stopped || !href) return;
      const run = () => {
        if (stopped) return;
        try {
          router.prefetch(href);
        } catch {
          // The tab may be gone (signed out meanwhile): nothing to preload.
        }
        timer = setTimeout(next, GAP_MS);
      };
      if (idle.requestIdleCallback) idleId = idle.requestIdleCallback(run, { timeout: 1000 });
      else run();
    };

    timer = setTimeout(next, START_MS);
    return () => {
      stopped = true;
      if (timer !== undefined) clearTimeout(timer);
      if (idleId !== undefined) idle.cancelIdleCallback?.(idleId);
    };
  }, [tabs]);
}
