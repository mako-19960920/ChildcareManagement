"use client";

// SC-05 予定登録

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loading, NoChildrenNotice } from "@/components/EmptyState";
import ErrorMessage from "@/components/ErrorMessage";
import { PageHeader, useGoBack } from "@/components/Navigation";
import ScheduleForm from "@/components/ScheduleForm";
import { api, errorMessage } from "@/lib/api";
import type { ChildSummary, ScheduleInput } from "@/lib/types";

export default function NewSchedulePage() {
  const router = useRouter();
  const goBack = useGoBack();
  const [childrenList, setChildrenList] = useState<ChildSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  async function handleSave(input: ScheduleInput) {
    const schedule = await api.createSchedule(input);
    // 保存後は予定詳細へ（登録画面は履歴に残さない）
    router.replace(`/schedules/detail?id=${schedule.id}`);
  }

  return (
    <>
      <PageHeader title="予定登録" backFallback="/" />
      <ErrorMessage message={error} />
      {!childrenList ? (
        !error && <Loading />
      ) : childrenList.length === 0 ? (
        <NoChildrenNotice />
      ) : (
        <ScheduleForm childrenList={childrenList} onSave={handleSave} onCancel={() => goBack("/")} />
      )}
    </>
  );
}
