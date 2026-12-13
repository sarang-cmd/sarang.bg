import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';

const base = import.meta.env.BASE_URL || '/';
export const asset = (rel) => `${base}${String(rel).replace(/^\//, '')}`;

export function useCopy() {
  const [copied, setCopied] = useState(null);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = useCallback(async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(key);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 1800);
  }, []);
  return [copied, copy];
}

export function useHashId() {
  const read = () => decodeURIComponent(window.location.hash.replace(/^#/, ''));
  const [id, setId] = useState(read);
  useEffect(() => {
    const on = () => setId(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const open = useCallback((next) => { window.location.hash = encodeURIComponent(next); }, []);
  const close = useCallback(() => {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    setId('');
  }, []);
  return [id, open, close];
}

export function creditLine(c) {
  if (!c || c.status === 'unknown') return 'Source needs confirmation';
  const who = [c.author, c.org && c.org !== c.author ? c.org : null].filter(Boolean).join(', ');
  return [who, c.date].filter(Boolean).join(' · ');
}

export function imageAlt(image, version) {
  return `${image.title} - ${version === 'original' ? 'original, unmodified' : 'altered widescreen'} image`;
}

export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({
      autoRaf: true,
      anchors: true,
      smoothWheel: true,
      syncTouch: false,
      respectReducedMotion: true,
      duration: 1.05,
    });
    return () => lenis.destroy();
  }, []);
}
