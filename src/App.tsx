import { useCallback, useEffect, useMemo, useState } from "react";
import CalendarPopover from "@/components/calendar/CalendarPopover";
import RecordDialog from "@/components/record/RecordDialog";
import SettingsPopover from "@/components/settings/SettingsPopover";
import Timeline from "@/components/timeline/Timeline";
import ToastStack from "@/components/ui/ToastStack";
import TopBar from "@/components/topbar/TopBar";
import { useRecords } from "@/hooks/useRecords";
import {
  DEFAULT_ZOOM,
  ZOOM_STEPS,
  computeRange,
  formatVisibleRange,
} from "@/lib/timeline/range";
import { HOUR_MS } from "@/lib/timeline/format";
import { applyUiTheme } from "@/lib/uiTheme";
import type { Event, Task } from "@/types/models";
import "./App.css";

interface DialogState {
  kind: "event" | "task";
  record?: Event | Task;
  start?: Date;
}

/** Строка ввода/текстовое поле: системные клавиши не перехватываем. */
const isTypingTarget = (target: EventTarget | null): boolean => {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable
  );
};

function App() {
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(DEFAULT_ZOOM);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [createMenuNonce, setCreateMenuNonce] = useState(0);

  const records = useRecords();

  // Служебные стили интерфейса → CSS-переменные всего UI.
  useEffect(() => applyUiTheme(records.styles), [records.styles]);

  const range = useMemo(
    () => computeRange(selectedDate, zoomIndex),
    [selectedDate, zoomIndex],
  );
  const visibleRange = useMemo(() => formatVisibleRange(range), [range]);

  const closeCalendar = useCallback(() => setIsCalendarOpen(false), []);
  const closeSettings = useCallback(() => setIsSettingsOpen(false), []);

  const handleToggleCalendar = () => {
    console.log("[topbar] calendar toggle");
    setIsSettingsOpen(false);
    setIsCalendarOpen((open) => !open);
  };

  const handleToggleSettings = () => {
    setIsCalendarOpen(false);
    setIsSettingsOpen((open) => !open);
  };

  // Выбранная дата попадает в центр экрана: диапазон центрируется на ней.
  const handleSelectDate = (date: Date) =>
    setSelectedDate(
      new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12),
    );

  // Зум привязан к позиции курсора: момент под курсором остаётся под курсором.
  const handleZoom = (dir: 1 | -1, fraction: number) => {
    const next = Math.min(ZOOM_STEPS.length - 1, Math.max(0, zoomIndex + dir));
    if (next === zoomIndex) return;
    const currentMs = range.end.getTime() - range.start.getTime();
    const nextMs = ZOOM_STEPS[next] * HOUR_MS;
    const anchor = range.start.getTime() + fraction * currentMs;
    setSelectedDate(new Date(anchor + (0.5 - fraction) * nextMs));
    setZoomIndex(next);
  };

  // Shift + колёсико — зум (см. Timeline); без Shift — перемещение влево-вправо.
  const handlePan = (deltaMs: number) =>
    setSelectedDate((date) => new Date(date.getTime() + deltaMs));

  /** Возврат к текущему моменту: «сейчас» в центре экрана. */
  const handleNow = useCallback(() => {
    setIsCalendarOpen(false);
    setSelectedDate(new Date());
  }, []);

  // Горячие клавиши: ←/→ — панорама, +/- — зум, N — создать, T — сегодня,
  // Esc — закрыть панель. Полный список — в помощи (кнопка «?» в настройках).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const rangeMs = range.end.getTime() - range.start.getTime();

      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          handlePan(-rangeMs / 8);
          break;
        case "ArrowRight":
          e.preventDefault();
          handlePan(rangeMs / 8);
          break;
        case "+":
        case "=":
          e.preventDefault();
          handleZoom(-1, 0.5);
          break;
        case "-":
        case "_":
          e.preventDefault();
          handleZoom(1, 0.5);
          break;
        case "n":
        case "N":
        case "т":
        case "Т":
          // Открытый диалог важнее: не затираем ввод пользователя.
          if (dialog) break;
          e.preventDefault();
          setIsCalendarOpen(false);
          setIsSettingsOpen(false);
          setCreateMenuNonce((nonce) => nonce + 1);
          break;
        case "t":
        case "T":
        case "е":
        case "Е":
          e.preventDefault();
          handleNow();
          break;
        case "Escape":
          setIsCalendarOpen(false);
          setIsSettingsOpen(false);
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleZoom, handlePan, handleNow, range, dialog]);

  const handleCreate = (kind: "event" | "task", at: Date) =>
    setDialog({ kind, start: at });

  const handleEdit = async (record: Event | Task) => {
    const kind = "priority" in record ? "task" : "event";
    const fresh =
      kind === "task"
        ? await records.loadTask(record.id)
        : await records.loadEvent(record.id);
    setDialog({ kind, record: fresh ?? record });
  };

  const handleSubmit = (data: Event | Task) => {
    if (!dialog) return;
    if (dialog.kind === "task") {
      const task = data as Task;
      if (dialog.record) records.updateTask(task.id, task);
      else records.addTask(task);
    } else {
      const event = data as Event;
      if (dialog.record) records.updateEvent(event.id, event);
      else records.addEvent(event);
    }
    setDialog(null);
  };

  const handleDelete = (id: string) => {
    if (!dialog) return;
    if (dialog.kind === "task") records.removeTask(id);
    else records.removeEvent(id);
    setDialog(null);
  };

  return (
    <div className="app">
      <TopBar
        visibleRange={visibleRange}
        isCalendarOpen={isCalendarOpen}
        isSettingsOpen={isSettingsOpen}
        onToggleCalendar={handleToggleCalendar}
        onToggleSettings={handleToggleSettings}
        onNow={handleNow}
      />

      <CalendarPopover
        isOpen={isCalendarOpen}
        onClose={closeCalendar}
        selectedDate={selectedDate}
        onSelectDate={handleSelectDate}
      />

      <SettingsPopover
        isOpen={isSettingsOpen}
        onClose={closeSettings}
        tags={records.tags}
        styles={records.styles}
        onLoadTag={records.loadTag}
        onLoadStyle={records.loadStyle}
        onAddTag={(name, styleId) =>
          records.addTag({ id: crypto.randomUUID(), name, style: styleId })
        }
        onUpdateTag={(id, name, styleId) =>
          records.updateTag(id, { id, name, style: styleId })
        }
        onDeleteTag={records.removeTag}
        onAddStyle={(title, color, background) =>
          records.addStyle({
            id: crypto.randomUUID(),
            title,
            color,
            background_color: background,
          })
        }
        onUpdateStyle={(id, title, color, background) =>
          records.updateStyle(id, {
            id,
            title,
            color,
            background_color: background,
          })
        }
        onDeleteStyle={records.removeStyle}
        onSaveUiStyle={records.saveUiStyle}
        onClearAll={records.clearAll}
      />

      <Timeline
        range={range}
        events={records.events}
        tasks={records.tasks}
        styles={records.styles}
        tags={records.tags}
        onZoom={handleZoom}
        onPan={handlePan}
        onCreate={handleCreate}
        onEdit={handleEdit}
        createMenuNonce={createMenuNonce}
      />

      {dialog && (
        <RecordDialog
          kind={dialog.kind}
          record={dialog.record}
          initialStart={dialog.start}
          styles={records.styles}
          tags={records.tags}
          onClose={() => setDialog(null)}
          onSubmit={handleSubmit}
          onDelete={handleDelete}
        />
      )}

      <ToastStack errors={records.errors} onDismiss={records.dismissError} />
    </div>
  );
}

export default App;
