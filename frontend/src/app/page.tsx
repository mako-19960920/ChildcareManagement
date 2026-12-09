"use client";

// SC-01 ホーム

import { TriangleExclamationPoint } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Dot } from "@/components/ChildDots";
import CompletionChecks from "@/components/CompletionChecks";
import { Loading, NoChildrenNotice } from "@/components/EmptyState";
import ErrorMessage from "@/components/ErrorMessage";
import { AddButton, PageHeader } from "@/components/Navigation";
import ScheduleCard, { ScheduleCardList } from "@/components/ScheduleCard";
import { AgeLabel } from "@/components/StatusLabel";
import { api, errorMessage } from "@/lib/api";
import { formatShortDate, groupByDate } from "@/lib/format";
import type { Home } from "@/lib/types";

export default function HomePage() {
  const [home, setHome] = useState<Home | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    api
      .getHome()
      .then((data) => !ignore && setHome(data))
      .catch((e) => !ignore && setError(errorMessage(e)));
    return () => {
      ignore = true;
    };
  }, []);

  // 完了の変更後は、ホームのまとめを取得し直す（期限切れ欄から消えるなどの変化を反映するため）
  async function reload() {
    setHome(await api.getHome());
  }

  function showError(message: string | null) {
    setError(message);
    if (message) window.scrollTo({ top: 0 });
  }

  return (
    <>
      <PageHeader title="ホーム" actions={<AddButton href="/schedules/new" label="予定" />} />
      <ErrorMessage message={error} />

      {!home ? (
        !error && <Loading />
      ) : (
        <>
          <section className="mb-6">
            <h2 className="mb-2 font-bold">子ども</h2>
            {home.children.length === 0 ? (
              <NoChildrenNotice />
            ) : (
              // 折り返して並べる（スマホ2列・PC 4列）。人数が増えても全員が一度に見える
              <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
                {home.children.map((child) => (
                  <li key={child.id} className="min-w-0">
                    <Link
                      href={`/children/detail?id=${child.id}`}
                      className="flex h-full min-h-14 items-center gap-2 rounded-2xl border border-line bg-white px-3 py-2 hover:bg-pale"
                    >
                      <Dot color={child.theme_color} size={16} />
                      <span className="flex min-w-0 flex-col items-start">
                        <span className="w-full truncate font-bold">{child.name}</span>
                        <AgeLabel child={child} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {home.overdue.length > 0 && (
            <section className="mb-6 rounded-2xl bg-warn-bg p-3">
              <h2 className="mb-2 flex items-center gap-2 font-bold text-warn">
                <TriangleExclamationPoint size={20} aria-hidden />
                期限を過ぎた未完了の予定（{home.overdue.length}件）
              </h2>
              <ul className="space-y-2">
                {home.overdue.map((schedule) => (
                  <li key={schedule.id}>
                    <ScheduleCard schedule={schedule} showDate>
                      <CompletionChecks schedule={schedule} onUpdated={reload} onError={showError} />
                    </ScheduleCard>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mb-6">
            <h2 className="mb-2 font-bold">
              今日の予定 <span className="ml-1 font-normal text-sub">{formatShortDate(home.today)}</span>
            </h2>
            <ScheduleCardList schedules={home.today_schedules} markOverdue />
          </section>

          <section className="mb-6">
            <h2 className="mb-2 font-bold">今後7日間の予定</h2>
            {home.next_7_days.length === 0 ? (
              <ScheduleCardList schedules={[]} />
            ) : (
              groupByDate(home.next_7_days).map(([date, schedules]) => (
                <div key={date} className="mb-3">
                  <h3 className="mb-1 text-sm font-bold text-sub">{formatShortDate(date)}</h3>
                  <ScheduleCardList schedules={schedules} />
                </div>
              ))
            )}
          </section>
        </>
      )}
    </>
  );
}
