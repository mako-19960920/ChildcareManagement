"use client";

// SC-04 予定詳細

import { CalendarDays, MapPin, NotebookPen, Backpack, Pencil, Trash, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import CompletionChecks from "@/components/CompletionChecks";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState, { Loading } from "@/components/EmptyState";
import ErrorMessage from "@/components/ErrorMessage";
import { PageHeader, useGoBack } from "@/components/Navigation";
import StatusLabel, { CompletionLabel, TimeTypeLabel } from "@/components/StatusLabel";
import { api, ApiError, errorMessage, parseId, SCHEDULE_NOT_FOUND_MESSAGE } from "@/lib/api";
import { CATEGORIES } from "@/lib/constants";
import { formatLongDate, formatTime } from "@/lib/format";
import type { Schedule } from "@/lib/types";

export default function ScheduleDetailPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ScheduleDetail />
    </Suspense>
  );
}

function ScheduleDetail() {
  const goBack = useGoBack();
  const id = parseId(useSearchParams().get("id"));
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [notFound, setNotFound] = useState(id === null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (id === null) return;
    let ignore = false;
    api
      .getSchedule(id)
      .then((data) => !ignore && setSchedule(data))
      .catch((e) => {
        if (ignore) return;
        if (e instanceof ApiError && e.isNotFound) setNotFound(true);
        else setError(errorMessage(e));
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  async function handleDelete() {
    if (!schedule) return;
    setDeleting(true);
    try {
      await api.deleteSchedule(schedule.id);
      // 削除後は直前の画面へ（なければホーム）
      goBack("/");
    } catch (e) {
      setDeleting(false);
      setConfirming(false);
      if (e instanceof ApiError && e.isNotFound) setNotFound(true);
      else setError(errorMessage(e));
    }
  }

  const category = schedule && CATEGORIES[schedule.category];
  const time = schedule && formatTime(schedule);

  return (
    <>
      <PageHeader title="予定詳細" backFallback="/" />
      <ErrorMessage message={error} />

      {notFound ? (
        <EmptyState message={SCHEDULE_NOT_FOUND_MESSAGE} action={{ href: "/", label: "ホームへ" }} />
      ) : !schedule || !category ? (
        !error && <Loading />
      ) : (
        <>
          <section className="mb-4 rounded-2xl bg-pale p-4">
            <h2 className="text-xl font-bold break-words">{schedule.title}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-0.5 text-sm">
                <category.icon size={16} aria-hidden />
                {category.label}
              </span>
              {schedule.is_overdue && <StatusLabel kind="overdue" />}
            </div>
            <dl className="mt-3 space-y-2">
              <InfoRow icon={CalendarDays} label="日時">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {formatLongDate(schedule.schedule_date)}
                  {time && <span>{time}</span>}
                  <TimeTypeLabel schedule={schedule} />
                </span>
              </InfoRow>
              <InfoRow icon={MapPin} label="場所">
                {schedule.location}
              </InfoRow>
              <InfoRow icon={Backpack} label="持ち物">
                {schedule.belongings}
              </InfoRow>
              <InfoRow icon={NotebookPen} label="メモ">
                {schedule.memo}
              </InfoRow>
            </dl>
          </section>

          <section className="mb-4 rounded-2xl border border-line p-4">
            <h2 className="mb-1 flex flex-wrap items-center gap-2 font-bold">
              完了状態
              <CompletionLabel schedule={schedule} />
            </h2>
            <CompletionChecks schedule={schedule} onUpdated={setSchedule} onError={setError} layout="column" />
          </section>

          <div className="mt-6 flex justify-between gap-3">
            <Link
              href={`/schedules/edit?id=${schedule.id}`}
              className="flex min-h-11 items-center gap-2 rounded-full bg-main px-6 font-bold text-main-ink hover:brightness-95"
            >
              <Pencil size={18} aria-hidden />
              編集
            </Link>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex min-h-11 items-center gap-2 rounded-full border border-warn px-6 text-warn hover:bg-warn-bg"
            >
              <Trash size={18} aria-hidden />
              削除
            </button>
          </div>

          <ConfirmDialog
            open={confirming}
            busy={deleting}
            onCancel={() => setConfirming(false)}
            onConfirm={handleDelete}
          >
            <p className="font-bold">『{schedule.title}』を削除しますか？</p>
            <p className="text-sm text-warn">削除すると元に戻せません。</p>
          </ConfirmDialog>
        </>
      )}
    </>
  );
}

/** 項目の行（入力がない項目は表示しない） */
function InfoRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <div className="flex gap-2">
      <dt className="mt-0.5 shrink-0">
        <Icon size={20} className="text-accent" aria-hidden />
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="min-w-0 flex-1 break-words whitespace-pre-wrap">{children}</dd>
    </div>
  );
}
