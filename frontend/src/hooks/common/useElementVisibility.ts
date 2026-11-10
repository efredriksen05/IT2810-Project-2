import { useCallback, useEffect, useState } from "react";

//Observes whether elements are visible
export function useElementVisibility<T extends HTMLElement>(
  options?: IntersectionObserverInit,
) {
  const [element, setElement] = useState<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  const elementRef = useCallback((node: T | null) => {
    setElement(node);
    if (!node) {
      setIsVisible(false);
    }
  }, []);

  const { root, rootMargin, threshold } = options ?? {};

  useEffect(() => {
    if (!element || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { root, rootMargin, threshold },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [element, root, rootMargin, threshold]);

  return { elementRef, isVisible };
}
