/**
 * Browser version of `useBackClose`: the Back button closes the topmost open layer.
 *
 * Every open layer keeps one extra history entry above the page: a copy of the page's own entry
 * with a `layer` mark. Going back lands on the page itself, so only the layer has to close. The
 * router moves by relative steps and must never meet these copies, therefore its own history calls
 * wait until the copies are removed.
 */
import { useEffect, useRef } from 'react';

interface Layer {
  close: () => void;
}

/** A traversal normally ends within a frame; this only guards against one that never reports back. */
const SETTLE_MS = 300;

/** Open layers, topmost last. */
let layers: Layer[] = [];
/** Marked copies that are above the page's entry right now. */
let depth = 0;
/** True while we remove copies ourselves. */
let settling = false;
/** Traversals asked for by the router that have not ended yet. */
let routerMoves = 0;
let settleTimer: ReturnType<typeof setTimeout> | undefined;
let waiting: (() => void)[] = [];
let native: Pick<History, 'pushState' | 'replaceState' | 'go'>;

const markOf = (state: unknown): number => (state as { layer?: number } | null)?.layer ?? 0;

function removeCopies(count: number) {
  settling = true;
  native.go(-count);
  settleTimer = setTimeout(settled, SETTLE_MS);
}

function settled() {
  clearTimeout(settleTimer);
  settling = false;
  depth = markOf(window.history.state);
  const calls = waiting;
  waiting = [];
  calls.forEach((call) => call());
  scheduleSync();
}

/** Makes the number of copies equal to the number of open layers. */
function sync() {
  if (settling || routerMoves) return;
  if (depth > layers.length) removeCopies(depth - layers.length);
  while (depth < layers.length) {
    depth += 1;
    native.pushState({ ...window.history.state, layer: depth }, '');
  }
}

/** Closing is grouped, so a layer that is replaced by another one does not touch the history. */
function scheduleSync() {
  setTimeout(sync, 0);
}

/** Runs a router call on the page's own entry. */
function onPageEntry(call: () => void) {
  if (!settling && !depth) return call();
  waiting.push(call);
  if (!settling) removeCopies(depth);
}

function onPopState(event: PopStateEvent) {
  if (settling) {
    event.stopImmediatePropagation();
    settled();
    return;
  }
  const previous = depth;
  depth = markOf(event.state);
  if (routerMoves) {
    routerMoves -= 1;
    scheduleSync();
    return;
  }
  if (previous > depth) {
    // The person went back: the page stays, the layers above it close.
    event.stopImmediatePropagation();
    const closing = layers.slice(depth);
    layers = layers.slice(0, depth);
    closing.reverse().forEach((l) => l.close());
  } else if (depth) {
    // «Forward» onto a copy whose layer is long gone.
    scheduleSync();
  }
}

function install() {
  const h = window.history;
  native = { pushState: h.pushState.bind(h), replaceState: h.replaceState.bind(h), go: h.go.bind(h) };
  depth = markOf(h.state);
  h.pushState = (...args) => onPageEntry(() => native.pushState(...args));
  h.replaceState = (...args) => onPageEntry(() => native.replaceState(...args));
  h.go = (delta) =>
    onPageEntry(() => {
      if (!delta) return native.go(delta);
      routerMoves += 1;
      native.go(delta);
      // `go` past the ends of the history never reports back.
      setTimeout(() => {
        if (routerMoves) routerMoves = 0;
        scheduleSync();
      }, SETTLE_MS);
    });
  window.addEventListener('popstate', onPopState);
}

// While the module loads, not on first use: listeners on `window` run in the order they were added,
// and this one must be able to stop the event before the router's listener gets it.
if (typeof window !== 'undefined') install();

export function useBackClose(open: boolean, onClose: () => void): void {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const layer: Layer = { close: () => close.current() };
    layers = [...layers, layer];
    sync();
    return () => {
      layers = layers.filter((l) => l !== layer);
      scheduleSync();
    };
  }, [open]);
}
