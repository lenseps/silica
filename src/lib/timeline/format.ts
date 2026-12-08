export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;

export const MONTHS_NOM = [
  "январь", "февраль", "март", "апрель", "май", "июнь",
  "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь",
];

export const MONTHS_GEN = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

export const MONTHS_SHORT = [
  "янв", "фев", "мар", "апр", "май", "июн",
  "июл", "авг", "сен", "окт", "ноя", "дек",
];

/** Индекс 0 — воскресенье, как в Date.getDay(). */
export const WEEKDAYS_SHORT = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** "15 ноября" */
export const formatDayMonth = (date: Date): string =>
  `${date.getDate()} ${MONTHS_GEN[date.getMonth()]}`;

const pluralDays = (n: number): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "день";
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return "дня";
  return "дней";
};

/** Длительность записи: "5 дней", "4 ч", "30 мин". */
export const humanDuration = (startIso: string, endIso: string): string => {
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  const days = Math.floor(ms / DAY_MS);
  if (days >= 1) return `${days} ${pluralDays(days)}`;
  const hours = Math.floor(ms / HOUR_MS);
  if (hours >= 1) return `${hours} ч`;
  return `${Math.max(1, Math.round(ms / 60_000))} мин`;
};
