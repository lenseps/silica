import type { ApiModelResponse, Tag } from "@/types/models";
import { call } from "./invoke";

const cmd = "tags";

export async function getAll(): Promise<Tag[]> {
  const res = await call<ApiModelResponse<Tag>>(cmd, { op: "get_all" });
  return res.kind === "list" ? res.data : [];
}

export async function getById(id: string): Promise<Tag | null> {
  const res = await call<ApiModelResponse<Tag>>(cmd, { op: "get_by_id", id });
  return res.kind === "item" ? res.data : null;
}

export async function add(data: Tag): Promise<void> {
  await call<ApiModelResponse<Tag>>(cmd, { op: "add", data });
}

export async function update(id: string, data: Tag): Promise<void> {
  await call<ApiModelResponse<Tag>>(cmd, { op: "update", id, data });
}

export async function deleteAll(): Promise<void> {
  await call<ApiModelResponse<Tag>>(cmd, { op: "delete_all" });
}

export async function deleteById(id: string): Promise<void> {
  await call<ApiModelResponse<Tag>>(cmd, { op: "delete_by_id", id });
}
