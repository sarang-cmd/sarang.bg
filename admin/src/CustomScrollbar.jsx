import { useEffect, useRef, useState } from 'react';

export default function CustomScrollbar() {
  const track = useRef(null);
  const [state, setState] = useState({ max: 0, top: 0, height: 32, now: 0, visible: false });
  useEffect(() => {
    const update = () => {
      const root = document.documentElement;
      const element = track.current;
      if (!element) return;
      const max = Math.max(0, root.scrollHeight - root.clientHeight);
      const trackHeight = element.clientHeight;
      const height = max ? Math.min(trackHeight, Math.max((root.clientHeight / root.scrollHeight) * trackHeight, 32)) : 32;
      const top = max ? (root.scrollTop / max) * (trackHeight - height) : 0;
      setState({ max, top, height, now: root.scrollTop, visible: max > 0 && trackHeight > 0 });
    };
    update();
    const observer = 'ResizeObserver' in window ? new ResizeObserver(update) : null;
    observer?.observe(document.body);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { observer?.disconnect(); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);
  const scrollTo = (value, smooth = true) => window.scrollTo({ top: Math.min(Math.max(value, 0), state.max), behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  const click = (event) => {
    if (!state.visible) return;
    const rect = track.current.getBoundingClientRect();
    const ratio = (event.clientY - rect.top - state.height / 2) / Math.max(rect.height - state.height, 1);
    scrollTo(ratio * state.max);
  };
  const key = (event) => {
    const page = window.innerHeight * 0.85;
    const actions = { ArrowDown: () => scrollTo(state.now + 48), ArrowUp: () => scrollTo(state.now - 48), PageDown: () => scrollTo(state.now + page), PageUp: () => scrollTo(state.now - page), Home: () => scrollTo(0), End: () => scrollTo(state.max) };
    if (actions[event.key]) { event.preventDefault(); actions[event.key](); }
  };
  const drag = (event) => {
    event.preventDefault();
    const startY = event.clientY;
    const startScroll = window.scrollY;
    const rect = track.current.getBoundingClientRect();
    const move = (moveEvent) => scrollTo(startScroll + ((moveEvent.clientY - startY) / Math.max(rect.height - state.height, 1)) * state.max, false);
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up, { once: true });
  };
  return <div className={`custom-scrollbar ${state.visible ? 'is-visible' : ''}`} ref={track} role="scrollbar" aria-label="Page scrollbar" aria-valuemin={0} aria-valuemax={Math.round(state.max)} aria-valuenow={Math.round(state.now)} tabIndex={state.visible ? 0 : -1} onClick={click} onKeyDown={key}><span className="custom-scrollbar-thumb" style={{ height: `${state.height}px`, transform: `translateY(${state.top}px)` }} onPointerDown={drag} /></div>;
}
