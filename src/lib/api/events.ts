import type { ApiModelResponse, Event } from "@/types/models";
import { call } from "./invoke";

const cmd = "events";

export async function getAll(): Promise<Event[]> {
  const res = await call<ApiModelResponse<Event>>(cmd, { op: "get_all" });
  return res.kind === "list" ? res.data : [];
}

export async function getById(id: string): Promise<Event | null> {
  const res = await call<ApiModelResponse<Event>>(cmd, { op: "get_by_id", id });
  return res.kind === "item" ? res.data : null;
}

export async function add(data: Event): Promise<void> {
  await call<ApiModelResponse<Event>>(cmd, { op: "add", data });
}

export async function update(id: string, data: Event): Promise<void> {
  await call<ApiModelResponse<Event>>(cmd, { op: "update", id, data });
}

export async function deleteAll(): Promise<void> {
  await call<ApiModelResponse<Event>>(cmd, { op: "delete_all" });
}

export async function deleteById(id: string): Promise<void> {
  await call<ApiModelResponse<Event>>(cmd, { op: "delete_by_id", id });
}
