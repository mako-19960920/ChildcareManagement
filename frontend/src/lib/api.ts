// API を呼ぶ共通の関数（詳細設計書 8.2）。
// 接続先は環境変数 NEXT_PUBLIC_API_BASE_URL。空のときは、画面と同じ入口の /api を使う（公開環境）。

import type {
  Child,
  ChildInput,
  ChildSummary,
  DeletionSummary,
  FieldErrors,
  Filter,
  Home,
  Schedule,
  ScheduleInput,
  ScheduleList,
} from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export const NETWORK_ERROR_MESSAGE = "通信に失敗しました。時間をおいて、もう一度お試しください。";
export const SERVER_ERROR_MESSAGE = "問題が発生しました。時間をおいて、もう一度お試しください。";
export const SCHEDULE_NOT_FOUND_MESSAGE = "この予定は見つかりませんでした。削除された可能性があります。";
export const CHILD_NOT_FOUND_MESSAGE = "この子どもは見つかりませんでした。削除された可能性があります。";

/** API のエラー。status が 0 のときは通信の失敗 */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fieldErrors: FieldErrors = {},
  ) {
    super(message);
  }

  get isNotFound() {
    return this.status === 404;
  }

  get isValidation() {
    return this.status === 422;
  }
}

/** 画面上部に表示するメッセージ（404 は画面ごとのメッセージを使う） */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 0) return NETWORK_ERROR_MESSAGE;
  return SERVER_ERROR_MESSAGE;
}

/** URL の ?id= を数値にする（正しくない値は null） */
export function parseId(value: string | null): number | null {
  const id = Number(value);
  return value && Number.isInteger(id) && id > 0 ? id : null;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: init.body ? { "Content-Type": "application/json" } : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  }

  if (response.status === 204) return undefined as T;

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // 本文が JSON でない（Nginx のエラー画面など）
  }

  if (!response.ok) {
    const data = (body ?? {}) as { message?: string; errors?: { field: string; message: string }[] };
    const fieldErrors: FieldErrors = {};
    for (const error of data.errors ?? []) {
      // 同じ項目に複数のエラーがあるときは、最初のものを表示する
      if (!(error.field in fieldErrors)) fieldErrors[error.field] = error.message;
    }
    throw new ApiError(response.status, data.message ?? SERVER_ERROR_MESSAGE, fieldErrors);
  }
  return body as T;
}

function send<T>(method: string, path: string, data?: unknown): Promise<T> {
  return request<T>(path, { method, body: data === undefined ? undefined : JSON.stringify(data) });
}

function filterQuery(filter: Filter): string[] {
  return [
    ...filter.childIds.map((id) => `child_ids=${id}`),
    ...filter.categories.map((category) => `categories=${category}`),
  ];
}

export const api = {
  // 子ども（C-01〜C-06）
  listChildren: () => request<{ children: ChildSummary[] }>("/api/children").then((body) => body.children),
  createChild: (input: ChildInput) => send<Child>("POST", "/api/children", input),
  getChild: (id: number) => request<Child>(`/api/children/${id}`),
  updateChild: (id: number, input: ChildInput) => send<Child>("PUT", `/api/children/${id}`, input),
  deleteChild: (id: number) => send<void>("DELETE", `/api/children/${id}`),
  getDeletionSummary: (id: number) => request<DeletionSummary>(`/api/children/${id}/deletion-summary`),

  // 予定（S-01〜S-07）
  listSchedules: (range: "month" | "upcoming" | "all", filter: Filter, month?: string) => {
    const query = [`range=${range}`, ...(month ? [`month=${month}`] : []), ...filterQuery(filter)];
    return request<ScheduleList>(`/api/schedules?${query.join("&")}`);
  },
  createSchedule: (input: ScheduleInput) => send<Schedule>("POST", "/api/schedules", input),
  getSchedule: (id: number) => request<Schedule>(`/api/schedules/${id}`),
  updateSchedule: (id: number, input: ScheduleInput) => send<Schedule>("PUT", `/api/schedules/${id}`, input),
  deleteSchedule: (id: number) => send<void>("DELETE", `/api/schedules/${id}`),
  setCompletion: (id: number, childId: number, isCompleted: boolean) =>
    send<Schedule>("PUT", `/api/schedules/${id}/children/${childId}/completion`, { is_completed: isCompleted }),
  completeAll: (id: number) => send<Schedule>("POST", `/api/schedules/${id}/complete-all`),

  // ホーム（H-01）
  getHome: () => request<Home>("/api/home"),
};
