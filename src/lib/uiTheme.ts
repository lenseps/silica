import type { Style } from "@/types/models";

/**
 * Служебные стили интерфейса (аналог темы в Godot): их цвета управляют
 * CSS-переменными всего UI. Имеют фиксированные id, не показываются
 * в списках выбора стилей для записей и тегов.
 *
 * Роли:
 *  - основной стиль  → шрифт (`--text`) и фон (`--base`) главной части;
 *  - второстепенный  → панели (`--mantle`), акценты (`--accent`),
 *                      через них же считается линия границ/сетки (`--border`).
 */
export const UI_PRIMARY_ID = "00000000-0000-4000-8000-000000000001";
export const UI_SECONDARY_ID = "00000000-0000-4000-8000-000000000002";

/** Начальные значения (Catppuccin Latte). */
export const UI_STYLE_SEEDS: Style[] = [
  {
    id: UI_PRIMARY_ID,
    title: "Основной стиль",
    color: "#4c4f69",
    background_color: "#eff1f5",
  },
  {
    id: UI_SECONDARY_ID,
    title: "Второстепенный стиль",
    color: "#1e66f5",
    background_color: "#e6e9ef",
  },
];

/** Подсказки под пипетками в настройках. */
export const UI_STYLE_HINTS: Record<string, string> = {
  [UI_PRIMARY_ID]: "Шрифт и фон основной части интерфейса.",
  [UI_SECONDARY_ID]: "Топ-бар, панели, линии шкалы и акценты.",
};

export const isUiStyle = (id: string): boolean =>
  id === UI_PRIMARY_ID || id === UI_SECONDARY_ID;

/** Стили записей/тегов — без служебных стилей интерфейса. */
export const recordStyles = (styles: Style[]): Style[] =>
  styles.filter((style) => !isUiStyle(style.id));

/**
 * Миграция старых сидов на новую схему ролей:
 * основной = шрифт+фон (был «белый текст на синем»), второстепенный =
 * панели+акценты (второстепенный цвет был приглушённым серым).
 * Возвращает изменённую копию или null, если миграция не нужна.
 */
export const migrateUiStyle = (style: Style): Style | null => {
  let next = style;
  if (style.id === UI_PRIMARY_ID) {
    if (
      style.color === "#ffffff" &&
      style.background_color === "#1e66f5"
    ) {
      next = { ...next, color: "#4c4f69", background_color: "#eff1f5" };
    }
    if (style.title === "Акцент интерфейса") {
      next = { ...next, title: "Основной стиль" };
    }
  } else if (style.id === UI_SECONDARY_ID) {
    if (style.color === "#6c6f85") {
      next = { ...next, color: "#1e66f5" };
    }
  }
  return next === style ? null : next;
};

/* ---------------- цветовые утилиты ---------------- */

const HEX_RE = /^#([0-9a-f]{6})$/i;

const parseHex = (color: string): [number, number, number] | null => {
  const match = HEX_RE.exec(color.trim());
  if (!match) return null;
  const n = parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const toHex = ([r, g, b]: [number, number, number]): string =>
  `#${[r, g, b]
    .map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0"))
    .join("")}`;

/** Смесь `from` → `to` с весом `t` у второго цвета. Не-hex → `to`. */
const mix = (from: string, to: string, t: number): string => {
  const a = parseHex(from);
  const b = parseHex(to);
  if (!a || !b) return to;
  return toHex([
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]);
};

/** Контрастный текст поверх фона (WCAG-яркость). */
const readableOn = (background: string): string => {
  const rgb = parseHex(background);
  if (!rgb) return "#ffffff";
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.45 ? "#14161a" : "#ffffff";
};

/* ---------------- применение темы ---------------- */

/** Цвета служебных стилей → CSS-переменные документа. Без документа (SSR) — no-op. */
export const applyUiTheme = (styles: Style[]): void => {
  if (typeof document === "undefined") return;
  const primary =
    styles.find((style) => style.id === UI_PRIMARY_ID) ?? UI_STYLE_SEEDS[0];
  const secondary =
    styles.find((style) => style.id === UI_SECONDARY_ID) ?? UI_STYLE_SEEDS[1];

  const base = primary.background_color; // фон основной части
  const text = primary.color; // основной шрифт
  const mantle = secondary.background_color; // топ-бар, панели
  const accent = secondary.color; // кнопки, выделения, «сейчас»

  const root = document.documentElement;
  root.style.setProperty("--base", base);
  root.style.setProperty("--text", text);
  root.style.setProperty("--mantle", mantle);
  root.style.setProperty("--accent", accent);
  root.style.setProperty("--on-accent", readableOn(accent));
  // Вторичный текст — лёгкое осветление основного на фоне.
  root.style.setProperty("--subtext", mix(text, base, 0.2));
  // Границы и линии шкалы — из цвета панелей (второстепенный стиль).
  root.style.setProperty("--border", mix(mantle, text, 0.16));
};
