// 予定カード（基本設計書 4.5）
// 左端に対象の子ども全員の色の点、タイトル、カテゴリ、時間またはラベル、完了状態。全員完了は薄い色。

import Link from "next/link";
import type { ReactNode } from "react";
import { CATEGORIES } from "@/lib/constants";
import { formatShortDate, formatTime } from "@/lib/format";
import type { Schedule } from "@/lib/types";
import ChildDots from "./ChildDots";
import StatusLabel, { CompletionLabel, TimeTypeLabel } from "./StatusLabel";

type ScheduleCardProps = {
  schedule: Schedule;
  /** 日付を表示する（期限切れ欄など、日付の見出しがない場所） */
  showDate?: boolean;
  /** 期限切れなら「期限切れ」の印を付ける（ホームの今日の予定） */
  markOverdue?: boolean;
  /** カードの下に置く部品（完了チェックなど） */
  children?: ReactNode;
};

export default function ScheduleCard({ schedule, showDate, markOverdue, children }: ScheduleCardProps) {
  const category = CATEGORIES[schedule.category];
  const Icon = category.icon;
  const time = formatTime(schedule);
  const done = schedule.completion_status === "completed";

  return (
    <div className="rounded-2xl border border-line bg-white">
      <Link
        href={`/schedules/detail?id=${schedule.id}`}
        className={`flex gap-3 rounded-2xl p-3 hover:bg-pale ${done ? "opacity-60" : ""}`}
      >
        <span className="mt-1.5 w-9 shrink-0">
          <ChildDots items={schedule.children} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-2">
            <span className="flex-1 font-bold break-words">{schedule.title}</span>
            {showDate && <span className="shrink-0 text-sm text-sub">{formatShortDate(schedule.schedule_date)}</span>}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-sub">
            <span className="inline-flex items-center gap-1">
              <Icon size={16} aria-hidden />
              {category.label}
            </span>
            {time && <span className="text-ink">{time}</span>}
            <TimeTypeLabel schedule={schedule} />
            <CompletionLabel schedule={schedule} />
            {markOverdue && schedule.is_overdue && <StatusLabel kind="overdue" />}
          </span>
        </span>
      </Link>
      {children && <div className="border-t border-line px-3 py-2">{children}</div>}
    </div>
  );
}

/** 予定カードの一覧（0件のときは「予定はありません」） */
export function ScheduleCardList({ schedules, markOverdue }: { schedules: Schedule[]; markOverdue?: boolean }) {
  if (schedules.length === 0) return <p className="rounded-2xl bg-pale px-4 py-4 text-center text-sub">予定はありません</p>;
  return (
    <ul className="space-y-2">
      {schedules.map((schedule) => (
        <li key={schedule.id}>
          <ScheduleCard schedule={schedule} markOverdue={markOverdue} />
        </li>
      ))}
    </ul>
  );
}
