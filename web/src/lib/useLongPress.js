import { useRef } from 'react';

export function useLongPress(onLongPress, ms = 450) {
  const timer = useRef(null);
  const firedAt = useRef(0);

  const start = (event) => {
    firedAt.current = 0;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      firedAt.current = Date.now();
      onLongPress(event);
    }, ms);
  };

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  // يُلغي النقرة التي تلي الضغط المطوّل مباشرة فقط، ثم تعود النقرات للعمل
  const consume = () => {
    if (!firedAt.current) return false;
    const recent = Date.now() - firedAt.current < 800;
    firedAt.current = 0;
    return recent;
  };

  return {
    onPointerDown: start,
    onPointerUp: clear,
    onPointerLeave: clear,
    onPointerCancel: clear,
    onContextMenu: (event) => {
      event.preventDefault();
      onLongPress(event);
    },
    consume,
  };
}
