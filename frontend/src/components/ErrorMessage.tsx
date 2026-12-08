// 通信エラー・サーバーの不具合の表示（画面上部に出す。基本設計書 9.1.3）

import { TriangleExclamationPoint } from "lucide-react";

export default function ErrorMessage({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="mb-4 flex items-start gap-2 rounded-2xl bg-warn-bg px-4 py-3 text-warn">
      <TriangleExclamationPoint size={20} className="mt-0.5 shrink-0" aria-hidden />
      <p>{message}</p>
    </div>
  );
}

/** 入力欄の下に出す入力エラー */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm text-warn">
      {message}
    </p>
  );
}
