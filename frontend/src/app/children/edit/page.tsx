"use client";

// SC-10 子ども編集

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import ChildForm from "@/components/ChildForm";
import EmptyState, { Loading } from "@/components/EmptyState";
import ErrorMessage from "@/components/ErrorMessage";
import { PageHeader, useGoBack } from "@/components/Navigation";
import { api, ApiError, CHILD_NOT_FOUND_MESSAGE, errorMessage, parseId } from "@/lib/api";
import type { Child, ChildInput } from "@/lib/types";

export default function EditChildPage() {
  return (
    <Suspense fallback={<Loading />}>
      <EditChild />
    </Suspense>
  );
}

function EditChild() {
  const goBack = useGoBack();
  const id = parseId(useSearchParams().get("id"));
  const [child, setChild] = useState<Child | null>(null);
  const [notFound, setNotFound] = useState(id === null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id === null) return;
    let ignore = false;
    api
      .getChild(id)
      .then((data) => !ignore && setChild(data))
      .catch((e) => {
        if (ignore) return;
        if (e instanceof ApiError && e.isNotFound) setNotFound(true);
        else setError(errorMessage(e));
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  const detailUrl = `/children/detail?id=${id}`;

  async function handleSave(input: ChildInput) {
    await api.updateChild(id!, input);
    // 保存後は子ども詳細へ戻る（詳細は表示のたびに最新の内容を取得する）
    goBack(detailUrl);
  }

  return (
    <>
      <PageHeader title="子ども編集" backFallback={notFound ? "/children" : detailUrl} />
      <ErrorMessage message={error} />
      {notFound ? (
        <EmptyState message={CHILD_NOT_FOUND_MESSAGE} action={{ href: "/children", label: "子ども一覧へ" }} />
      ) : !child ? (
        !error && <Loading />
      ) : (
        <ChildForm
          initial={child}
          onSave={handleSave}
          onCancel={() => goBack(detailUrl)}
          notFoundMessage={CHILD_NOT_FOUND_MESSAGE}
        />
      )}
    </>
  );
}
