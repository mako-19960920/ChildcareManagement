"use client";

// 絞り込み（基本設計書 4.5・8.5）。スマホは画面下から出るパネル、PC は画面上部に表示する。
// 子どもとカテゴリを、それぞれ複数選べる。条件は画面ごとに持つ（別の画面へ移動すると解除される）。

import { Funnel } from "lucide-react";
import type { ReactNode } from "react";
import { CATEGORIES, keysOf } from "@/lib/constants";
import type { Category, ChildSummary, Filter } from "@/lib/types";
import { Dot } from "./ChildDots";

export const EMPTY_FILTER: Filter = { childIds: [], categories: [] };

export function isFiltered(filter: Filter) {
  return filter.childIds.length > 0 || filter.categories.length > 0;
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** 画面タイトルの右に置く「絞り込み」ボタン */
export function FilterButton({ open, filter, onClick }: { open: boolean; filter: Filter; onClick: () => void }) {
  const active = isFiltered(filter);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      className={`flex min-h-11 items-center gap-1 rounded-full border px-4 ${
        active ? "border-accent bg-pale font-bold text-accent" : "border-field hover:bg-pale"
      }`}
    >
      <Funnel size={18} aria-hidden />
      絞り込み
    </button>
  );
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex min-h-11 items-center gap-2 rounded-full border px-4 ${
        selected ? "border-accent bg-pale font-bold text-accent" : "border-field bg-white hover:bg-pale"
      }`}
    >
      {children}
    </button>
  );
}

type FilterPanelProps = {
  open: boolean;
  onClose: () => void;
  childrenList: ChildSummary[];
  filter: Filter;
  onChange: (filter: Filter) => void;
};

export default function FilterPanel({ open, onClose, childrenList, filter, onChange }: FilterPanelProps) {
  if (!open) return null;

  return (
    <>
      {/* スマホ：パネルの後ろを暗くし、押すと閉じる */}
      <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={onClose} aria-hidden />
      <section
        aria-label="絞り込み"
        className="fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:static md:z-auto md:mb-4 md:max-h-none md:rounded-2xl md:border md:border-line md:pb-4"
      >
        <h2 className="mb-2 font-bold">子ども</h2>
        {childrenList.length === 0 ? (
          <p className="text-sm text-sub">子どもが登録されていません</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {childrenList.map((child) => (
              <Chip
                key={child.id}
                selected={filter.childIds.includes(child.id)}
                onClick={() => onChange({ ...filter, childIds: toggle(filter.childIds, child.id) })}
              >
                <Dot color={child.theme_color} />
                {child.name}
              </Chip>
            ))}
          </div>
        )}

        <h2 className="mt-4 mb-2 font-bold">カテゴリ</h2>
        <div className="flex flex-wrap gap-2">
          {keysOf(CATEGORIES).map((category) => {
            const { label, icon: Icon } = CATEGORIES[category];
            return (
              <Chip
                key={category}
                selected={filter.categories.includes(category)}
                onClick={() => onChange({ ...filter, categories: toggle<Category>(filter.categories, category) })}
              >
                <Icon size={16} aria-hidden />
                {label}
              </Chip>
            );
          })}
        </div>

        <div className="mt-4 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => onChange(EMPTY_FILTER)}
            disabled={!isFiltered(filter)}
            className="min-h-11 rounded-full border border-field px-5 hover:bg-pale disabled:opacity-50"
          >
            解除
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-full bg-main px-5 font-bold text-main-ink hover:brightness-95"
          >
            閉じる
          </button>
        </div>
      </section>
    </>
  );
}

/** 絞り込み中の条件と「解除」 */
export function FilterSummary({
  filter,
  childrenList,
  onClear,
}: {
  filter: Filter;
  childrenList: ChildSummary[];
  onClear: () => void;
}) {
  if (!isFiltered(filter)) return null;
  const names = childrenList.filter((child) => filter.childIds.includes(child.id)).map((child) => child.name);
  const categories = keysOf(CATEGORIES)
    .filter((category) => filter.categories.includes(category))
    .map((category) => CATEGORIES[category].label);
  const text = [names.join("・"), categories.join("・")].filter(Boolean).join("／");

  return (
    <div className="mb-4 flex items-center gap-2 rounded-2xl bg-pale px-4 py-1">
      <p className="flex-1 text-sm">
        <span className="text-sub">絞り込み中：</span>
        {text}
      </p>
      <button type="button" onClick={onClear} className="min-h-11 shrink-0 px-2 font-bold text-accent">
        解除
      </button>
    </div>
  );
}
