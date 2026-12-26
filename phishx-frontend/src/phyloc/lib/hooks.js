import { useCallback, useEffect, useRef, useState } from "react";

// Measures an element's width and keeps it current.
export function useWidth() {
  const [width, setWidth] = useState(0);
  const observer = useRef(null);
  const ref = useCallback((element) => {
    observer.current?.disconnect();
    if (!element) return;
    setWidth(Math.round(element.clientWidth));
    observer.current = new ResizeObserver(() => setWidth(Math.round(element.clientWidth)));
    observer.current.observe(element);
  }, []);
  return [ref, width];
}

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Phyloc by PhishX` : "Phyloc by PhishX";
  }, [title]);
}

const THEME_KEY = "phyloc_theme";

export const readTheme = () => localStorage.getItem(THEME_KEY) || "dark";

export function applyTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.setAttribute("data-theme", theme);
}

// True once something has taken long enough that people need to know why.
export function useSlow(after = 6000) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), after);
    return () => window.clearTimeout(timer);
  }, [after]);
  return slow;
}
