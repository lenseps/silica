/** Модели данных, приходящие с бэкенда (Rust, Serde). Имена полей — snake_case. */

/** Uuid в Rust. */
export type Id = string;
/** DateTime<Utc> в Rust, сериализуется в ISO-8601. */
export type Timestamp = string;

export type Priority = "DoFirst" | "Schedule" | "Delegate" | "Delete";
export type Status = "Planned" | "Canceled" | "InProgress" | "Finished";

export interface Style {
  id: Id;
  title: string;
  color: string;
  background_color: string;
}

export interface Tag {
  id: Id;
  name: string;
  style?: Id;
}

/** Общая часть Task и Event (Record в Rust, serde flatten). */
export interface RecordBase {
  id: Id;
  title: string;
  annotation?: string;
  description?: string;
  style?: Id;
  tags: Id[];
  rrule: string;
  created_at: Timestamp;
}

export interface Task extends RecordBase {
  start_at: Timestamp;
  end_at: Timestamp;
  priority: Priority;
  status: Status;
  deadline?: Timestamp;
}

export interface Event extends RecordBase {
  start_at: Timestamp;
  end_at: Timestamp;
}

/** Ответ любой команды api_v1 (serde tag = "kind"). */
export type ApiModelResponse<T> =
  | { kind: "empty" }
  | { kind: "item"; data: T }
  | { kind: "list"; data: T[] };
