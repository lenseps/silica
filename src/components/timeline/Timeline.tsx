import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import type { Event, Style, Tag, Task } from "@/types/models";
import { DAY_MS, HOUR_MS } from "@/lib/timeline/format";
import { buildRuler, type TimeRange } from "@/lib/timeline/range";
import { timeToPercent } from "@/lib/timeline/timeToPercent";
import EventCard from "./EventCard";
import TaskCard from "./TaskCard";
import type { DisplayTag } from "./CardTags";
import "./Timeline.css";
interface TimelineProps {
  range: TimeRange;
  events: Event[];
  tasks: Task[];
  styles: Style[];
  tags: Tag[];
  onZoom: (dir: 1 | -1, fraction: number) => void;
  onPan: (deltaMs: number) => void;
  onCreate: (kind: "event" | "task", at: Date) => void;
  onEdit: (record: Event | Task) => void;
  /** Нонс: при каждом увеличении Timeline открывает меню создания в центре. */
  createMenuNonce: number;
}

/**
 * Цвета записи без стиля: текст и обводка — FG основного акцента (`--text`),
 * фон — BG второстепенного акцента (`--mantle`): берутся разные компоненты
 * двух акцентов, поэтому FG и BG не совпадают.
 */
const DEFAULT_CARD_COLORS = {
  background: "var(--mantle)",
  color: "var(--text)",
};

interface CreateMenu {
  x: number;
  y: number;
  time: number;
}

const clamp = (v: number) => Math.min(100, Math.max(0, v));

export default function Timeline({
  range,
  events,
  tasks,
  styles,
  tags,
  onZoom,
  onPan,
  onCreate,
  onEdit,
  createMenuNonce,
}: TimelineProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<CreateMenu | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ lastX: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const zoomAccRef = useRef(0);
  const zoomLastRef = useRef(0);

  const rangeMs = range.end.getTime() - range.start.getTime();
  const { mode, cells } = useMemo(() => buildRuler(range), [range]);

  const toPct = (timeMs: number) =>
    timeToPercent(timeMs, range.start.getTime(), rangeMs);

  const bounds = (startIso: string, endIso: string) => {
    const left = clamp(toPct(new Date(startIso).getTime()));
    const right = clamp(toPct(new Date(endIso).getTime()));
    return { left, width: Math.max(0, right - left) };
  };

  const styleById = useMemo(() => new Map(styles.map((s) => [s.id, s])), [styles]);
  const tagById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  /**
   * Цвета записи: собственный стиль → стиль первого (по порядку добавления)
   * тега, у которого назначен стиль → цвета по умолчанию.
   */
  const resolveColors = (
    record: { style?: string; tags: string[] },
    fallback: { background: string; color: string },
  ) => {
    const own = record.style ? styleById.get(record.style) : undefined;
    if (own) return { background: own.background_color, color: own.color };
    for (const tagId of record.tags) {
      const tagStyle = tagById.get(tagId)?.style;
      const resolved = tagStyle ? styleById.get(tagStyle) : undefined;
      if (resolved) {
        return { background: resolved.background_color, color: resolved.color };
      }
    }
    return fallback;
  };

  /** Теги записи для карточки (имя + цвет, если у тега назначен стиль). */
  const resolveTags = (ids: string[]): DisplayTag[] =>
    ids
      .map((id): DisplayTag | null => {
        const tag = tagById.get(id);
        if (!tag) return null;
        const tagStyle = tag.style ? styleById.get(tag.style) : undefined;
        return {
          id: tag.id,
          name: tag.name,
          background: tagStyle?.background_color,
          color: tagStyle?.color,
        };
      })
      .filter((tag): tag is DisplayTag => tag !== null);

  const sortedEvents = useMemo(
    () =>
      [...events].sort(
        (a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime(),
      ),
    [events],
  );

  const taskLanes = useMemo(() => {
    const sorted = [...tasks].sort(
      (a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime(),
    );
    const lanes: Task[][] = [];
    const laneEnds: number[] = [];
    for (const task of sorted) {
      const start = new Date(task.start_at).getTime();
      const end = new Date(task.end_at).getTime();
      const index = laneEnds.findIndex((laneEnd) => laneEnd <= start);
      if (index === -1) {
        lanes.push([task]);
        laneEnds.push(end);
      } else {
        lanes[index].push(task);
        laneEnds[index] = end;
      }
    }
    return lanes;
  }, [tasks]);

  const gridLines = useMemo(
    () =>
      cells
        .filter((cell) => cell.showLine)
        .map((cell) => toPct(cell.start.getTime())),
    [cells, range],
  );

  const nowMs = Date.now();
  const todayPct =
    nowMs >= range.start.getTime() && nowMs < range.end.getTime()
      ? clamp(toPct(nowMs))
      : null;

  // Ширины ячеек пропорциональны их длительности (крайние ячейки обрезаны).
  const unitMs = mode === "hour" ? HOUR_MS : DAY_MS;
  const rulerColumns = cells
    .map((cell) =>
      `${(cell.end.getTime() - cell.start.getTime()) / unitMs}fr`,
    )
    .join(" ");

  // Колёсико — перемещение; Shift/Ctrl (pinch трекпада) — зум под курсором.
  // Шаг зума — по накопленной дельте с кулдауном: инерция трекпада
  // не перескакивает через несколько уровней масштаба сразу.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      const isZoom = e.shiftKey || e.ctrlKey;
      const raw = isZoom
        ? e.deltaY !== 0
          ? e.deltaY
          : e.deltaX
        : e.deltaX !== 0
          ? e.deltaX
          : e.deltaY;
      if (raw === 0) return;
      // deltaMode: 0 — пиксели, 1 — строки (~16px), 2 — страницы (~100px).
      const delta = raw * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      e.preventDefault();
      if (!isZoom) {
        onPan((-delta * rangeMs) / 1000);
        return;
      }
      const now = performance.now();
      if (now - zoomLastRef.current > 400) zoomAccRef.current = 0;
      zoomAccRef.current += delta;
      if (
        Math.abs(zoomAccRef.current) >= 30 &&
        now - zoomLastRef.current >= 150
      ) {
        const rect = el.getBoundingClientRect();
        const fraction = Math.min(
          1,
          Math.max(0, (e.clientX - rect.left) / rect.width),
        );
        onZoom(zoomAccRef.current > 0 ? 1 : -1, fraction);
        zoomAccRef.current = 0;
        zoomLastRef.current = now;
      }
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [onZoom, onPan, rangeMs]);

  // Хоткей N: меню создания в центре экрана.
  useEffect(() => {
    if (createMenuNonce === 0) return;
    const el = rootRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setMenu({
      x: rect.left + rect.width / 2,
      y: Math.min(rect.top + rect.height / 2, window.innerHeight - 110),
      time: Math.round(Date.now() / 300_000) * 300_000,
    });
  }, [createMenuNonce]);

  // Закрытие меню создания по клику вне и по Escape.
  useEffect(() => {
    if (!menu) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menu]);

  // Перетаскивание пустого пространства мышью (grab-панорама).
  const handleCanvasMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest(".event, .task")) return;
    dragRef.current = { lastX: e.clientX, moved: false };

    const handleMove = (ev: MouseEvent) => {
      const drag = dragRef.current;
      const el = rootRef.current;
      if (!drag || !el) return;
      if (!drag.moved) {
        if (Math.abs(ev.clientX - drag.lastX) <= 3) return;
        drag.moved = true;
        setIsDragging(true);
      }
      const rect = el.getBoundingClientRect();
      const dx = ev.clientX - drag.lastX;
      drag.lastX = ev.clientX;
      // Тянём содержимое за курсор: вправо → назад во времени.
      onPan((-dx * rangeMs) / rect.width);
    };

    const handleUp = () => {
      if (dragRef.current?.moved) suppressClickRef.current = true;
      dragRef.current = null;
      setIsDragging(false);
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
  };

  const handleCanvasClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const timeMs = range.start.getTime() + ratio * rangeMs;
    const snapped = Math.round(timeMs / 300_000) * 300_000;
    const flip = e.clientY > window.innerHeight - 120;
    setMenu({
      x: e.clientX,
      y: flip ? e.clientY - 100 : e.clientY,
      time: snapped,
    });
  };

  const createAt = (kind: "event" | "task") => {
    if (!menu) return;
    onCreate(kind, new Date(menu.time));
    setMenu(null);
  };

  return (
    <main className="timeline" ref={rootRef}>
      <div
        className="timeline__ruler"
        style={{ gridTemplateColumns: rulerColumns }}
      >
        {cells.map((cell, i) => (
          <div
            key={i}
            className={`ruler-cell${cell.showLine ? "" : " no-line"}`}
          >
            {cell.label.includes("\n") ? (
              <>
                {cell.label.split("\n")[0]}
                <b>{cell.label.split("\n")[1]}</b>
              </>
            ) : (
              cell.label
            )}
          </div>
        ))}
      </div>

      <div className="timeline__lanes">
        <div
          className={`timeline__canvas${isDragging ? " is-dragging" : ""}`}
          onClick={handleCanvasClick}
          onMouseDown={handleCanvasMouseDown}
        >
          {gridLines.map((pct, i) => (
            <div
              key={i}
              className="grid-line"
              style={{ left: `${pct}%` }}
            />
          ))}
          {todayPct !== null && (
            <div className="today-line" style={{ left: `${todayPct}%` }} />
          )}

          {sortedEvents.map((event) => {
            const { left, width } = bounds(event.start_at, event.end_at);
            if (width <= 0) return null;
            const colors = resolveColors(event, DEFAULT_CARD_COLORS);
            return (
              <div className="lane" key={event.id}>
                <EventCard
                  event={event}
                  left={left}
                  width={width}
                  background={colors.background}
                  color={colors.color}
                  tags={resolveTags(event.tags)}
                  onClick={() => onEdit(event)}
                />
              </div>
            );
          })}

          {taskLanes.map((lane, i) => (
            <div className="lane" key={`task-lane-${i}`}>
              {lane.map((task) => {
                const { left, width } = bounds(task.start_at, task.end_at);
                if (width <= 0) return null;
                const colors = resolveColors(task, DEFAULT_CARD_COLORS);
                return (
                  <TaskCard
                    key={task.id}
                    task={task}
                    left={left}
                    width={width}
                    background={colors.background}
                    color={colors.color}
                    tags={resolveTags(task.tags)}
                    onClick={() => onEdit(task)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {menu && (
        <div
          className="create-menu"
          ref={menuRef}
          style={{ left: menu.x, top: menu.y }}
        >
          <button type="button" onClick={() => createAt("event")}>
            Событие
          </button>
          <button type="button" onClick={() => createAt("task")}>
            Задача
          </button>
        </div>
      )}
    </main>
  );
}
