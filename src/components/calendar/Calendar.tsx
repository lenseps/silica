import { MONTHS_NOM, WEEKDAYS_SHORT } from "@/lib/timeline/format";
import "./Calendar.css";

/** Понедельник первым, как в сетке месяца. */
const WEEKDAYS_MON = [...WEEKDAYS_SHORT.slice(1), WEEKDAYS_SHORT[0]];

interface CalendarProps {
  month: Date;
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
  onMonthChange: (d: Date) => void;
}

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export default function Calendar({
  month,
  selectedDate,
  onSelectDate,
  onMonthChange,
}: CalendarProps) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysCount = new Date(year, monthIndex + 1, 0).getDate();
  const today = new Date();

  const shiftMonth = (dir: 1 | -1) => {
    const next = new Date(year, monthIndex + dir, 1);
    onMonthChange(next);
  };

  return (
    <div className="calendar">
      <div className="calendar__header">
        <button
          className="calendar__nav"
          type="button"
          aria-label="Предыдущий месяц"
          onClick={() => shiftMonth(-1)}
        >
          ‹
        </button>
        <span className="calendar__title">
          {MONTHS_NOM[monthIndex][0].toUpperCase() + MONTHS_NOM[monthIndex].slice(1)}{" "}
          {year}
        </span>
        <button
          className="calendar__nav"
          type="button"
          aria-label="Следующий месяц"
          onClick={() => shiftMonth(1)}
        >
          ›
        </button>
      </div>

      <div className="calendar__weekdays">
        {WEEKDAYS_MON.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>

      <div className="calendar__days">
        {Array.from({ length: firstWeekday }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: daysCount }, (_, i) => {
          const day = new Date(year, monthIndex, i + 1);
          const className = [
            isSameDay(day, today) ? "is-today" : "",
            isSameDay(day, selectedDate) ? "is-selected" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <span
              key={i}
              className={className}
              onClick={() => onSelectDate(day)}
            >
              {i + 1}
            </span>
          );
        })}
      </div>
    </div>
  );
}
