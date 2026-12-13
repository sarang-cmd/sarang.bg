import { useEffect, useRef, useState } from 'react';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export default function CustomScrollbar() {
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  const [state, setState] = useState({ max: 0, top: 0, height: 0, now: 0, visible: false });

  useEffect(() => {
    const update = () => {
      const root = document.documentElement;
      const track = trackRef.current;
      if (!track) return;
      const max = Math.max(0, root.scrollHeight - root.clientHeight);
      const trackHeight = track.clientHeight;
      const height = max > 0 ? Math.min(trackHeight, Math.max((root.clientHeight / root.scrollHeight) * trackHeight, 32)) : 0;
      const top = max > 0 ? (root.scrollTop / max) * (trackHeight - height) : 0;
      setState({ max, top, height, now: root.scrollTop, visible: max > 0 && trackHeight > 0 });
    };
    update();
    const observer = 'ResizeObserver' in window ? new ResizeObserver(update) : null;
    observer?.observe(document.body);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('load', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('load', update);
    };
  }, []);

  const scrollTo = (value, smooth = true) => {
    const behavior = smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto';
    window.scrollTo({ top: clamp(value, 0, state.max), behavior });
  };
  const onTrackClick = (event) => {
    if (event.target === thumbRef.current || !state.visible) return;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = (event.clientY - rect.top - state.height / 2) / Math.max(rect.height - state.height, 1);
    scrollTo(ratio * state.max);
  };
  const onPointerDown = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const startY = event.clientY;
    const startScroll = window.scrollY;
    const rect = trackRef.current.getBoundingClientRect();
    const onMove = (moveEvent) => {
      const ratio = (moveEvent.clientY - startY) / Math.max(rect.height - state.height, 1);
      scrollTo(startScroll + ratio * state.max, false);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp, { once: true });
  };
  const onKeyDown = (event) => {
    const page = window.innerHeight * 0.85;
    const actions = {
      ArrowDown: () => scrollTo(state.now + 48),
      ArrowUp: () => scrollTo(state.now - 48),
      PageDown: () => scrollTo(state.now + page),
      PageUp: () => scrollTo(state.now - page),
      Home: () => scrollTo(0),
      End: () => scrollTo(state.max),
    };
    if (actions[event.key]) {
      event.preventDefault();
      actions[event.key]();
    }
  };

  return (
    <div className={`custom-scrollbar ${state.visible ? 'is-visible' : ''}`} ref={trackRef} role="scrollbar" aria-label="Page scrollbar" aria-valuemin={0} aria-valuemax={Math.round(state.max)} aria-valuenow={Math.round(state.now)} tabIndex={state.visible ? 0 : -1} onClick={onTrackClick} onKeyDown={onKeyDown}>
      <span className="custom-scrollbar-thumb" ref={thumbRef} style={{ height: `${state.height}px`, transform: `translateY(${state.top}px)` }} onPointerDown={onPointerDown} />
    </div>
  );
}
