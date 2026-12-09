"use client";

// ナビゲーション（スマホは画面下部、PC はヘッダー）と、各画面の見出し（基本設計書 4.3）

import { CalendarDays, ChevronLeft, House, List, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";

const ITEMS = [
  { href: "/", label: "ホーム", icon: House },
  { href: "/calendar", label: "カレンダー", icon: CalendarDays },
  { href: "/schedules", label: "予定一覧", icon: List },
  { href: "/children", label: "子ども", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navigation() {
  const pathname = usePathname();

  return (
    <>
      {/* PC：画面上部のヘッダー */}
      <header className="hidden border-b border-line bg-white md:block">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-2">
          <Link href="/" className="text-lg font-bold text-accent">
            子育て管理
          </Link>
          <nav aria-label="メインメニュー" className="flex gap-1">
            {ITEMS.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-2 rounded-full px-4 ${
                    active ? "bg-pale font-bold text-accent" : "text-ink hover:bg-pale"
                  }`}
                >
                  <Icon size={20} aria-hidden />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* スマホ：画面下部に固定 */}
      <nav
        aria-label="メインメニュー"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid grid-cols-4">
          {ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${
                    active ? "font-bold text-accent" : "text-sub"
                  }`}
                >
                  <Icon size={24} aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

/** 戻る。アプリ内の履歴がなければ fallback へ移動する */
export function useGoBack() {
  const router = useRouter();
  return (fallback: string) => {
    if (window.history.length > 1) router.back();
    else router.replace(fallback);
  };
}

type PageHeaderProps = {
  title: string;
  /** 指定すると「＜」（戻る）を表示する。値は戻る先がないときの移動先 */
  backFallback?: string;
  /** 右側のボタン（絞り込み・追加） */
  actions?: ReactNode;
};

/** 画面タイトル */
export function PageHeader({ title, backFallback, actions }: PageHeaderProps) {
  const goBack = useGoBack();
  return (
    <div className="mb-4 flex min-h-11 items-center gap-2">
      {backFallback && (
        <button
          type="button"
          onClick={() => goBack(backFallback)}
          aria-label="戻る"
          className="-ml-2 flex size-11 items-center justify-center rounded-full hover:bg-pale"
        >
          <ChevronLeft size={24} aria-hidden />
        </button>
      )}
      <h1 className="flex-1 text-xl font-bold">{title}</h1>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/** 画面タイトルの右に置く追加ボタン（＋予定・＋子ども） */
export function AddButton({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex min-h-11 items-center gap-1 rounded-full bg-main px-4 font-bold text-main-ink hover:brightness-95"
    >
      <Plus size={20} aria-hidden />
      {label}
    </Link>
  );
}
