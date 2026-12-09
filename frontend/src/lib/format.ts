// 日付・時間の表示（詳細設計書 8.2）。
// 日付は "2026-12-08" の文字列のまま扱い、端末の時差に左右されないよう UTC で計算する。

import type { Schedule } from "./types";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

function parts(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return { year, month, day, weekday: WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] };
}

/** 一覧の日付：12/8(火) */
export function formatShortDate(value: string): string {
  const { month, day, weekday } = parts(value);
  return `${month}/${day}(${weekday})`;
}

/** 詳細の日付：2026/12/8(火) */
export function formatLongDate(value: string): string {
  const { year, month, day, weekday } = parts(value);
  return `${year}/${month}/${day}(${weekday})`;
}

/** 曜日を付けない日付：2023/10/15（生年月日など） */
export function formatPlainDate(value: string): string {
  const { year, month, day } = parts(value);
  return `${year}/${month}/${day}`;
}

/** 時間指定の予定の時間：10:00〜11:00、〜17:00、10:00〜（それ以外は null） */
export function formatTime(schedule: Pick<Schedule, "time_type" | "start_time" | "end_time">): string | null {
  if (schedule.time_type !== "timed") return null;
  return `${schedule.start_time ?? ""}〜${schedule.end_time ?? ""}`;
}

/** "2026-12-08" を n 日ずらす */
export function addDays(value: string, days: number): string {
  const { year, month, day } = parts(value);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** "2026-12" を n か月ずらす */
export function addMonths(value: string, months: number): string {
  const [year, month] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + months, 1)).toISOString().slice(0, 7);
}

/** 端末の時計から求めた今日（JST）。入力チェックの目安に使う（正式な判定はサーバー側） */
export function todayInJst(): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** 予定を日付ごとにまとめる（並び順は API の順のまま） */
export function groupByDate(schedules: Schedule[]): [string, Schedule[]][] {
  const groups = new Map<string, Schedule[]>();
  for (const schedule of schedules) {
    const list = groups.get(schedule.schedule_date) ?? [];
    list.push(schedule);
    groups.set(schedule.schedule_date, list);
  }
  return [...groups.entries()];
}
