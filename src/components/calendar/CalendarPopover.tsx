import { useEffect, useRef, useState } from "react";
import Calendar from "./Calendar";
import "./Calendar.css";

interface CalendarPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
}

const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

export default function CalendarPopover({
  isOpen,
  onClose,
  selectedDate,
  onSelectDate,
}: CalendarPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [month, setMonth] = useState(() => startOfMonth(selectedDate));

  useEffect(() => {
    if (isOpen) setMonth(startOfMonth(selectedDate));
  }, [isOpen, selectedDate]);

  useEffect(() => {
    if (!isOpen) return;
    const onDocMouseDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="calendar-popup" ref={ref}>
      <Calendar
        month={month}
        selectedDate={selectedDate}
        onSelectDate={(d) => {
          onSelectDate(d);
          onClose();
        }}
        onMonthChange={setMonth}
      />
    </div>
  );
}
