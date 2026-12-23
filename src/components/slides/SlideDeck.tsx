'use dom';
/**
 * Draws one page of a presentation. On phones it runs inside a web view, on the web directly in the page.
 * `full` adds its own controls and turns landscape slides sideways on an upright phone.
 */
import type { DOMProps } from 'expo/dom';
import React, { useEffect, useRef, useState } from 'react';
import { colors, radius, spacing } from '@/theme/tokens';
import type { SlideFile } from '@/types/models';
import { openDeck, type Deck } from './engines';

export interface SlideDeckProps {
  kind: SlideFile['kind'];
  page: number;
  full?: boolean;
  /** Returns the file whole on the web, or in base64 parts on phones; `null` after the last part. */
  load: (part: number) => Promise<string | ArrayBuffer | null>;
  onReady: (count: number, ratio: number) => Promise<void>;
  onError: (reason: 'missing' | 'broken' | 'password') => Promise<void>;
  onPage: (page: number) => Promise<void>;
  onOpen?: () => Promise<void>;
  onClose?: () => Promise<void>;
  dom?: DOMProps;
}

const ZOOMS = [1, 1.6, 2.4];
const SWIPE_PX = 45;

async function readAll(load: SlideDeckProps['load']): Promise<ArrayBuffer | null> {
  const parts: Uint8Array[] = [];
  for (let i = 0; ; i++) {
    const part = await load(i);
    if (part == null) break;
    if (typeof part !== 'string') return part;
    parts.push(Uint8Array.from(atob(part), (c) => c.charCodeAt(0)));
  }
  return parts.length ? new Blob(parts as BlobPart[]).arrayBuffer() : null;
}

export default function SlideDeck({ kind, page, full, load, onReady, onError, onPage, onOpen, onClose }: SlideDeckProps) {
  const root = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [ratio, setRatio] = useState(16 / 9);
  const [zoom, setZoom] = useState(1);
  const [bars, setBars] = useState(true);

  useEffect(() => {
    let alive = true;
    let opened: Deck | null = null;
    (async () => {
      try {
        const data = await readAll(load);
        if (!alive) return;
        if (!data) return void onError('missing');
        const next = await openDeck(kind, data);
        if (!alive) return next.close();
        opened = next;
        const s = await next.size(0);
        if (!alive) return;
        setDeck(next);
        void onReady(next.count, s.width / s.height);
      } catch (e) {
        if (alive) void onError((e as Error)?.name === 'PasswordException' ? 'password' : 'broken');
      }
    })();
    return () => {
      alive = false;
      opened?.close();
    };
    // The file is opened once; the parent remounts the deck for another file.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, []);

  const sideways = !!full && ratio > 1.1 && box.h > box.w;
  const w = sideways ? box.h : box.w;
  const h = sideways ? box.w : box.h;
  const fit = full ? Math.min(w, h * ratio) : w;
  const width = Math.floor(fit * zoom);

  useEffect(() => {
    if (!deck || !paper.current || width <= 0) return;
    const host = paper.current;
    let alive = true;
    let clean: (() => void) | undefined;
    const layer = document.createElement('div');
    (async () => {
      try {
        const s = await deck.size(page);
        if (!alive) return;
        setRatio(s.width / s.height);
        // The new page is drawn aside and swapped in when ready, so turning pages does not flash.
        Object.assign(layer.style, { position: 'absolute', inset: '0', visibility: 'hidden' });
        host.append(layer);
        clean = await deck.draw(page, layer, width);
        if (!alive) return clean();
        layer.style.visibility = 'visible';
        while (host.firstChild && host.firstChild !== layer) host.firstChild.remove();
      } catch {
        if (alive) void onError('broken');
      }
    })();
    return () => {
      alive = false;
      // Kept on screen until the next page replaces it; an unfinished one is dropped at once.
      if (layer.style.visibility === 'hidden') layer.remove();
      if (clean) setTimeout(clean, 1000);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck, page, width]);

  const go = (n: number) => {
    if (!deck || n < 0 || n >= deck.count || n === page) return;
    void onPage(n);
  };
  const latestGo = useRef(go);
  useEffect(() => {
    latestGo.current = go;
  });

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') latestGo.current(page + 1);
      if (e.key === 'ArrowLeft') latestGo.current(page - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [full, page]);

  const onTouchEnd = (e: React.TouchEvent) => {
    const from = touch.current;
    touch.current = null;
    if (!from || zoom > 1) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    // On a sideways slide, moving along the slide is moving down the screen.
    const along = sideways ? dy : dx;
    const across = sideways ? dx : dy;
    if (Math.abs(along) > SWIPE_PX && Math.abs(along) > 1.5 * Math.abs(across)) go(page + (along < 0 ? 1 : -1));
  };

  const canvas = (
    <div
      onTouchStart={(e) => (touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null)}
      onTouchEnd={onTouchEnd}
      onClick={() => (full ? setBars((b) => !b) : void onOpen?.())}
      style={{ width: '100%', height: '100%', overflow: zoom > 1 ? 'auto' : 'hidden', display: 'flex', touchAction: full ? 'pan-x pan-y' : 'pan-y', cursor: full ? undefined : 'zoom-in' }}
    >
      <div
        ref={paper}
        data-testid={full ? 'slide-paper-full' : 'slide-paper'}
        style={{ position: 'relative', flex: 'none', margin: 'auto', width, height: width / ratio, overflow: 'hidden', background: deck ? colors.paper : undefined }}
      />
    </div>
  );

  if (!full) {
    return (
      <div ref={root} style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
        {canvas}
      </div>
    );
  }

  const button = (label: string, text: string, onClick: () => void, disabled = false) => (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      style={{ minWidth: 44, height: 44, border: 0, borderRadius: radius.pill, background: 'transparent', color: colors.text, opacity: disabled ? 0.35 : 1, fontSize: 22, lineHeight: 1, cursor: 'pointer' }}
    >
      {text}
    </button>
  );
  const level = ZOOMS.indexOf(zoom);
  return (
    <div ref={root} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: colors.videoBackdrop, fontFamily: 'system-ui, Roboto, sans-serif' }}>
      <div
        style={{
          position: 'absolute',
          width: w,
          height: h,
          ...(sideways ? { left: box.w, top: 0, transform: 'rotate(90deg)', transformOrigin: '0 0' } : { left: 0, top: 0 }),
        }}
      >
        {canvas}
        {/* A tap on the slide hides the controls, so they never cover its text. */}
        <div style={{ position: 'absolute', visibility: bars ? 'visible' : 'hidden', top: spacing.sm, right: spacing.sm, borderRadius: radius.pill, background: colors.overlay }}>
          {button('Толық экраннан шығу', '✕', () => void onClose?.())}
        </div>
        <div
          style={{ position: 'absolute', visibility: bars ? 'visible' : 'hidden', bottom: spacing.sm, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', borderRadius: radius.pill, background: colors.overlay, color: colors.text, whiteSpace: 'nowrap' }}
        >
          {button('Алдыңғы слайд', '‹', () => go(page - 1), page === 0)}
          <span style={{ fontSize: 14, minWidth: 52, textAlign: 'center' }}>{deck ? `${page + 1} / ${deck.count}` : '…'}</span>
          {button('Келесі слайд', '›', () => go(page + 1), !deck || page === deck.count - 1)}
          {button('Кішірейту', '−', () => setZoom(ZOOMS[level - 1]), level === 0)}
          {button('Үлкейту', '+', () => setZoom(ZOOMS[level + 1]), level === ZOOMS.length - 1)}
        </div>
      </div>
    </div>
  );
}
