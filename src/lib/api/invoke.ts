import { invoke } from "@tauri-apps/api/core";

/** Вызов tauri-команды api_v1 вида invoke(cmd, { request }). Ошибка логируется и пробрасывается наверх. */
export async function call<T>(
  cmd: string,
  request: Record<string, unknown>,
): Promise<T> {
  return invoke<T>(cmd, { request }).catch((error) => {
    console.error(`[${cmd}]`, error);
    throw error;
  });
}
