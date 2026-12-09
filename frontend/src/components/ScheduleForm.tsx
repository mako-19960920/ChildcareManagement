"use client";

// 予定フォーム（予定登録・予定編集で共用。基本設計書 4.4.5、詳細設計書 8.4）

import { Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ApiError, errorMessage } from "@/lib/api";
import { CATEGORIES, keysOf, THEME_COLORS, TIME_TYPES } from "@/lib/constants";
import { todayInJst } from "@/lib/format";
import type { Category, ChildSummary, FieldErrors, Schedule, ScheduleInput, TimeType } from "@/lib/types";
import { clean, validateSchedule } from "@/lib/validation";
import { Dot } from "./ChildDots";
import ErrorMessage from "./ErrorMessage";
import { errorProps, Field, focusFirstError, FormActions, inputClass, Segmented } from "./FormParts";

type ScheduleFormProps = {
  /** 編集のときの登録済みの内容 */
  initial?: Schedule;
  childrenList: ChildSummary[];
  /** 保存する。失敗したときは ApiError を投げる */
  onSave: (input: ScheduleInput) => Promise<void>;
  onCancel: () => void;
  /** 404 のときに表示するメッセージ */
  notFoundMessage?: string;
};

export default function ScheduleForm({ initial, childrenList, onSave, onCancel, notFoundMessage }: ScheduleFormProps) {
  const [childIds, setChildIds] = useState<number[]>(initial?.children.map((child) => child.id) ?? []);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState<Category | "">(initial?.category ?? "");
  const [scheduleDate, setScheduleDate] = useState(initial?.schedule_date ?? todayInJst());
  const [timeType, setTimeType] = useState<TimeType | "">(initial?.time_type ?? "timed");
  const [startTime, setStartTime] = useState(initial?.start_time ?? "");
  const [endTime, setEndTime] = useState(initial?.end_time ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [belongings, setBelongings] = useState(initial?.belongings ?? "");
  const [memo, setMemo] = useState(initial?.memo ?? "");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [topError, setTopError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggleChild(id: number) {
    setChildIds((ids) => (ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTopError(null);

    // 時間設定を切り替えても、入力済みの時間は画面上に残す。時間指定以外のときの時間は、サーバー側で空にして保存する
    const input: ScheduleInput = {
      child_ids: childrenList.map((child) => child.id).filter((id) => childIds.includes(id)),
      title: clean(title) ?? "",
      category: category || null,
      schedule_date: scheduleDate,
      time_type: timeType || null,
      start_time: startTime || null,
      end_time: endTime || null,
      location: clean(location),
      belongings: clean(belongings),
      memo: clean(memo),
    };

    const found = validateSchedule(input);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      focusFirstError();
      return;
    }

    setSaving(true);
    try {
      await onSave(input);
      // 成功したときは画面が切り替わるため、保存中のままにする（二重登録を防ぐ）
    } catch (error) {
      setSaving(false);
      if (error instanceof ApiError && error.isValidation && Object.keys(error.fieldErrors).length > 0) {
        setErrors(error.fieldErrors);
        focusFirstError();
      } else {
        setTopError(
          error instanceof ApiError && error.isNotFound && notFoundMessage ? notFoundMessage : errorMessage(error),
        );
        window.scrollTo({ top: 0 });
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={topError} />

      <Field name="child_ids" label="対象の子ども" required error={errors.child_ids} group>
        <div
          role="group"
          aria-labelledby="child_ids-label"
          aria-describedby={errors.child_ids ? "child_ids-error" : undefined}
          className="flex flex-wrap gap-2"
        >
          {childrenList.map((child) => {
            const selected = childIds.includes(child.id);
            return (
              <button
                key={child.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleChild(child.id)}
                className={`flex min-h-11 items-center gap-2 rounded-full border px-4 ${
                  selected ? "border-2 font-bold" : "border-field bg-white hover:bg-pale"
                }`}
                style={
                  selected
                    ? {
                        backgroundColor: THEME_COLORS[child.theme_color].hex,
                        borderColor: THEME_COLORS[child.theme_color].edge,
                      }
                    : undefined
                }
              >
                {selected ? <Check size={16} aria-hidden /> : <Dot color={child.theme_color} />}
                {child.name}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setChildIds(childrenList.map((child) => child.id))}
            className="min-h-11 rounded-full border border-field px-4 hover:bg-pale"
          >
            全員
          </button>
        </div>
      </Field>

      <Field name="title" label="予定タイトル" required error={errors.title}>
        <input
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={inputClass(errors.title)}
          {...errorProps("title", errors.title)}
        />
      </Field>

      <Field name="category" label="カテゴリ" required error={errors.category}>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value as Category | "")}
          className={inputClass(errors.category)}
          {...errorProps("category", errors.category)}
        >
          <option value="">選んでください</option>
          {keysOf(CATEGORIES).map((value) => (
            <option key={value} value={value}>
              {CATEGORIES[value].label}
            </option>
          ))}
        </select>
      </Field>

      <Field name="schedule_date" label="日付" required error={errors.schedule_date}>
        <input
          type="date"
          value={scheduleDate}
          onChange={(event) => setScheduleDate(event.target.value)}
          className={`${inputClass(errors.schedule_date)} max-w-56`}
          {...errorProps("schedule_date", errors.schedule_date)}
        />
      </Field>

      <Field name="time_type" label="時間設定" required error={errors.time_type} group>
        <Segmented
          name="time_type"
          options={keysOf(TIME_TYPES).map((value) => ({ value, label: TIME_TYPES[value] }))}
          value={timeType}
          onChange={setTimeType}
          error={errors.time_type}
        />
      </Field>

      {timeType === "timed" && (
        <div className="mb-5">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <label htmlFor="start_time" className="mb-1 block font-bold">
                開始時間
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                className={inputClass(errors.start_time)}
                {...errorProps("start_time", errors.start_time)}
              />
            </div>
            <span className="mt-10 shrink-0" aria-hidden>
              〜
            </span>
            <div className="min-w-0 flex-1">
              <label htmlFor="end_time" className="mb-1 block font-bold">
                終了時間
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                className={inputClass(errors.end_time)}
                {...errorProps("end_time", errors.end_time)}
              />
            </div>
          </div>
          <p className="mt-1 text-sm text-sub">※開始時間・終了時間のどちらかは必須</p>
          {errors.start_time && (
            <p id="start_time-error" className="mt-1 text-sm text-warn">
              {errors.start_time}
            </p>
          )}
          {errors.end_time && (
            <p id="end_time-error" className="mt-1 text-sm text-warn">
              {errors.end_time}
            </p>
          )}
        </div>
      )}

      <Field name="location" label="場所" error={errors.location}>
        <input
          type="text"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          className={inputClass(errors.location)}
          {...errorProps("location", errors.location)}
        />
      </Field>

      <Field name="belongings" label="持ち物" error={errors.belongings}>
        <textarea
          rows={2}
          value={belongings}
          onChange={(event) => setBelongings(event.target.value)}
          className={inputClass(errors.belongings)}
          {...errorProps("belongings", errors.belongings)}
        />
      </Field>

      <Field name="memo" label="メモ" error={errors.memo}>
        <textarea
          rows={4}
          value={memo}
          onChange={(event) => setMemo(event.target.value)}
          className={inputClass(errors.memo)}
          {...errorProps("memo", errors.memo)}
        />
      </Field>

      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}
