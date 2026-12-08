"use client";

// SC-08 子ども詳細

import { Pencil, Trash } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Dot } from "@/components/ChildDots";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState, { Loading } from "@/components/EmptyState";
import ErrorMessage from "@/components/ErrorMessage";
import { PageHeader } from "@/components/Navigation";
import { AgeLabel } from "@/components/StatusLabel";
import { api, ApiError, CHILD_NOT_FOUND_MESSAGE, errorMessage, parseId } from "@/lib/api";
import { ALLERGY_STATUSES, BIRTH_STATUSES, BLOOD_TYPES, GENDERS } from "@/lib/constants";
import { formatPlainDate } from "@/lib/format";
import type { Child, DeletionSummary } from "@/lib/types";

export default function ChildDetailPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ChildDetail />
    </Suspense>
  );
}

function ChildDetail() {
  const router = useRouter();
  const id = parseId(useSearchParams().get("id"));
  const [child, setChild] = useState<Child | null>(null);
  const [notFound, setNotFound] = useState(id === null);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<DeletionSummary | null>(null);
  const [busy, setBusy] = useState(false);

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

  function handleError(e: unknown) {
    if (e instanceof ApiError && e.isNotFound) setNotFound(true);
    else setError(errorMessage(e));
  }

  // 削除の確認ダイアログを開く前に、一緒に削除される予定の件数を取得する（C-06）
  async function openDeleteDialog() {
    if (!child) return;
    setBusy(true);
    setError(null);
    try {
      setSummary(await api.getDeletionSummary(child.id));
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!child) return;
    setBusy(true);
    try {
      await api.deleteChild(child.id);
      router.replace("/children");
    } catch (e) {
      setBusy(false);
      setSummary(null);
      handleError(e);
    }
  }

  return (
    <>
      <PageHeader title="子ども詳細" backFallback="/children" />
      <ErrorMessage message={error} />

      {notFound ? (
        <EmptyState message={CHILD_NOT_FOUND_MESSAGE} action={{ href: "/children", label: "子ども一覧へ" }} />
      ) : !child ? (
        !error && <Loading />
      ) : (
        <>
          <section className="mb-4 rounded-2xl bg-pale p-4">
            <div className="flex items-center gap-3">
              <Dot color={child.theme_color} size={20} />
              <h2 className="flex-1 text-xl font-bold break-all">{child.name}</h2>
              <AgeLabel child={child} />
            </div>
            <p className="mt-2 text-sm">
              <span className="mr-3">{BIRTH_STATUSES[child.birth_status]}</span>
              {child.birth_status === "born" ? (
                <>
                  <span className="text-sub">生年月日 </span>
                  {child.birth_date && formatPlainDate(child.birth_date)}
                </>
              ) : (
                <>
                  <span className="text-sub">出産予定日 </span>
                  {child.due_date && formatPlainDate(child.due_date)}
                </>
              )}
            </p>
          </section>

          <InfoSection
            title="基本情報"
            rows={[
              ["性別", child.gender && GENDERS[child.gender]],
              ["血液型", child.blood_type && BLOOD_TYPES[child.blood_type]],
              ["学校・保育園・幼稚園名", child.school_name],
            ]}
          />
          <InfoSection
            title="健康・医療"
            rows={[
              ["アレルギーの有無", child.allergy_status && ALLERGY_STATUSES[child.allergy_status]],
              ["アレルギーの種類", child.allergy_types],
              ["アレルギー症状・注意事項", child.allergy_notes],
              ["持病・既往歴", child.medical_history],
              ["常用薬", child.regular_medicine],
              ["かかりつけ医", child.family_doctor],
            ]}
          />
          <InfoSection title="メモ" rows={[["メモ", child.memo]]} hideLabel />

          <div className="mt-6 flex justify-between gap-3">
            <Link
              href={`/children/edit?id=${child.id}`}
              className="flex min-h-11 items-center gap-2 rounded-full bg-main px-6 font-bold text-main-ink hover:brightness-95"
            >
              <Pencil size={18} aria-hidden />
              編集
            </Link>
            <button
              type="button"
              onClick={openDeleteDialog}
              disabled={busy}
              className="flex min-h-11 items-center gap-2 rounded-full border border-warn px-6 text-warn hover:bg-warn-bg disabled:opacity-50"
            >
              <Trash size={18} aria-hidden />
              削除
            </button>
          </div>

          <ConfirmDialog
            open={summary !== null}
            busy={busy}
            onCancel={() => setSummary(null)}
            onConfirm={handleDelete}
          >
            <p className="font-bold">「{child.name}」を削除しますか？</p>
            <ul className="text-sm">
              <li>
                ・{child.name}だけの予定 {summary?.delete_schedule_count ?? 0}件 も削除されます。
              </li>
              <li>
                ・他の子どもと共通の予定 {summary?.unlink_schedule_count ?? 0}件 は残り、{child.name}
                の紐づけだけが外れます。
              </li>
            </ul>
            <p className="text-sm text-warn">削除すると元に戻せません。</p>
          </ConfirmDialog>
        </>
      )}
    </>
  );
}

/** 項目のまとまり。未入力の項目は「未設定」 */
function InfoSection({
  title,
  rows,
  hideLabel,
}: {
  title: string;
  rows: [string, string | null][];
  hideLabel?: boolean;
}) {
  return (
    <section className="mb-4 rounded-2xl border border-line p-4">
      <h2 className="mb-2 font-bold text-accent">{title}</h2>
      <dl className="space-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className={hideLabel ? "" : "md:flex md:gap-4"}>
            <dt className={hideLabel ? "sr-only" : "text-sm text-sub md:w-48 md:shrink-0"}>{label}</dt>
            <dd className={`break-words whitespace-pre-wrap ${value ? "" : "text-sub"}`}>{value ?? "未設定"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
