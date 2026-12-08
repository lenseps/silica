import type { ApiModelResponse, Task } from "@/types/models";
import { call } from "./invoke";

const cmd = "tasks";

export async function getAll(): Promise<Task[]> {
  const res = await call<ApiModelResponse<Task>>(cmd, { op: "get_all" });
  return res.kind === "list" ? res.data : [];
}

export async function getById(id: string): Promise<Task | null> {
  const res = await call<ApiModelResponse<Task>>(cmd, { op: "get_by_id", id });
  return res.kind === "item" ? res.data : null;
}

export async function add(data: Task): Promise<void> {
  await call<ApiModelResponse<Task>>(cmd, { op: "add", data });
}

export async function update(id: string, data: Task): Promise<void> {
  await call<ApiModelResponse<Task>>(cmd, { op: "update", id, data });
}

export async function deleteAll(): Promise<void> {
  await call<ApiModelResponse<Task>>(cmd, { op: "delete_all" });
}

export async function deleteById(id: string): Promise<void> {
  await call<ApiModelResponse<Task>>(cmd, { op: "delete_by_id", id });
}
