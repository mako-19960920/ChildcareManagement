"use client";

// SC-02 カレンダー

import { useEffect, useRef, useState } from "react";
import { Loading } from "@/components/EmptyState";
import ErrorMessage from "@/components/ErrorMessage";
import FilterPanel, { EMPTY_FILTER, FilterButton, FilterSummary } from "@/components/FilterPanel";
import MonthCalendar from "@/components/MonthCalendar";
import { AddButton, PageHeader } from "@/components/Navigation";
import { ScheduleCardList } from "@/components/ScheduleCard";
import { api, errorMessage } from "@/lib/api";
import { addMonths, formatShortDate } from "@/lib/format";
import type { ChildSummary, Filter, Schedule } from "@/lib/types";

export default function CalendarPage() {
  // 最初は今月を表示する。今月・今日は API が返す日本時間の値を使う（month が null のときは今月を取得する）
  const [month, setMonth] = useState<string | null>(null);
  const [today, setToday] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>(EMPTY_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  const [childrenList, setChildrenList] = useState<ChildSummary[]>([]);
  const [result, setResult] = useState<{ key: string; schedules: Schedule[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const key = JSON.stringify([month, filter]);
  // 取得済みの条件（今月を取得して month を決めたときに、同じ月をもう一度取得しないため）
  const loadedKey = useRef<string | null>(null);

  useEffect(() => {
    let ignore = false;
    api
      .listChildren()
      .then((list) => !ignore && setChildrenList(list))
      .catch((e) => !ignore && setError(errorMessage(e)));
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (loadedKey.current === key) return;
    let ignore = false;
    api
      .listSchedules("month", filter, month ?? undefined)
      .then((data) => {
        if (ignore) return;
        const loaded = JSON.stringify([data.month, filter]);
        loadedKey.current = loaded;
        setMonth(data.month);
        setToday(data.today);
        setResult({ key: loaded, schedules: data.schedules });
        setError(null);
      })
      .catch((e) => !ignore && setError(errorMessage(e)));
    return () => {
      ignore = true;
    };
  }, [key, month, filter]);

  function changeMonth(diff: number) {
    if (!month) return;
    setMonth(addMonths(month, diff));
    setSelected(null);
  }

  // 取得中は、前の月の予定を表示しない
  const loaded = result !== null && result.key === key;
  const schedules = result !== null && result.key === key ? result.schedules : [];

  return (
    <>
      <PageHeader
        title="カレンダー"
        actions={
          <>
            <FilterButton open={filterOpen} filter={filter} onClick={() => setFilterOpen((open) => !open)} />
            <AddButton href="/schedules/new" label="予定" />
          </>
        }
      />
      <FilterPanel
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        childrenList={childrenList}
        filter={filter}
        onChange={setFilter}
      />
      <ErrorMessage message={error} />
      <FilterSummary filter={filter} childrenList={childrenList} onClear={() => setFilter(EMPTY_FILTER)} />

      {!month ? (
        !error && <Loading />
      ) : (
        <CalendarBody
          month={month}
          today={today ?? ""}
          selected={selected}
          loaded={loaded}
          schedules={schedules}
          onSelect={setSelected}
          onMonthChange={changeMonth}
        />
      )}
    </>
  );
}

function CalendarBody({
  month,
  today,
  selected,
  loaded,
  schedules,
  onSelect,
  onMonthChange,
}: {
  month: string;
  today: string;
  selected: string | null;
  loaded: boolean;
  schedules: Schedule[];
  onSelect: (date: string) => void;
  onMonthChange: (diff: number) => void;
}) {
  // 選択中の日付。月を切り替えたときは、今日（その月にあれば）か1日を選ぶ
  const selectedDate = selected ?? (today.startsWith(month) ? today : `${month}-01`);

  return (
    <>
      <MonthCalendar
        month={month}
        today={today}
        selected={selectedDate}
        schedules={schedules}
        onSelect={onSelect}
        onMonthChange={onMonthChange}
      />
      <section className="mt-6">
        <h2 className="mb-2 font-bold">{formatShortDate(selectedDate)} の予定</h2>
        {loaded ? (
          <ScheduleCardList schedules={schedules.filter((schedule) => schedule.schedule_date === selectedDate)} />
        ) : (
          <Loading />
        )}
      </section>
    </>
  );
}
