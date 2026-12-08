// 0件のときや子どもが0人のときの案内（基本設計書 4.4・8.12）

import Link from "next/link";

type EmptyStateProps = {
  message: string;
  /** 2行目以降の説明 */
  detail?: string;
  action?: { href: string; label: string };
};

export default function EmptyState({ message, detail, action }: EmptyStateProps) {
  return (
    <div className="rounded-2xl bg-pale px-4 py-6 text-center">
      <p>{message}</p>
      {detail && <p className="mt-1 text-sm text-sub">{detail}</p>}
      {action && (
        <Link
          href={action.href}
          className="mt-4 inline-flex min-h-11 items-center rounded-full bg-main px-6 font-bold text-main-ink hover:brightness-95"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}

/** 子どもが0人のときの案内（ホームの子ども欄・予定登録） */
export function NoChildrenNotice() {
  return (
    <EmptyState
      message="先に子どもを登録してください。"
      detail="予定は、子どもを選んで登録します。"
      action={{ href: "/children/new", label: "子どもを登録する" }}
    />
  );
}

/** 読み込み中の表示 */
export function Loading() {
  return <p className="py-8 text-center text-sub">読み込み中…</p>;
}
