"use client";

// 予定フォーム・子どもフォームで共通に使う入力欄の部品

import type { ReactNode } from "react";
import { FieldError } from "./ErrorMessage";

export function inputClass(error?: string) {
  return `block w-full min-h-11 rounded-xl border bg-white px-3 py-2 text-base ${
    error ? "border-warn" : "border-field focus:border-accent"
  }`;
}

/** 入力欄の属性（エラーのときに読み上げ・強調できるようにする） */
export function errorProps(name: string, error?: string) {
  return {
    id: name,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${name}-error` : undefined,
  };
}

type FieldProps = {
  /** 入力欄の id（ラベルと結び付ける） */
  name: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  /** ボタンの組など、<label> で結び付けられない入力のときは true */
  group?: boolean;
  children: ReactNode;
};

/** 見出し（必須の印 *）・入力欄・案内・入力エラーのまとまり */
export function Field({ name, label, required, error, hint, group, children }: FieldProps) {
  const heading = (
    <>
      {label}
      {required && (
        <span className="ml-1 text-accent" aria-label="必須">
          *
        </span>
      )}
    </>
  );
  return (
    <div className="mb-5">
      {group ? (
        <p id={`${name}-label`} className="mb-1 font-bold">
          {heading}
        </p>
      ) : (
        <label htmlFor={name} className="mb-1 block font-bold">
          {heading}
        </label>
      )}
      {children}
      {hint && <p className="mt-1 text-sm text-sub">{hint}</p>}
      <FieldError id={`${name}-error`} message={error} />
    </div>
  );
}

type SegmentedProps<T extends string> = {
  name: string;
  options: { value: T; label: string }[];
  value: T | "";
  onChange: (value: T | "") => void;
  /** 選んだボタンをもう一度押すと、選択を外せる */
  allowUnset?: boolean;
  error?: string;
};

/** 1つを選ぶボタンの組（時間設定・出生状態・性別・アレルギーの有無） */
export function Segmented<T extends string>({ name, options, value, onChange, allowUnset, error }: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-labelledby={`${name}-label`}
      aria-describedby={error ? `${name}-error` : undefined}
      className="flex flex-wrap gap-2"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(selected && allowUnset ? "" : option.value)}
            className={`min-h-11 rounded-full border px-5 ${
              selected ? "border-accent bg-pale font-bold text-accent" : "border-field bg-white hover:bg-pale"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** フォームの下の「キャンセル」「保存する」 */
export function FormActions({ saving, onCancel }: { saving: boolean; onCancel: () => void }) {
  return (
    <div className="mt-8 flex justify-between gap-3">
      <button type="button" onClick={onCancel} className="min-h-11 rounded-full border border-field px-6 hover:bg-pale">
        キャンセル
      </button>
      <button
        type="submit"
        disabled={saving}
        className="min-h-11 rounded-full bg-main px-8 font-bold text-main-ink hover:brightness-95 disabled:opacity-50"
      >
        {saving ? "保存中…" : "保存する"}
      </button>
    </div>
  );
}

/** 入力エラーがある最初の欄へ移動する */
export function focusFirstError() {
  requestAnimationFrame(() => {
    const target = document.querySelector<HTMLElement>('[aria-invalid="true"], [role="group"][aria-describedby]');
    target?.scrollIntoView({ block: "center" });
    target?.focus?.();
  });
}
