"use client";

// 完了チェックと「全員完了」ボタン（詳細設計書 8.5）。押すとすぐに保存する。

import { useState } from "react";
import { api, ApiError, errorMessage, SCHEDULE_NOT_FOUND_MESSAGE } from "@/lib/api";
import type { Schedule } from "@/lib/types";
import { Dot } from "./ChildDots";

type CompletionChecksProps = {
  schedule: Schedule;
  /** 保存後に、返ってきた予定を受け取る */
  onUpdated: (schedule: Schedule) => void | Promise<void>;
  /** エラーのメッセージ（成功したときは null） */
  onError: (message: string | null) => void;
  /** column：子どもを縦に並べる（予定詳細） */
  layout?: "row" | "column";
};

export default function CompletionChecks({ schedule, onUpdated, onError, layout = "row" }: CompletionChecksProps) {
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<Schedule>) {
    setBusy(true);
    onError(null);
    try {
      await onUpdated(await action());
    } catch (error) {
      onError(error instanceof ApiError && error.isNotFound ? SCHEDULE_NOT_FOUND_MESSAGE : errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const allDone = schedule.completion_status === "completed";

  return (
    <div className={`flex gap-x-4 ${layout === "column" ? "flex-col" : "flex-wrap items-center"}`}>
      {schedule.children.map((child) => (
        <label key={child.id} className="flex min-h-11 cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="size-5 accent-accent"
            checked={child.is_completed}
            disabled={busy}
            onChange={(event) => run(() => api.setCompletion(schedule.id, child.id, event.target.checked))}
          />
          <Dot color={child.theme_color} />
          {child.name}
        </label>
      ))}
      <button
        type="button"
        onClick={() => run(() => api.completeAll(schedule.id))}
        disabled={busy || allDone}
        className={`min-h-11 rounded-full bg-main px-5 font-bold text-main-ink hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 ${
          layout === "column" ? "self-end" : "ml-auto"
        }`}
      >
        全員完了
      </button>
    </div>
  );
}
