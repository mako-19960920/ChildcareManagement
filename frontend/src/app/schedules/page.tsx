"use client";

// SC-03 予定一覧

import { useEffect, useState } from "react";
import { Loading } from "@/components/EmptyState";
import ErrorMessage from "@/components/ErrorMessage";
import FilterPanel, { EMPTY_FILTER, FilterButton, FilterSummary } from "@/components/FilterPanel";
import { AddButton, PageHeader } from "@/components/Navigation";
import { ScheduleCardList } from "@/components/ScheduleCard";
import { api, errorMessage } from "@/lib/api";
import { formatShortDate, groupByDate } from "@/lib/format";
import type { ChildSummary, Filter, Schedule } from "@/lib/types";

export default function SchedulesPage() {
  const [showPast, setShowPast] = useState(false);
  const [filter, setFilter] = useState<Filter>(EMPTY_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  const [childrenList, setChildrenList] = useState<ChildSummary[]>([]);
  // 表示中の条件（過去の予定の表示・絞り込み）と、その条件で取得した予定
  const [result, setResult] = useState<{ key: string; schedules: Schedule[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const key = JSON.stringify([showPast, filter]);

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
    let ignore = false;
    api
      .listSchedules(showPast ? "all" : "upcoming", filter)
      .then((data) => {
        if (ignore) return;
        setResult({ key, schedules: data.schedules });
        setError(null);
      })
      .catch((e) => !ignore && setError(errorMessage(e)));
    return () => {
      ignore = true;
    };
  }, [key, showPast, filter]);

  return (
    <>
      <PageHeader
        title="予定一覧"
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

      <label className="mb-2 inline-flex min-h-11 cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          className="size-5 accent-accent"
          checked={showPast}
          onChange={(event) => setShowPast(event.target.checked)}
        />
        過去の予定も表示
      </label>
      <FilterSummary filter={filter} childrenList={childrenList} onClear={() => setFilter(EMPTY_FILTER)} />

      {!result ? (
        !error && <Loading />
      ) : (
        <div className={result.key === key ? "" : "opacity-60"}>
          {result.schedules.length === 0 ? (
            <ScheduleCardList schedules={[]} />
          ) : (
            groupByDate(result.schedules).map(([date, schedules]) => (
              <section key={date} className="mb-4">
                <h2 className="mb-2 font-bold">{formatShortDate(date)}</h2>
                <ScheduleCardList schedules={schedules} />
              </section>
            ))
          )}
        </div>
      )}
    </>
  );
}
