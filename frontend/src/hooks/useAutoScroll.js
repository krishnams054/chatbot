import { useCallback, useEffect, useRef, useState } from 'react';

export function useAutoScroll(dependencyList = []) {
  const containerRef = useRef(null);
  const bottomRef = useRef(null);
  const autoScrollEnabledRef = useRef(true);
  const lastScrollTopRef = useRef(0);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;

    const currentTop = el.scrollTop;
    const distanceFromBottom = el.scrollHeight - currentTop - el.clientHeight;
    const isNearBottom = distanceFromBottom < 80;
    const scrolledUp = currentTop < lastScrollTopRef.current - 4;
    lastScrollTopRef.current = currentTop;

    if (isNearBottom) {
      autoScrollEnabledRef.current = true;
      setShowScrollButton(false);
    } else if (scrolledUp) {
      autoScrollEnabledRef.current = false;
      setShowScrollButton(true);
    }
  }, []);

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    autoScrollEnabledRef.current = true;
    setShowScrollButton(false);
    const el = containerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior });
    } else {
      bottomRef.current?.scrollIntoView({ behavior, block: 'end' });
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !autoScrollEnabledRef.current) return;
    el.scrollTop = el.scrollHeight;
    lastScrollTopRef.current = el.scrollTop;
    setShowScrollButton(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencyList);

  return {
    containerRef,
    bottomRef,
    showScrollButton,
    handleScroll,
    scrollToBottom,
  };
}
