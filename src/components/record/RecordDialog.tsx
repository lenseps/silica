import { useEffect, useRef, useState, type FormEvent } from "react";
import type {
  Event,
  Priority,
  Status,
  Style,
  Tag,
  Task,
} from "@/types/models";
import { pad2 } from "@/lib/timeline/format";
import { recordStyles } from "@/lib/uiTheme";
import Select, { type SelectOption } from "@/components/ui/Select";
import "./RecordDialog.css";

type RecordKind = "event" | "task";

interface RecordDialogProps {
  kind: RecordKind;
  record?: Event | Task;
  initialStart?: Date;
  styles: Style[];
  tags: Tag[];
  onClose: () => void;
  onSubmit: (data: Event | Task) => void;
  onDelete: (id: string) => void;
}

const PRIORITY_LABELS: Record<Priority, string> = {
  DoFirst: "Сначала",
  Schedule: "Запланировать",
  Delegate: "Делегировать",
  Delete: "Убрать",
};

const STATUS_LABELS: Record<Status, string> = {
  Planned: "Запланирована",
  Canceled: "Отменена",
  InProgress: "В процессе",
  Finished: "Завершена",
};

type RruleMode = "none" | "daily" | "weekly" | "monthly" | "yearly" | "custom";

const PRESET_RRULES: Record<
  Exclude<RruleMode, "none" | "custom">,
  string
> = {
  daily: "FREQ=DAILY",
  weekly: "FREQ=WEEKLY",
  monthly: "FREQ=MONTHLY",
  yearly: "FREQ=YEARLY",
};

const detectRruleMode = (rrule: string): RruleMode => {
  const norm = rrule.replace(/\s+/g, "").toUpperCase();
  if (!norm) return "none";
  for (const [mode, freq] of Object.entries(PRESET_RRULES)) {
    if (norm === freq || norm === `${freq};INTERVAL=1`) {
      return mode as RruleMode;
    }
  }
  return "custom";
};

/** Итоговое правило: пресет по режиму или произвольное (custom). */
const resolveRrule = (mode: RruleMode, custom: string): string =>
  mode === "none" ? "" : mode === "custom" ? custom.trim() : PRESET_RRULES[mode];

const RRULE_OPTIONS: SelectOption[] = [
  { value: "none", label: "Не повторяется" },
  { value: "daily", label: "Каждый день" },
  { value: "weekly", label: "Каждую неделю" },
  { value: "monthly", label: "Каждый месяц" },
  { value: "yearly", label: "Каждый год" },
  { value: "custom", label: "Своё правило…" },
];

const plural = (n: number, [one, few, many]: [string, string, string]) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
};

/** «каждую неделю», «каждые 3 дня»; неизвестное правило → null. */
const humanRrule = (rrule: string): string | null => {
  const upper = rrule.toUpperCase();
  const freq = /FREQ=([A-Z]+)/.exec(upper)?.[1];
  const intervalMatch = /INTERVAL=(\d+)/.exec(upper);
  const interval =
    intervalMatch && Number(intervalMatch[1]) > 0 ? Number(intervalMatch[1]) : 1;
  switch (freq) {
    case "DAILY":
      return interval === 1
        ? "каждый день"
        : `каждые ${interval} ${plural(interval, ["день", "дня", "дней"])}`;
    case "WEEKLY":
      return interval === 1
        ? "каждую неделю"
        : `каждые ${interval} ${plural(interval, ["неделю", "недели", "недель"])}`;
    case "MONTHLY":
      return interval === 1
        ? "каждый месяц"
        : `каждые ${interval} ${plural(interval, ["месяц", "месяца", "месяцев"])}`;
    case "YEARLY":
      return interval === 1
        ? "каждый год"
        : `каждые ${interval} ${plural(interval, ["год", "года", "лет"])}`;
    default:
      return null;
  }
};

/**
 * Формат времени приложения: «ДД.ММ.ГГГГ ЧЧ:ММ», всегда 24 часа
 * (нативный datetime-local зависит от локали браузера и может показывать AM/PM).
 */
const formatDateTime = (d: Date): string =>
  `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

/** Разбор «ДД.ММ.ГГГГ ЧЧ:ММ» (допускается «.»→«-», пробел→«T»). Невалидно → null. */
const parseDateTime = (value: string): Date | null => {
  const match = value
    .trim()
    .match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})[ T](\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const hours = Number(match[4]);
  const minutes = Number(match[5]);
  if (month < 1 || month > 12 || hours > 23 || minutes > 59) return null;
  const date = new Date(year, month - 1, day, hours, minutes);
  // Отсекаем переполнение дня: 31.02 → 2 марта, сверяем обратно.
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
};

export default function RecordDialog({
  kind,
  record,
  initialStart,
  styles,
  tags,
  onClose,
  onSubmit,
  onDelete,
}: RecordDialogProps) {
  const isTask = kind === "task";
  const taskRecord = isTask ? (record as Task | undefined) : undefined;

  const [title, setTitle] = useState(record?.title ?? "");
  const [annotation, setAnnotation] = useState(record?.annotation ?? "");
  const [description, setDescription] = useState(record?.description ?? "");
  const [start, setStart] = useState(() =>
    formatDateTime(
      new Date(record?.start_at ?? (initialStart ?? new Date()).toISOString()),
    ),
  );
  const [end, setEnd] = useState(() => {
    if (record) return formatDateTime(new Date(record.end_at));
    const base = (initialStart ?? new Date()).getTime();
    return formatDateTime(new Date(base + 3_600_000));
  });
  const [deadline, setDeadline] = useState(() =>
    taskRecord?.deadline ? formatDateTime(new Date(taskRecord.deadline)) : "",
  );
  const [invalid, setInvalid] = useState({
    start: false,
    end: false,
    deadline: false,
  });
  const [rrule, setRrule] = useState(record?.rrule ?? "");
  const [rruleMode, setRruleMode] = useState<RruleMode>(() =>
    detectRruleMode(record?.rrule ?? ""),
  );
  const [isTagPickerOpen, setIsTagPickerOpen] = useState(false);
  const tagPickerRef = useRef<HTMLDivElement>(null);
  const [styleId, setStyleId] = useState(record?.style ?? "");
  const [tagIds, setTagIds] = useState<string[]>(record?.tags ?? []);
  const [priority, setPriority] = useState<Priority>(
    taskRecord?.priority ?? "Schedule",
  );
  const [status, setStatus] = useState<Status>(taskRecord?.status ?? "Planned");
  const [deleteArmed, setDeleteArmed] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Закрытие пикера тегов по клику вне.
  useEffect(() => {
    if (!isTagPickerOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!tagPickerRef.current?.contains(e.target as Node)) {
        setIsTagPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [isTagPickerOpen]);

  const toggleTag = (id: string) => {
    setTagIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    );
  };

  // Теги, ещё не привязанные к записи — то, что предлагает «+».
  const freeTags = tags.filter((t) => !tagIds.includes(t.id));

  /** Ввод даты-времени: снимает пометку невалидности при исправлении. */
  const changeDateTime = (
    field: "start" | "end" | "deadline",
    value: string,
    set: (v: string) => void,
  ) => {
    set(value);
    setInvalid((prev) => ({ ...prev, [field]: false }));
  };

  /** Потеря фокуса: валидный ввод приводится к каноничному «ДД.ММ.ГГГГ ЧЧ:ММ». */
  const normalizeDateTime = (value: string, set: (v: string) => void) => {
    const parsed = parseDateTime(value);
    if (parsed) set(formatDateTime(parsed));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const startMs = parseDateTime(start)?.getTime() ?? NaN;
    const endMsRaw = parseDateTime(end)?.getTime() ?? NaN;
    const hasEndText = end.trim() !== "";
    const hasDeadlineText = deadline.trim() !== "";
    const deadlineIso = parseDateTime(deadline)?.toISOString();

    if (
      !Number.isFinite(startMs) ||
      (hasEndText && !Number.isFinite(endMsRaw)) ||
      (hasDeadlineText && !deadlineIso)
    ) {
      setInvalid({
        start: !Number.isFinite(startMs),
        end: hasEndText && !Number.isFinite(endMsRaw),
        deadline: hasDeadlineText && !deadlineIso,
      });
      return;
    }

    let endMs = Number.isFinite(endMsRaw) ? endMsRaw : startMs + 3_600_000;
    if (endMs <= startMs) {
      endMs = startMs + 3_600_000;
    }

    const base = {
      id: record?.id ?? crypto.randomUUID(),
      title: trimmedTitle,
      annotation: annotation.trim() || undefined,
      description: description.trim() || undefined,
      style:
        styleId && styles.some((style) => style.id === styleId)
          ? styleId
          : undefined,
      tags: tagIds.filter((id) => tags.some((tag) => tag.id === id)),
      rrule: resolveRrule(rruleMode, rrule),
      created_at: record?.created_at ?? new Date().toISOString(),
      start_at: new Date(startMs).toISOString(),
      end_at: new Date(endMs).toISOString(),
    };

    if (isTask) {
      onSubmit({
        ...base,
        priority,
        status,
        deadline: deadlineIso,
      } as Task);
    } else {
      onSubmit(base as Event);
    }
  };

  return (
    <div className="dialog-overlay" onMouseDown={onClose}>
      <form
        className="record-dialog"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="record-dialog__header">
          <h2>
            {record
              ? isTask
                ? "Задача"
                : "Событие"
              : isTask
                ? "Новая задача"
                : "Новое событие"}
          </h2>
          <button
            className="icon-btn icon-btn--small"
            type="button"
            aria-label="Закрыть"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="record-dialog__form">
          <label className="field field--full">
            <span>Заголовок</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
            />
          </label>

          <label className="field">
            <span>Начало</span>
            <input
              type="text"
              value={start}
              placeholder="ДД.ММ.ГГГГ ЧЧ:ММ"
              autoComplete="off"
              spellCheck={false}
              className={invalid.start ? "is-invalid" : undefined}
              onChange={(e) => changeDateTime("start", e.target.value, setStart)}
              onBlur={(e) => normalizeDateTime(e.target.value, setStart)}
            />
          </label>

          <label className="field">
            <span>Конец</span>
            <input
              type="text"
              value={end}
              placeholder="ДД.ММ.ГГГГ ЧЧ:ММ"
              autoComplete="off"
              spellCheck={false}
              className={invalid.end ? "is-invalid" : undefined}
              onChange={(e) => changeDateTime("end", e.target.value, setEnd)}
              onBlur={(e) => normalizeDateTime(e.target.value, setEnd)}
            />
          </label>

          {isTask && (
            <label className="field">
              <span>Дедлайн</span>
              <input
                type="text"
                value={deadline}
                placeholder="ДД.ММ.ГГГГ ЧЧ:ММ"
                autoComplete="off"
                spellCheck={false}
                className={invalid.deadline ? "is-invalid" : undefined}
                onChange={(e) =>
                  changeDateTime("deadline", e.target.value, setDeadline)
                }
                onBlur={(e) => normalizeDateTime(e.target.value, setDeadline)}
              />
            </label>
          )}

          <div className="field">
            <span>Повтор</span>
            <Select
              value={rruleMode}
              options={RRULE_OPTIONS}
              ariaLabel="Повтор"
              onChange={(v) => setRruleMode(v as RruleMode)}
            />
            {rruleMode === "custom" && (
              <input
                type="text"
                value={rrule}
                placeholder="FREQ=WEEKLY;INTERVAL=2"
                onChange={(e) => setRrule(e.target.value)}
              />
            )}
            {rruleMode === "custom" && humanRrule(rrule) && (
              <span className="field__hint">
                Понимаем как: {humanRrule(rrule)}
              </span>
            )}
          </div>

          <label className="field field--full">
            <span>Аннотация</span>
            <input
              type="text"
              value={annotation}
              onChange={(e) => setAnnotation(e.target.value)}
            />
          </label>

          <label className="field field--full">
            <span>Описание</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>

          <div className="field">
            <span>Стиль</span>
            <Select
              value={styleId}
              ariaLabel="Стиль"
              options={[
                { value: "", label: "Без стиля" },
                ...recordStyles(styles).map((style) => ({
                  value: style.id,
                  label: style.title,
                })),
              ]}
              onChange={setStyleId}
            />
          </div>

          <div className="field">
            <span>Теги</span>
            <div className="tag-picker">
              {tagIds.map((id) => {
                const tag = tags.find((t) => t.id === id);
                if (!tag) return null;
                const style = tag.style
                  ? styles.find((s) => s.id === tag.style)
                  : undefined;
                return (
                  <span
                    key={id}
                    className="tag-chip is-on"
                    style={
                      style
                        ? {
                            background: style.background_color,
                            color: style.color,
                          }
                        : undefined
                    }
                  >
                    {tag.name}
                    <button
                      type="button"
                      aria-label={`Убрать тег ${tag.name}`}
                      onClick={() => toggleTag(id)}
                    >
                      ✕
                    </button>
                  </span>
                );
              })}
              <div className="tag-add" ref={tagPickerRef}>
                <button
                  type="button"
                  className={`tag-add__btn${
                    freeTags.length === 0 ? " is-empty" : ""
                  }`}
                  aria-label="Добавить тег"
                  aria-expanded={isTagPickerOpen}
                  aria-disabled={freeTags.length === 0}
                  onClick={() => {
                    // Свободных тегов нет — открывать нечего.
                    if (freeTags.length === 0) return;
                    setIsTagPickerOpen((open) => !open);
                  }}
                >
                  +
                </button>
                {isTagPickerOpen && freeTags.length > 0 && (
                  <div className="tag-add__menu">
                    {freeTags.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        className="tag-add__option"
                        onClick={() => {
                          toggleTag(tag.id);
                          setIsTagPickerOpen(false);
                        }}
                      >
                        {tag.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {tags.length === 0 ? (
                <span className="field__hint">Нет тегов</span>
              ) : freeTags.length === 0 ? (
                <span className="field__hint">Все теги добавлены</span>
              ) : null}
            </div>
          </div>

          {isTask && (
            <>
              <div className="field">
                <span>Приоритет</span>
                <Select
                  value={priority}
                  ariaLabel="Приоритет"
                  options={Object.entries(PRIORITY_LABELS).map(
                    ([value, label]) => ({ value, label }),
                  )}
                  onChange={(v) => setPriority(v as Priority)}
                />
              </div>

              <div className="field">
                <span>Статус</span>
                <Select
                  value={status}
                  ariaLabel="Статус"
                  options={Object.entries(STATUS_LABELS).map(
                    ([value, label]) => ({ value, label }),
                  )}
                  onChange={(v) => setStatus(v as Status)}
                />
              </div>
            </>
          )}
        </div>

        <div className="record-dialog__actions">
          <div className="record-dialog__actions-left">
            {record && (
              <button
                type="button"
                className={`btn btn--danger${deleteArmed ? " is-armed" : ""}`}
                onClick={() => {
                  if (deleteArmed) onDelete(record.id);
                  else setDeleteArmed(true);
                }}
              >
                {deleteArmed ? "Подтвердить" : "Удалить"}
              </button>
            )}
          </div>
          <div className="record-dialog__actions-right">
            <button type="button" className="btn" onClick={onClose}>
              Отмена
            </button>
            <button type="submit" className="btn btn--primary">
              Сохранить
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
