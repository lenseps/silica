import { useEffect, useRef, useState } from "react";
import type { Style, Tag } from "@/types/models";
import { UI_PRIMARY_ID, UI_STYLE_HINTS, UI_STYLE_SEEDS, recordStyles } from "@/lib/uiTheme";
import Select from "@/components/ui/Select";
import "./SettingsPopover.css";

/** Список горячих клавиш (панель «?» в настройках). */
const HOTKEYS: Array<[string, string]> = [
  ["Колесо", "панорама влево / вправо"],
  ["Shift + колесо", "зум под курсором"],
  ["Ctrl + колесо", "зум (pinch трекпада)"],
  ["Перетаскивание фона", "панорама мышью"],
  ["← / →", "сдвиг диапазона"],
  ["+ / −", "+ приблизить, − отдалить"],
  ["N", "создать запись"],
  ["T", "вернуться к «сейчас»"],
  ["Клик по пустому месту", "создать запись в момент клика"],
  ["Esc", "закрыть окно"],
];

interface SettingsPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  tags: Tag[];
  styles: Style[];
  onLoadTag: (id: string) => Promise<Tag | null>;
  onLoadStyle: (id: string) => Promise<Style | null>;
  onAddTag: (name: string, styleId?: string) => void;
  onUpdateTag: (id: string, name: string, styleId?: string) => void;
  onDeleteTag: (id: string) => void;
  onAddStyle: (title: string, color: string, background: string) => void;
  onUpdateStyle: (
    id: string,
    title: string,
    color: string,
    background: string,
  ) => void;
  onDeleteStyle: (id: string) => void;
  /** Upsert служебного стиля интерфейса (создаёт, если его нет в хранилище). */
  onSaveUiStyle: (style: Style) => void;
  onClearAll: () => void;
}

interface TagEdit {
  id: string;
  name: string;
  style: string;
}

interface StyleEdit {
  id: string;
  title: string;
  color: string;
  background: string;
}

export default function SettingsPopover({
  isOpen,
  onClose,
  tags,
  styles,
  onLoadTag,
  onLoadStyle,
  onAddTag,
  onUpdateTag,
  onDeleteTag,
  onAddStyle,
  onUpdateStyle,
  onDeleteStyle,
  onSaveUiStyle,
  onClearAll,
}: SettingsPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [editingTag, setEditingTag] = useState<TagEdit | null>(null);
  const [editingStyle, setEditingStyle] = useState<StyleEdit | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagStyle, setNewTagStyle] = useState("");
  const [newStyleTitle, setNewStyleTitle] = useState("");
  const [newStyleColor, setNewStyleColor] = useState("#1e66f5");
  const [newStyleBg, setNewStyleBg] = useState("#eff1f5");
  const [clearArmed, setClearArmed] = useState(false);

  // Цвета интерфейса: пишем в бэкенд с дебаунсом, не на каждое движение пипетки.
  const uiPendingRef = useRef<Record<string, Style>>({});
  const uiTimerRef = useRef(0);
  const saveUiStyleRef = useRef(onSaveUiStyle);
  saveUiStyleRef.current = onSaveUiStyle;

  const flushUiStyles = () => {
    window.clearTimeout(uiTimerRef.current);
    const pending = Object.values(uiPendingRef.current);
    uiPendingRef.current = {};
    pending.forEach((style) => saveUiStyleRef.current(style));
  };

  // Хвост не теряем при размонтировании.
  useEffect(() => flushUiStyles, []);

  const scheduleUiSave = (style: Style) => {
    uiPendingRef.current[style.id] = style;
    window.clearTimeout(uiTimerRef.current);
    uiTimerRef.current = window.setTimeout(flushUiStyles, 250);
  };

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

  const visibleStyles = recordStyles(styles);

  const startEditTag = async (id: string) => {
    const fresh = await onLoadTag(id);
    if (fresh) {
      setEditingTag({ id: fresh.id, name: fresh.name, style: fresh.style ?? "" });
    }
  };

  const startEditStyle = async (id: string) => {
    const fresh = await onLoadStyle(id);
    if (fresh) {
      setEditingStyle({
        id: fresh.id,
        title: fresh.title,
        color: fresh.color,
        background: fresh.background_color,
      });
    }
  };

  const submitTag = () => {
    if (!editingTag || !editingTag.name.trim()) return;
    onUpdateTag(editingTag.id, editingTag.name.trim(), editingTag.style || undefined);
    setEditingTag(null);
  };

  const submitStyle = () => {
    if (!editingStyle || !editingStyle.title.trim()) return;
    onUpdateStyle(
      editingStyle.id,
      editingStyle.title.trim(),
      editingStyle.color,
      editingStyle.background,
    );
    setEditingStyle(null);
  };

  const submitNewTag = () => {
    const name = newTagName.trim();
    if (!name) return;
    onAddTag(name, newTagStyle || undefined);
    setNewTagName("");
  };

  const submitNewStyle = () => {
    const title = newStyleTitle.trim();
    if (!title) return;
    onAddStyle(title, newStyleColor, newStyleBg);
    setNewStyleTitle("");
  };

  return (
    <div className="settings-popup" ref={ref}>
      <div className="settings-popup__header">
        <h2>Настройки</h2>
        <div className="settings-popup__header-actions">
          <button
            className={`icon-btn icon-btn--small${isHelpOpen ? " is-active" : ""}`}
            type="button"
            aria-label="Горячие клавиши"
            aria-expanded={isHelpOpen}
            onClick={() => setIsHelpOpen((open) => !open)}
          >
            ?
          </button>
          <button
            className="icon-btn icon-btn--small"
            type="button"
            aria-label="Закрыть"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
      </div>

      {isHelpOpen && (
        <section className="settings-section settings-help">
          <h3>Горячие клавиши</h3>
          <dl>
            {HOTKEYS.map(([keys, action]) => (
              <div key={keys}>
                <dt>{keys}</dt>
                <dd>{action}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="settings-section">
        <h3>Теги</h3>
        <div className="settings-list">
          {tags.length === 0 && (
            <span className="settings-hint">Нет тегов</span>
          )}
          {tags.map((tag) =>
            editingTag?.id === tag.id ? (
              <div className="settings-row" key={tag.id}>
                <input
                  type="text"
                  value={editingTag.name}
                  onChange={(e) =>
                    setEditingTag({ ...editingTag, name: e.target.value })
                  }
                  onKeyDown={(e) => e.key === "Enter" && submitTag()}
                  autoFocus
                />
                <Select
                  className="select--inline"
                  value={editingTag.style}
                  ariaLabel="Стиль тега"
                  options={[
                    { value: "", label: "Без стиля" },
                    ...recordStyles(styles).map((s) => ({
                      value: s.id,
                      label: s.title,
                    })),
                  ]}
                  onChange={(v) =>
                    setEditingTag({ ...editingTag, style: v })
                  }
                />
                <button
                  className="mini-btn"
                  type="button"
                  aria-label="Сохранить"
                  onClick={submitTag}
                >
                  ✓
                </button>
                <button
                  className="mini-btn"
                  type="button"
                  aria-label="Отменить"
                  onClick={() => setEditingTag(null)}
                >
                  ✕
                </button>
              </div>
            ) : (
              <div className="settings-row" key={tag.id}>
                <span className="settings-name">{tag.name}</span>
                <button
                  className="mini-btn"
                  type="button"
                  aria-label="Изменить"
                  onClick={() => startEditTag(tag.id)}
                >
                  ✎
                </button>
                <button
                  className="mini-btn mini-btn--danger"
                  type="button"
                  aria-label="Удалить"
                  onClick={() => onDeleteTag(tag.id)}
                >
                  ✕
                </button>
              </div>
            ),
          )}
          <div className="settings-row">
            <input
              type="text"
              placeholder="Новый тег"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitNewTag()}
            />
            <Select
              className="select--inline"
              value={newTagStyle}
              ariaLabel="Стиль нового тега"
              options={[
                { value: "", label: "Без стиля" },
                ...recordStyles(styles).map((s) => ({
                  value: s.id,
                  label: s.title,
                })),
              ]}
              onChange={setNewTagStyle}
            />
            <button
              className="mini-btn"
              type="button"
              aria-label="Добавить тег"
              onClick={submitNewTag}
            >
              +
            </button>
          </div>
        </div>
      </section>

      <section className="settings-section">
        <h3>Стили</h3>
        <div className="settings-list">
          {visibleStyles.length === 0 && (
            <span className="settings-hint">Нет стилей</span>
          )}
          {visibleStyles.map((style) =>
            editingStyle?.id === style.id ? (
              <div className="settings-row" key={style.id}>
                <input
                  type="text"
                  value={editingStyle.title}
                  placeholder="Название"
                  onChange={(e) =>
                    setEditingStyle({ ...editingStyle, title: e.target.value })
                  }
                  onKeyDown={(e) => e.key === "Enter" && submitStyle()}
                  autoFocus
                />
                <input
                  type="color"
                  value={editingStyle.color}
                  onChange={(e) =>
                    setEditingStyle({ ...editingStyle, color: e.target.value })
                  }
                  aria-label="Цвет текста"
                />
                <input
                  type="color"
                  value={editingStyle.background}
                  onChange={(e) =>
                    setEditingStyle({
                      ...editingStyle,
                      background: e.target.value,
                    })
                  }
                  aria-label="Цвет фона"
                />
                <button
                  className="mini-btn"
                  type="button"
                  aria-label="Сохранить"
                  onClick={submitStyle}
                >
                  ✓
                </button>
                <button
                  className="mini-btn"
                  type="button"
                  aria-label="Отменить"
                  onClick={() => setEditingStyle(null)}
                >
                  ✕
                </button>
              </div>
            ) : (
              <div className="settings-row" key={style.id}>
                <span
                  className="style-swatch"
                  style={{ background: style.background_color, color: style.color }}
                >
                  Aa
                </span>
                <span className="settings-name">{style.title}</span>
                <button
                  className="mini-btn"
                  type="button"
                  aria-label="Изменить"
                  onClick={() => startEditStyle(style.id)}
                >
                  ✎
                </button>
                <button
                  className="mini-btn mini-btn--danger"
                  type="button"
                  aria-label="Удалить"
                  onClick={() => onDeleteStyle(style.id)}
                >
                  ✕
                </button>
              </div>
            ),
          )}
          <div className="settings-row">
            <input
              type="text"
              placeholder="Название стиля"
              value={newStyleTitle}
              onChange={(e) => setNewStyleTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitNewStyle()}
            />
            <input
              type="color"
              value={newStyleColor}
              onChange={(e) => setNewStyleColor(e.target.value)}
              aria-label="Цвет текста"
            />
            <input
              type="color"
              value={newStyleBg}
              onChange={(e) => setNewStyleBg(e.target.value)}
              aria-label="Цвет фона"
            />
            <button
              className="mini-btn"
              type="button"
              aria-label="Добавить стиль"
              onClick={submitNewStyle}
            >
              +
            </button>
          </div>
        </div>
      </section>

      <section className="settings-section">
        <h3>Интерфейс</h3>
        <div className="settings-list">
          {UI_STYLE_SEEDS.map((seed) => {
            const current = styles.find((s) => s.id === seed.id) ?? seed;
            const isPrimary = seed.id === UI_PRIMARY_ID;
            const role = isPrimary ? "шрифт и фон" : "панели и акценты";
            return (
              <div className="ui-style" key={seed.id}>
                <div className="settings-row">
                  <span
                    className="style-swatch"
                    style={{
                      background: current.background_color,
                      color: current.color,
                    }}
                  >
                    Aa
                  </span>
                  <span className="settings-name">{current.title}</span>
                  <input
                    type="color"
                    value={current.background_color}
                    aria-label={`${current.title}: фон (${role})`}
                    onChange={(e) =>
                      scheduleUiSave({
                        ...current,
                        background_color: e.target.value,
                      })
                    }
                  />
                  <input
                    type="color"
                    value={current.color}
                    aria-label={`${current.title}: цвет (${role})`}
                    onChange={(e) =>
                      scheduleUiSave({ ...current, color: e.target.value })
                    }
                  />
                </div>
                <span className="settings-hint">
                  {UI_STYLE_HINTS[seed.id]}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="settings-section">
        <h3>Данные</h3>
        <button
          className={`btn btn--danger settings-clear${clearArmed ? " is-armed" : ""}`}
          type="button"
          onClick={() => {
            if (clearArmed) {
              onClearAll();
              setClearArmed(false);
            } else {
              setClearArmed(true);
            }
          }}
        >
          {clearArmed ? "Подтвердить очистку" : "Очистить все данные"}
        </button>
      </section>
    </div>
  );
}
