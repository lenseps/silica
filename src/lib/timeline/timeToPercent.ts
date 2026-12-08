import { HOUR_MS } from "./format";

export const hourToPercent = (h: number) => (h / 24) * 100;
export const widthPercent = (from: number, to: number) =>
  ((to - from) / 24) * 100;

/** Позиция момента времени внутри видимого диапазона, в процентах ширины шкалы. */
export const timeToPercent = (
  time: number,
  rangeStart: number,
  rangeMs: number,
): number => {
  const hours = (time - rangeStart) / HOUR_MS;
  return hourToPercent(hours) * (24 / (rangeMs / HOUR_MS));
};
