import { useCallback, useEffect, useState } from "react";
import * as eventsApi from "@/lib/api/events";
import * as stylesApi from "@/lib/api/styles";
import * as tagsApi from "@/lib/api/tags";
import * as tasksApi from "@/lib/api/tasks";
import { buildDemoRecords } from "@/lib/timeline/demo";
import {
  UI_STYLE_SEEDS,
  isUiStyle,
  migrateUiStyle,
} from "@/lib/uiTheme";
import type { Event, Style, Tag, Task } from "@/types/models";

const SEEDED_KEY = "silica.demo-seeded";

export interface AppError {
  id: number;
  message: string;
}

/** Человекочитаемый текст ошибки (invoke отклоняется строкой). */
const errorMessage = (error: unknown): string => {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  return String(error);
};

let errorSeq = 0;

/** Данные приложения: загрузка, демо-записи и CRUD через lib/api. */
export function useRecords() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [styles, setStyles] = useState<Style[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [errors, setErrors] = useState<AppError[]>([]);

  const pushError = useCallback((error: unknown) => {
    console.error("[records]", error);
    setErrors((prev) => [...prev, { id: ++errorSeq, message: errorMessage(error) }]);
  }, []);

  const dismissError = useCallback(
    (id: number) => setErrors((prev) => prev.filter((e) => e.id !== id)),
    [],
  );

  const refreshTasks = useCallback(async () => setTasks(await tasksApi.getAll()), []);
  const refreshEvents = useCallback(async () => setEvents(await eventsApi.getAll()), []);
  const refreshStyles = useCallback(async () => setStyles(await stylesApi.getAll()), []);
  const refreshTags = useCallback(async () => setTags(await tagsApi.getAll()), []);

  const refreshAll = useCallback(async () => {
    const [t, e, s, g] = await Promise.all([
      tasksApi.getAll(),
      eventsApi.getAll(),
      stylesApi.getAll(),
      tagsApi.getAll(),
    ]);
    setTasks(t);
    setEvents(e);
    setStyles(s);
    setTags(g);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [loadedTasks, loadedEvents, loadedStyles] = await Promise.all([
          tasksApi.getAll(),
          eventsApi.getAll(),
          stylesApi.getAll(),
        ]);
        const shouldSeed =
          loadedTasks.length === 0 &&
          loadedEvents.length === 0 &&
          localStorage.getItem(SEEDED_KEY) === null;
        if (shouldSeed) {
          const demo = buildDemoRecords();
          await Promise.all([
            ...demo.tasks.map((task) => tasksApi.add(task)),
            ...demo.events.map((event) => eventsApi.add(event)),
          ]);
          localStorage.setItem(SEEDED_KEY, "1");
        }
        // Служебные стили интерфейса создаются при первом запуске.
        const missingUiStyles = UI_STYLE_SEEDS.filter(
          (seed) => !loadedStyles.some((style) => style.id === seed.id),
        );
        if (missingUiStyles.length > 0) {
          await Promise.all(missingUiStyles.map((style) => stylesApi.add(style)));
        }
        // Старые сиды периводятся на новую схему ролей (шрифт/фон, панели/акценты).
        const migrations = loadedStyles
          .filter((style) => isUiStyle(style.id))
          .map((style) => ({ style, next: migrateUiStyle(style) }))
          .filter(
            (item): item is { style: Style; next: Style } => item.next !== null,
          );
        if (migrations.length > 0) {
          await Promise.all(
            migrations.map((item) => stylesApi.update(item.style.id, item.next)),
          );
        }
        if (cancelled) return;
        await refreshAll();
      } catch (error) {
        if (!cancelled) pushError(error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshAll, pushError]);

  const run = useCallback(
    (action: () => Promise<void>) => action().catch(pushError),
    [pushError],
  );

  const addTask = (data: Task) => run(() => tasksApi.add(data).then(refreshTasks));
  const updateTask = (id: string, data: Task) =>
    run(() => tasksApi.update(id, data).then(refreshTasks));
  const removeTask = (id: string) =>
    run(() => tasksApi.deleteById(id).then(refreshTasks));

  const addEvent = (data: Event) => run(() => eventsApi.add(data).then(refreshEvents));
  const updateEvent = (id: string, data: Event) =>
    run(() => eventsApi.update(id, data).then(refreshEvents));
  const removeEvent = (id: string) =>
    run(() => eventsApi.deleteById(id).then(refreshEvents));

  const addStyle = (data: Style) => run(() => stylesApi.add(data).then(refreshStyles));
  const updateStyle = (id: string, data: Style) =>
    run(() => stylesApi.update(id, data).then(refreshStyles));
  const removeStyle = (id: string) =>
    run(() => stylesApi.deleteById(id).then(refreshStyles));
  const loadStyle = (id: string) =>
    stylesApi.getById(id).catch((error) => {
      pushError(error);
      return null;
    });

  /**
   * Сохранение служебного стиля интерфейса: upsert: после «Очистить все
   * данных» записи в хранилище может ещё не быть — update падал бы с
   * «Record Not Found».
   */
  const saveUiStyle = useCallback(
    (data: Style) =>
      run(async () => {
        const existing = await stylesApi.getAll();
        if (existing.some((style) => style.id === data.id)) {
          await stylesApi.update(data.id, data);
        } else {
          await stylesApi.add(data);
        }
        await refreshStyles();
      }),
    [run, refreshStyles],
  );

  const addTag = (data: Tag) => run(() => tagsApi.add(data).then(refreshTags));
  const updateTag = (id: string, data: Tag) =>
    run(() => tagsApi.update(id, data).then(refreshTags));
  const removeTag = (id: string) =>
    run(() => tagsApi.deleteById(id).then(refreshTags));
  const loadTag = (id: string) =>
    tagsApi.getById(id).catch((error) => {
      pushError(error);
      return null;
    });

  const loadTask = (id: string) =>
    tasksApi.getById(id).catch((error) => {
      pushError(error);
      return null;
    });
  const loadEvent = (id: string) =>
    eventsApi.getById(id).catch((error) => {
      pushError(error);
      return null;
    });

  const clearAll = () =>
    run(async () => {
      await Promise.all([
        tasksApi.deleteAll(),
        eventsApi.deleteAll(),
        tagsApi.deleteAll(),
        stylesApi.deleteAll(),
      ]);
      // Служебные стили интерфейса пересоздаются: без них тема и
      // настройки остаются без рабочих записей.
      await Promise.all(UI_STYLE_SEEDS.map((style) => stylesApi.add(style)));
      await refreshAll();
    });

  return {
    tasks,
    events,
    styles,
    tags,
    errors,
    dismissError,
    addTask,
    updateTask,
    removeTask,
    addEvent,
    updateEvent,
    removeEvent,
    addStyle,
    updateStyle,
    removeStyle,
    loadStyle,
    saveUiStyle,
    addTag,
    updateTag,
    removeTag,
    loadTag,
    loadTask,
    loadEvent,
    clearAll,
  };
}
