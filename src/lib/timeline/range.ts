import {
  DAY_MS,
  HOUR_MS,
  MONTHS_GEN,
  MONTHS_NOM,
  MONTHS_SHORT,
  WEEKDAYS_SHORT,
  pad2,
} from "./format";

const MONTH_MS = 30 * DAY_MS;
const YEAR_MS = 365 * DAY_MS;

/** Шаги масштаба видимого диапазона, в часах: от 1 часа до 1 года. */
export const ZOOM_STEPS = [
  1, 2, 3, 4, 6, 12, 24, 48, 72, 168, 336, 720, 1440, 2160, 4320, 8760,
] as const;

/** Вид по умолчанию — 2 недели, как в макете. */
export const DEFAULT_ZOOM = 10;

export interface TimeRange {
  start: Date;
  end: Date;
}

/** Диапазон центрирован на выбранной дате. */
export const computeRange = (date: Date, zoom: number): TimeRange => {
  const half = (ZOOM_STEPS[zoom] * HOUR_MS) / 2;
  return {
    start: new Date(date.getTime() - half),
    end: new Date(date.getTime() + half),
  };
};

/** Подпись диапазона в центре топбара. */
export const formatVisibleRange = ({ start, end }: TimeRange): string => {
  const durationMs = end.getTime() - start.getTime();
  const year = start.getFullYear();
  const startDay = `${start.getDate()} ${MONTHS_GEN[start.getMonth()]}`;
  const isMidnight =
    start.getHours() === 0 && start.getMinutes() === 0 && start.getSeconds() === 0;

  if (durationMs === DAY_MS && isMidnight) {
    return `${startDay} ${year} · 00:00 – 24:00`;
  }

  if (durationMs < DAY_MS) {
    const startLabel = `${pad2(start.getHours())}:${pad2(start.getMinutes())}`;
    const endLabel = `${pad2(end.getHours())}:${pad2(end.getMinutes())}`;
    const sameDay =
      start.getFullYear() === end.getFullYear() &&
      start.getMonth() === end.getMonth() &&
      start.getDate() === end.getDate();
    if (sameDay) return `${startDay} ${year} · ${startLabel} – ${endLabel}`;
    const endDay = `${end.getDate()} ${MONTHS_GEN[end.getMonth()]}${
      end.getFullYear() !== year ? ` ${end.getFullYear()}` : ""
    }`;
    return `${startDay} ${year} · ${startLabel} – ${endDay} ${endLabel}`;
  }

  if (durationMs < MONTH_MS) {
    const last = new Date(end.getTime() - 1);
    const lastDay = `${last.getDate()} ${MONTHS_GEN[last.getMonth()]}`;
    if (last.getFullYear() !== year) {
      return `${startDay} ${year} – ${lastDay} ${last.getFullYear()}`;
    }
    if (last.getMonth() !== start.getMonth()) {
      return `${startDay} – ${lastDay} ${year}`;
    }
    return `${start.getDate()} – ${last.getDate()} ${MONTHS_GEN[last.getMonth()]} ${year}`;
  }

  if (durationMs < YEAR_MS) {
    const last = new Date(end.getTime() - 1);
    if (last.getFullYear() === year && last.getMonth() === start.getMonth()) {
      return `${MONTHS_NOM[start.getMonth()]} ${year}`;
    }
    if (last.getFullYear() !== year) {
      return `${MONTHS_NOM[start.getMonth()]} ${year} – ${MONTHS_NOM[last.getMonth()]} ${last.getFullYear()}`;
    }
    return `${MONTHS_NOM[start.getMonth()]} – ${MONTHS_NOM[last.getMonth()]} ${year}`;
  }

  const lastYear = new Date(end.getTime() - 1).getFullYear();
  return lastYear === year ? `${year}` : `${year} – ${lastYear}`;
};

export type RulerMode = "hour" | "day";

export interface RulerCell {
  start: Date;
  end: Date;
  label: string;
  /** Рисовать ли вертикальную линию сетки под этой ячейкой. */
  showLine: boolean;
}

/**
 * Ячейки линейки выровнены по абсолютным часам и полуночам,
 * поэтому подписи совпадают с реальным временем. Крайние ячейки обрезаются по границам диапазона.
 */
export const buildRuler = (
  range: TimeRange,
): { mode: RulerMode; cells: RulerCell[] } => {
  const rangeStart = range.start.getTime();
  const rangeEnd = range.end.getTime();

  if (rangeEnd - rangeStart <= DAY_MS) {
    const firstHour = new Date(rangeStart);
    firstHour.setMinutes(0, 0, 0);
    const cells: RulerCell[] = [];
    for (let t = firstHour.getTime(); t < rangeEnd; t += HOUR_MS) {
      cells.push({
        start: new Date(Math.max(t, rangeStart)),
        end: new Date(Math.min(t + HOUR_MS, rangeEnd)),
        label: pad2(new Date(t).getHours()),
        showLine: true,
      });
    }
    return { mode: "hour", cells };
  }

  const firstDay = new Date(rangeStart);
  firstDay.setHours(0, 0, 0, 0);

  const boundaries: number[] = [];
  for (let i = 0; ; i++) {
    const day = new Date(firstDay);
    day.setDate(firstDay.getDate() + i);
    const t = day.getTime();
    if (t >= rangeEnd) break;
    boundaries.push(t);
  }

  const days = boundaries.length;
  const cells: RulerCell[] = boundaries.map((t, i) => {
    const date = new Date(t);
    const day = date.getDate();
    let label: string;
    if (days <= 16) label = `${WEEKDAYS_SHORT[date.getDay()]}\n${day}`;
    else if (days <= 62) label = `${day}`;
    else label = day === 1 ? `${day} ${MONTHS_SHORT[date.getMonth()]}` : "";
    return {
      start: new Date(Math.max(t, rangeStart)),
      end: new Date(i + 1 < boundaries.length ? boundaries[i + 1] : rangeEnd),
      label,
      showLine: days <= 62 || day === 1,
    };
  });

  return { mode: "day", cells };
};
