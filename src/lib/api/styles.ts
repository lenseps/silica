import type { ApiModelResponse, Style } from "@/types/models";
import { call } from "./invoke";

const cmd = "styles";

export async function getAll(): Promise<Style[]> {
  const res = await call<ApiModelResponse<Style>>(cmd, { op: "get_all" });
  return res.kind === "list" ? res.data : [];
}

export async function getById(id: string): Promise<Style | null> {
  const res = await call<ApiModelResponse<Style>>(cmd, { op: "get_by_id", id });
  return res.kind === "item" ? res.data : null;
}

export async function add(data: Style): Promise<void> {
  await call<ApiModelResponse<Style>>(cmd, { op: "add", data });
}

export async function update(id: string, data: Style): Promise<void> {
  await call<ApiModelResponse<Style>>(cmd, { op: "update", id, data });
}

export async function deleteAll(): Promise<void> {
  await call<ApiModelResponse<Style>>(cmd, { op: "delete_all" });
}

export async function deleteById(id: string): Promise<void> {
  await call<ApiModelResponse<Style>>(cmd, { op: "delete_by_id", id });
}
