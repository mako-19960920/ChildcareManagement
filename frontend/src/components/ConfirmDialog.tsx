"use client";

// 削除前の確認ダイアログ（「キャンセル」「削除する」）

import { useEffect, useRef, type ReactNode } from "react";

type ConfirmDialogProps = {
  open: boolean;
  children: ReactNode;
  /** 削除の処理中（ボタンを押せなくする） */
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function ConfirmDialog({ open, children, busy = false, onCancel, onConfirm }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // <dialog> の showModal() で開くと、背景の操作を止め、Esc キーで閉じられる
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-ink backdrop:bg-black/40"
    >
      <div className="space-y-2">{children}</div>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="min-h-11 rounded-full border border-field px-5 hover:bg-pale disabled:opacity-50"
        >
          キャンセル
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="min-h-11 rounded-full bg-warn px-5 font-bold text-white hover:brightness-95 disabled:opacity-50"
        >
          {busy ? "削除中…" : "削除する"}
        </button>
      </div>
    </dialog>
  );
}
