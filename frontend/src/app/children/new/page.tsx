"use client";

// SC-09 子ども登録

import { useRouter } from "next/navigation";
import ChildForm from "@/components/ChildForm";
import { PageHeader, useGoBack } from "@/components/Navigation";
import { api } from "@/lib/api";
import type { ChildInput } from "@/lib/types";

export default function NewChildPage() {
  const router = useRouter();
  const goBack = useGoBack();

  async function handleSave(input: ChildInput) {
    const child = await api.createChild(input);
    // 保存後は子ども詳細へ（登録画面は履歴に残さない）
    router.replace(`/children/detail?id=${child.id}`);
  }

  return (
    <>
      <PageHeader title="子ども登録" backFallback="/children" />
      <ChildForm onSave={handleSave} onCancel={() => goBack("/children")} />
    </>
  );
}
