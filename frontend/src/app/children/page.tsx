"use client";

// SC-07 子ども一覧

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Dot } from "@/components/ChildDots";
import EmptyState, { Loading } from "@/components/EmptyState";
import ErrorMessage from "@/components/ErrorMessage";
import { AddButton, PageHeader } from "@/components/Navigation";
import { AgeLabel } from "@/components/StatusLabel";
import { api, errorMessage } from "@/lib/api";
import type { ChildSummary } from "@/lib/types";

export default function ChildrenPage() {
  const [children, setChildren] = useState<ChildSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    api
      .listChildren()
      .then((list) => !ignore && setChildren(list))
      .catch((e) => !ignore && setError(errorMessage(e)));
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <>
      <PageHeader title="子ども" actions={<AddButton href="/children/new" label="子ども" />} />
      <ErrorMessage message={error} />
      {!children ? (
        !error && <Loading />
      ) : children.length === 0 ? (
        <EmptyState
          message="まだ子どもが登録されていません"
          action={{ href: "/children/new", label: "子どもを登録する" }}
        />
      ) : (
        <ul className="space-y-2">
          {children.map((child) => (
            <li key={child.id}>
              <Link
                href={`/children/detail?id=${child.id}`}
                className="flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 hover:bg-pale"
              >
                <Dot color={child.theme_color} size={16} />
                <span className="flex-1 font-bold break-all">{child.name}</span>
                <AgeLabel child={child} />
                <ChevronRight size={20} className="text-sub" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
