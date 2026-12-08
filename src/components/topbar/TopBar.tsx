import "./TopBar.css";

interface TopBarProps {
  visibleRange: string;
  isCalendarOpen: boolean;
  isSettingsOpen: boolean;
  onToggleCalendar: () => void;
  onToggleSettings: () => void;
  onNow: () => void;
}

export default function TopBar({
  visibleRange,
  isCalendarOpen,
  isSettingsOpen,
  onToggleCalendar,
  onToggleSettings,
  onNow,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar__left">
        <button className="topbar__now" type="button" onClick={onNow}>
          <span className="topbar__now-dot" />
          Сейчас
        </button>
      </div>

      <div className="topbar__center">
        <button
          className={`date-btn${isCalendarOpen ? " is-open" : ""}`}
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={onToggleCalendar}
        >
          <span className="date-btn__text">{visibleRange}</span>
          <span className="date-btn__icon">▼</span>
        </button>
      </div>

      <div className="topbar__right">
        <button
          className={`icon-btn${isSettingsOpen ? " is-open" : ""}`}
          type="button"
          aria-label="Настройки"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={onToggleSettings}
        >
          ⚙️
        </button>
      </div>
    </header>
  );
}
