import { useEffect, useRef, useState } from "react";
import "./CardTooltip.css";

export interface CardTooltipPos {
  left: number;
  top?: number;
  bottom?: number;
}

const SHOW_DELAY_MS = 300;
const HALF_WIDTH = 145;
const EDGE_MARGIN = 12;
const ABOVE_THRESHOLD = 140;

/**
 * Нативный title заменяется на свой тултип: задержка перед показом,
 * стили приложения и полный контент (заголовок, аннотация, мета, теги).
 */
export function useCardTooltip() {
  const ref = useRef<HTMLDivElement>(null);
  const timerRef = useRef(0);
  const [pos, setPos] = useState<CardTooltipPos | null>(null);

  const show = () => {
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const left = Math.min(
        Math.max(rect.left + rect.width / 2, HALF_WIDTH + EDGE_MARGIN),
        window.innerWidth - HALF_WIDTH - EDGE_MARGIN,
      );
      // Сверху над карточкой; если места нет — под ней.
      setPos(
        rect.top > ABOVE_THRESHOLD
          ? { left, bottom: window.innerHeight - rect.top + 10 }
          : { left, top: rect.bottom + 10 },
      );
    }, SHOW_DELAY_MS);
  };

  const hide = () => {
    window.clearTimeout(timerRef.current);
    setPos(null);
  };

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  return { ref, pos, show, hide };
}
