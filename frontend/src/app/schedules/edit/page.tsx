"use client";

// SC-06 予定編集

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import EmptyState, { Loading } from "@/components/EmptyState";
import ErrorMessage from "@/components/ErrorMessage";
import { PageHeader, useGoBack } from "@/components/Navigation";
import ScheduleForm from "@/components/ScheduleForm";
import { api, ApiError, errorMessage, parseId, SCHEDULE_NOT_FOUND_MESSAGE } from "@/lib/api";
import type { ChildSummary, Schedule, ScheduleInput } from "@/lib/types";

export default function EditSchedulePage() {
  return (
    <Suspense fallback={<Loading />}>
      <EditSchedule />
    </Suspense>
  );
}

function EditSchedule() {
  const goBack = useGoBack();
  const id = parseId(useSearchParams().get("id"));
  const [data, setData] = useState<{ schedule: Schedule; childrenList: ChildSummary[] } | null>(null);
  const [notFound, setNotFound] = useState(id === null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id === null) return;
    let ignore = false;
    Promise.all([api.getSchedule(id), api.listChildren()])
      .then(([schedule, childrenList]) => !ignore && setData({ schedule, childrenList }))
      .catch((e) => {
        if (ignore) return;
        if (e instanceof ApiError && e.isNotFound) setNotFound(true);
        else setError(errorMessage(e));
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  const detailUrl = `/schedules/detail?id=${id}`;

  async function handleSave(input: ScheduleInput) {
    await api.updateSchedule(id!, input);
    // 保存後は予定詳細へ戻る（詳細は表示のたびに最新の内容を取得する）
    goBack(detailUrl);
  }

  return (
    <>
      <PageHeader title="予定編集" backFallback={notFound ? "/" : detailUrl} />
      <ErrorMessage message={error} />
      {notFound ? (
        <EmptyState message={SCHEDULE_NOT_FOUND_MESSAGE} action={{ href: "/", label: "ホームへ" }} />
      ) : !data ? (
        !error && <Loading />
      ) : (
        <ScheduleForm
          initial={data.schedule}
          childrenList={data.childrenList}
          onSave={handleSave}
          onCancel={() => goBack(detailUrl)}
          notFoundMessage={SCHEDULE_NOT_FOUND_MESSAGE}
        />
      )}
    </>
  );
}
