import type { Event, Task } from "@/types/models";
import { DAY_MS } from "./format";

const iso = (d: Date) => d.toISOString();
const uuid = () => crypto.randomUUID();

/** Демо-данные для первой загрузки, когда хранилище пустое. */
export const buildDemoRecords = (
  now = new Date(),
): { events: Event[]; tasks: Task[] } => {
  const base = new Date(now);
  base.setHours(0, 0, 0, 0);
  const at = (days: number) => new Date(base.getTime() + days * DAY_MS);
  const created = iso(now);

  const events: Event[] = [
    {
      id: uuid(),
      title: "Исследование аудитории",
      tags: [],
      rrule: "",
      created_at: created,
      start_at: iso(at(-6)),
      end_at: iso(at(-1)),
    },
    {
      id: uuid(),
      title: "Дизайн-концепция",
      tags: [],
      rrule: "",
      created_at: created,
      start_at: iso(at(1)),
      end_at: iso(at(5)),
    },
  ];

  const tasks: Task[] = [
    {
      id: uuid(),
      title: "Согласовать бриф",
      tags: [],
      rrule: "",
      created_at: created,
      start_at: iso(at(-2)),
      end_at: iso(at(0)),
      priority: "Schedule",
      status: "Planned",
      deadline: iso(at(-2)),
    },
    {
      id: uuid(),
      title: "Передать макеты",
      tags: [],
      rrule: "",
      created_at: created,
      start_at: iso(at(4)),
      end_at: iso(at(6)),
      priority: "DoFirst",
      status: "InProgress",
      deadline: iso(at(4)),
    },
  ];

  return { events, tasks };
};
