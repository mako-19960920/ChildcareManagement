// 画面側の入力チェック（詳細設計書 6章。サーバー側の backend/app/schemas.py と同じ内容）。
// 文字の項目は、呼び出す前に前後の空白を取り除き、空なら null にしておく。

import { FIELD_LABELS, MAX_LENGTHS, MAX_SCHEDULE_DATE, MIN_DATE } from "./constants";
import type { ChildInput, FieldErrors, ScheduleInput } from "./types";

/** 文字の前後の空白を取り除き、空なら null にする */
export function clean(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

/** 今日の1年後（2/29 の1年後は 2/28） */
function addOneYear(value: string): string {
  const [year, month, day] = value.split("-");
  const next = `${Number(year) + 1}-${month}-${day}`;
  return month === "02" && day === "29" ? `${Number(year) + 1}-02-28` : next;
}

function checkLengths(input: Record<string, unknown>, fields: (keyof typeof MAX_LENGTHS)[], errors: FieldErrors) {
  for (const field of fields) {
    const value = input[field];
    const limit = MAX_LENGTHS[field];
    // 文字数は、絵文字なども1文字として数える（サーバー側の Python と同じ数え方）
    if (typeof value === "string" && [...value].length > limit && !(field in errors)) {
      errors[field] = `${FIELD_LABELS[field]}は${limit}文字以内で入力してください`;
    }
  }
}

export function validateChild(input: ChildInput, today: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.name) errors.name = "名前またはニックネームを入力してください";
  if (!input.birth_status) errors.birth_status = "出生状態を選んでください";

  if (input.birth_status === "born") {
    if (!input.birth_date) errors.birth_date = "生年月日を入力してください";
    else if (input.birth_date > today) errors.birth_date = "生年月日には今日以前の日付を入力してください";
    else if (input.birth_date < MIN_DATE) errors.birth_date = "生年月日は2000年1月1日以降の日付を入力してください";
  }
  if (input.birth_status === "expected") {
    if (!input.due_date) errors.due_date = "出産予定日を入力してください";
    else if (input.due_date < MIN_DATE || input.due_date > addOneYear(today)) {
      errors.due_date = "出産予定日は2000年1月1日から今日の1年後までの日付を入力してください";
    }
  }

  if (!input.theme_color) errors.theme_color = "テーマカラーを選んでください";
  checkLengths(
    input,
    ["name", "school_name", "allergy_types", "allergy_notes", "medical_history", "regular_medicine", "family_doctor", "memo"],
    errors,
  );
  return errors;
}

export function validateSchedule(input: ScheduleInput): FieldErrors {
  const errors: FieldErrors = {};
  if (input.child_ids.length === 0) errors.child_ids = "対象の子どもを1人以上選んでください";
  if (!input.title) errors.title = "予定タイトルを入力してください";
  if (!input.category) errors.category = "カテゴリを選んでください";

  if (!input.schedule_date) errors.schedule_date = "日付を入力してください";
  else if (input.schedule_date < MIN_DATE || input.schedule_date > MAX_SCHEDULE_DATE) {
    errors.schedule_date = "日付は2000年1月1日から2099年12月31日までの間で入力してください";
  }

  if (!input.time_type) errors.time_type = "時間設定を選んでください";
  if (input.time_type === "timed") {
    if (!input.start_time && !input.end_time) {
      errors.start_time = "時間指定の場合は、開始時間か終了時間のどちらかを入力してください";
    } else if (input.start_time && input.end_time && input.end_time < input.start_time) {
      errors.end_time = "終了時間は、開始時間と同じかそれより後の時刻にしてください";
    }
  }

  checkLengths(input, ["title", "location", "belongings", "memo"], errors);
  return errors;
}
