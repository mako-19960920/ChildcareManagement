"use client";

// 月表示のカレンダー（ライブラリを使わずに作る。日曜始まり。基本設計書 4.4.2）
// スマホ：予定がある子どもの色の点（同じ子は1つ、最大4つ）
// PC：予定を最大3件（色の点＋時間またはラベル＋タイトル）、残りは「他N件」

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Schedule } from "@/lib/types";
import ChildDots from "./ChildDots";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
/** 日付の色：日曜は赤、土曜は青 */
const WEEKDAY_TEXT = ["text-[#d32f2f]", "", "", "", "", "", "text-[#1565c0]"];
/** マスの背景：土日は薄い色 */
const WEEKDAY_BG = ["bg-[#fff4f5]", "bg-white", "bg-white", "bg-white", "bg-white", "bg-white", "bg-[#f1f6fd]"];
/** 罫線の色 */
const RULE = "border-[#eadde2]";

type MonthCalendarProps = {
  /** 表示する月（"2026-12"） */
  month: string;
  today: string;
  selected: string;
  schedules: Schedule[];
  onSelect: (date: string) => void;
  onMonthChange: (diff: number) => void;
};

function shortTime(schedule: Schedule) {
  if (schedule.time_type === "all_day") return "終日";
  if (schedule.time_type === "undecided") return "時間未定";
  return schedule.start_time ?? `〜${schedule.end_time}`;
}

/** その日の予定の、対象の子ども（同じ子は1つ。予定の順に並べる） */
function uniqueChildren(schedules: Schedule[]) {
  const seen = new Map<number, Schedule["children"][number]>();
  for (const schedule of schedules) for (const child of schedule.children) seen.set(child.id, child);
  return [...seen.values()];
}

export default function MonthCalendar({ month, today, selected, schedules, onSelect, onMonthChange }: MonthCalendarProps) {
  const [year, monthNumber] = month.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  const byDate = new Map<string, Schedule[]>();
  for (const schedule of schedules) {
    byDate.set(schedule.schedule_date, [...(byDate.get(schedule.schedule_date) ?? []), schedule]);
  }

  const days = Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  // 最後の週も7マスそろえて、罫線を最後まで引く
  const trailing = (7 - ((firstWeekday + daysInMonth) % 7)) % 7;
  const cells: (string | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...days,
    ...Array<null>(trailing).fill(null),
  ];

  return (
    <div>
      <div className="mb-2 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => onMonthChange(-1)}
          aria-label="前の月"
          className="flex size-11 items-center justify-center rounded-full hover:bg-pale"
        >
          <ChevronLeft size={24} aria-hidden />
        </button>
        <h2 className="min-w-32 text-center text-lg font-bold">
          {year}年{monthNumber}月
        </h2>
        <button
          type="button"
          onClick={() => onMonthChange(1)}
          aria-label="次の月"
          className="flex size-11 items-center justify-center rounded-full hover:bg-pale"
        >
          <ChevronRight size={24} aria-hidden />
        </button>
      </div>

      <div className="grid grid-cols-7 pb-1">
        {WEEKDAYS.map((weekday, i) => (
          <div key={weekday} className={`text-center text-sm font-bold ${WEEKDAY_TEXT[i] || "text-sub"}`}>
            {weekday}
          </div>
        ))}
      </div>

      {/* 日付ごとに薄い罫線で区切る（外枠は上・左、各マスは右・下の線） */}
      <div className={`grid grid-cols-7 border-t border-l ${RULE}`}>
        {cells.map((date, index) => {
          const weekday = index % 7;
          const cellClass = `border-r border-b ${RULE} ${WEEKDAY_BG[weekday]}`;
          if (!date) return <div key={`blank-${index}`} className={cellClass} />;
          const day = Number(date.slice(8));
          const daySchedules = byDate.get(date) ?? [];
          const isToday = date === today;
          const isSelected = date === selected;
          return (
            <button
              key={date}
              type="button"
              onClick={() => onSelect(date)}
              aria-pressed={isSelected}
              aria-label={`${monthNumber}月${day}日${isToday ? "（今日）" : ""} 予定${daySchedules.length}件`}
              className={`flex min-h-14 min-w-0 flex-col items-center gap-0.5 p-1 hover:brightness-[0.96] md:min-h-28 md:items-stretch ${cellClass} ${
                isSelected ? "ring-2 ring-accent ring-inset" : ""
              }`}
            >
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm md:self-start ${
                  isToday ? "bg-main font-bold text-main-ink" : WEEKDAY_TEXT[weekday]
                }`}
              >
                {day}
              </span>

              {/* スマホ：子どもの色の点 */}
              <span className="md:hidden">
                <ChildDots items={uniqueChildren(daySchedules)} max={4} size={9} />
              </span>

              {/* PC：予定を最大3件 */}
              <span className="hidden w-full space-y-0.5 md:block">
                {daySchedules.slice(0, 3).map((schedule) => (
                  <span
                    key={schedule.id}
                    className={`flex items-center gap-1 text-sm leading-5 ${
                      schedule.completion_status === "completed" ? "opacity-60" : ""
                    }`}
                  >
                    <span className="flex shrink-0">
                      <ChildDots items={schedule.children} size={10} />
                    </span>
                    <span className="shrink-0 text-sub">{shortTime(schedule)}</span>
                    <span className="truncate">{schedule.title}</span>
                  </span>
                ))}
                {daySchedules.length > 3 && (
                  <span className="block text-sm leading-5 text-sub">他{daySchedules.length - 3}件</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
