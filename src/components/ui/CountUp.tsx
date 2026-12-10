/**
 * Text that counts up to its number when it first appears ("72%" runs 0 → 72), then follows
 * later changes. Only a leading whole number animates; the rest ("%", " мин", "/30") stays.
 * With Reduce Motion the final value shows at once.
 */
import React, { useEffect, useRef, useState } from 'react';
import { useReduceMotion } from '@/theme/a11y';
import { Text, type AppTextProps } from './Text';

const DURATION = 700;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function useCountUp(target: number, enabled: boolean): number {
  const [shown, setShown] = useState(enabled ? 0 : target);
  const from = useRef(shown);
  useEffect(() => {
    if (!enabled) {
      from.current = target;
      return;
    }
    const start = Date.now();
    const begin = from.current;
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / DURATION);
      const v = Math.round(begin + (target - begin) * easeOut(t));
      from.current = v;
      setShown(v);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, enabled]);
  return enabled ? shown : target;
}

export function CountUp({ value, ...props }: Omit<AppTextProps, 'children'> & { value: string }) {
  const reduceMotion = useReduceMotion();
  // A decimal such as "9,4 сағ" is shown as is: counting only "9" would flash wrong values.
  const m = /^(\d+)(?![\d.,])(.*)$/s.exec(value);
  const target = m ? Number(m[1]) : 0;
  const n = useCountUp(target, !!m && !reduceMotion && target <= 100000);
  return <Text {...props}>{m ? `${n}${m[2]}` : value}</Text>;
}
