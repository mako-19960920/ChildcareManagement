// 状態ラベル（基本設計書 5.5）

import { Check, Contrast, Hourglass, Milk, Sun, TriangleExclamationPoint, type LucideIcon } from "lucide-react";
import type { ChildSummary, Schedule } from "@/lib/types";

const STYLES: Record<string, { icon?: LucideIcon; className: string; text: string }> = {
  all_day: { icon: Sun, className: "bg-[#fff8e1] text-[#6d4c00]", text: "終日" },
  undecided: { icon: Hourglass, className: "bg-[#f1f1f1] text-[#555555]", text: "時間未定" },
  expected: { icon: Milk, className: "bg-[#f3e5f5] text-[#6a1b9a]", text: "出産予定" },
  overdue: { icon: TriangleExclamationPoint, className: "bg-warn-bg text-warn", text: "期限切れ" },
  completed: { icon: Check, className: "bg-[#e8f5e9] text-[#2e7d32]", text: "完了" },
  partial: { icon: Contrast, className: "bg-[#e3f2fd] text-[#1565c0]", text: "" },
  not_completed: { className: "border border-[#bdbdbd] bg-white text-sub", text: "未完了" },
};

export type StatusKind = "all_day" | "undecided" | "expected" | "overdue" | "completed" | "partial" | "not_completed";

export default function StatusLabel({ kind, text }: { kind: StatusKind; text?: string }) {
  const { icon: Icon, className, text: defaultText } = STYLES[kind];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-sm leading-5 whitespace-nowrap ${className}`}
    >
      {Icon && <Icon size={14} aria-hidden />}
      {text ?? defaultText}
    </span>
  );
}

/** 予定全体の完了状態のラベル（✓完了／◐ 1/2人完了／未完了） */
export function CompletionLabel({ schedule }: { schedule: Schedule }) {
  if (schedule.completion_status === "partial") {
    return <StatusLabel kind="partial" text={`${schedule.completed_count}/${schedule.total_count}人完了`} />;
  }
  return <StatusLabel kind={schedule.completion_status} />;
}

/** 年齢（出産予定は「出産予定」のラベル） */
export function AgeLabel({ child }: { child: Pick<ChildSummary, "birth_status" | "age_label"> }) {
  if (child.birth_status === "expected") return <StatusLabel kind="expected" />;
  return <span className="shrink-0 text-sm text-sub">{child.age_label}</span>;
}

/** 時間設定のラベル（終日・時間未定）。時間指定のときは何も表示しない */
export function TimeTypeLabel({ schedule }: { schedule: Schedule }) {
  if (schedule.time_type === "timed") return null;
  return <StatusLabel kind={schedule.time_type} />;
}
