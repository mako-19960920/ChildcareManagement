"use client";

// 子どもフォーム（子ども登録・子ども編集で共用。基本設計書 4.4.8）

import { Check, ChevronDown } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ApiError, errorMessage } from "@/lib/api";
import { ALLERGY_STATUSES, BIRTH_STATUSES, BLOOD_TYPES, GENDERS, keysOf, THEME_COLORS } from "@/lib/constants";
import { todayInJst } from "@/lib/format";
import type {
  AllergyStatus,
  BirthStatus,
  BloodType,
  Child,
  ChildInput,
  FieldErrors,
  Gender,
  ThemeColor,
} from "@/lib/types";
import { clean, validateChild } from "@/lib/validation";
import ErrorMessage from "./ErrorMessage";
import { errorProps, Field, focusFirstError, FormActions, inputClass, Segmented } from "./FormParts";

/** 「詳しい情報（任意）」の項目 */
const DETAIL_FIELDS = [
  "gender",
  "blood_type",
  "school_name",
  "allergy_status",
  "allergy_types",
  "allergy_notes",
  "medical_history",
  "regular_medicine",
  "family_doctor",
  "memo",
] as const;

type ChildFormProps = {
  initial?: Child;
  onSave: (input: ChildInput) => Promise<void>;
  onCancel: () => void;
  notFoundMessage?: string;
};

function options<K extends string>(record: Record<K, string>) {
  return keysOf(record).map((value) => ({ value, label: record[value] }));
}

export default function ChildForm({ initial, onSave, onCancel, notFoundMessage }: ChildFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [birthStatus, setBirthStatus] = useState<BirthStatus | "">(initial?.birth_status ?? "born");
  const [birthDate, setBirthDate] = useState(initial?.birth_date ?? "");
  const [dueDate, setDueDate] = useState(initial?.due_date ?? "");
  const [themeColor, setThemeColor] = useState<ThemeColor | "">(initial?.theme_color ?? "");
  const [gender, setGender] = useState<Gender | "">(initial?.gender ?? "");
  const [bloodType, setBloodType] = useState<BloodType | "">(initial?.blood_type ?? "");
  const [allergyStatus, setAllergyStatus] = useState<AllergyStatus | "">(initial?.allergy_status ?? "");
  const [texts, setTexts] = useState({
    school_name: initial?.school_name ?? "",
    allergy_types: initial?.allergy_types ?? "",
    allergy_notes: initial?.allergy_notes ?? "",
    medical_history: initial?.medical_history ?? "",
    regular_medicine: initial?.regular_medicine ?? "",
    family_doctor: initial?.family_doctor ?? "",
    memo: initial?.memo ?? "",
  });
  // 編集のときは、入力済みの任意項目があれば最初から開いておく
  const [detailsOpen, setDetailsOpen] = useState(
    initial ? DETAIL_FIELDS.some((field) => initial[field] !== null) : false,
  );

  const [errors, setErrors] = useState<FieldErrors>({});
  const [topError, setTopError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function showErrors(found: FieldErrors) {
    setErrors(found);
    if (DETAIL_FIELDS.some((field) => field in found)) setDetailsOpen(true);
    focusFirstError();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTopError(null);

    // 出生済みなら生年月日、出産予定なら出産予定日だけを送る（もう一方はサーバー側でも空にする）
    const input: ChildInput = {
      name: clean(name) ?? "",
      birth_status: birthStatus || null,
      theme_color: themeColor || null,
      birth_date: birthStatus === "born" ? birthDate || null : null,
      due_date: birthStatus === "expected" ? dueDate || null : null,
      gender: gender || null,
      blood_type: bloodType || null,
      allergy_status: allergyStatus || null,
      school_name: clean(texts.school_name),
      allergy_types: clean(texts.allergy_types),
      allergy_notes: clean(texts.allergy_notes),
      medical_history: clean(texts.medical_history),
      regular_medicine: clean(texts.regular_medicine),
      family_doctor: clean(texts.family_doctor),
      memo: clean(texts.memo),
    };

    const found = validateChild(input, todayInJst());
    if (Object.keys(found).length > 0) {
      showErrors(found);
      return;
    }
    setErrors({});

    setSaving(true);
    try {
      await onSave(input);
      // 成功したときは画面が切り替わるため、保存中のままにする（二重登録を防ぐ）
    } catch (error) {
      setSaving(false);
      if (error instanceof ApiError && error.isValidation && Object.keys(error.fieldErrors).length > 0) {
        showErrors(error.fieldErrors);
      } else {
        setTopError(
          error instanceof ApiError && error.isNotFound && notFoundMessage ? notFoundMessage : errorMessage(error),
        );
        window.scrollTo({ top: 0 });
      }
    }
  }

  /** 任意の文字の項目（1行の入力欄、または複数行の入力欄） */
  function textField(field: keyof typeof texts, label: string, multiline = false) {
    const props = {
      value: texts[field],
      onChange: (event: { target: { value: string } }) => setTexts((prev) => ({ ...prev, [field]: event.target.value })),
      className: inputClass(errors[field]),
      ...errorProps(field, errors[field]),
    };
    return (
      <Field name={field} label={label} error={errors[field]}>
        {multiline ? <textarea rows={3} {...props} /> : <input type="text" {...props} />}
      </Field>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={topError} />

      <Field
        name="name"
        label="名前またはニックネーム"
        required
        error={errors.name}
        hint="出産予定のときは「赤ちゃん」などのニックネームで登録できます"
      >
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={inputClass(errors.name)}
          {...errorProps("name", errors.name)}
        />
      </Field>

      <Field name="birth_status" label="出生状態" required error={errors.birth_status} group>
        <Segmented
          name="birth_status"
          options={options(BIRTH_STATUSES)}
          value={birthStatus}
          onChange={setBirthStatus}
          error={errors.birth_status}
        />
      </Field>

      {birthStatus === "born" && (
        <Field name="birth_date" label="生年月日" required error={errors.birth_date}>
          <input
            type="date"
            value={birthDate}
            onChange={(event) => setBirthDate(event.target.value)}
            className={`${inputClass(errors.birth_date)} max-w-56`}
            {...errorProps("birth_date", errors.birth_date)}
          />
        </Field>
      )}
      {birthStatus === "expected" && (
        <Field name="due_date" label="出産予定日" required error={errors.due_date}>
          <input
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            className={`${inputClass(errors.due_date)} max-w-56`}
            {...errorProps("due_date", errors.due_date)}
          />
        </Field>
      )}

      <Field name="theme_color" label="テーマカラー" required error={errors.theme_color} group>
        <div
          role="group"
          aria-labelledby="theme_color-label"
          aria-describedby={errors.theme_color ? "theme_color-error" : undefined}
          className="flex flex-wrap gap-3"
        >
          {keysOf(THEME_COLORS).map((color) => {
            const selected = color === themeColor;
            return (
              <button
                key={color}
                type="button"
                aria-pressed={selected}
                aria-label={THEME_COLORS[color].name}
                title={THEME_COLORS[color].name}
                onClick={() => setThemeColor(color)}
                className={`flex size-11 items-center justify-center rounded-full border-2 ${
                  selected ? "ring-2 ring-accent ring-offset-2" : ""
                }`}
                style={{ backgroundColor: THEME_COLORS[color].hex, borderColor: THEME_COLORS[color].edge }}
              >
                {selected && <Check size={20} className="text-ink" aria-hidden />}
              </button>
            );
          })}
        </div>
      </Field>

      <div className="mb-5 rounded-2xl border border-line">
        <button
          type="button"
          onClick={() => setDetailsOpen((open) => !open)}
          aria-expanded={detailsOpen}
          aria-controls="child-details"
          className="flex min-h-11 w-full items-center gap-2 rounded-2xl px-4 py-2 text-left font-bold hover:bg-pale"
        >
          <ChevronDown size={20} className={detailsOpen ? "" : "-rotate-90"} aria-hidden />
          詳しい情報（任意）
        </button>

        {detailsOpen && (
          <div id="child-details" className="px-4 pt-2 pb-1">
            <Field name="gender" label="性別" group hint="選んだボタンをもう一度押すと、未設定に戻せます">
              <Segmented name="gender" options={options(GENDERS)} value={gender} onChange={setGender} allowUnset />
            </Field>

            <Field name="blood_type" label="血液型" error={errors.blood_type}>
              <select
                value={bloodType}
                onChange={(event) => setBloodType(event.target.value as BloodType | "")}
                className={`${inputClass(errors.blood_type)} max-w-56`}
                {...errorProps("blood_type", errors.blood_type)}
              >
                <option value="">選んでください</option>
                {keysOf(BLOOD_TYPES).map((value) => (
                  <option key={value} value={value}>
                    {BLOOD_TYPES[value]}
                  </option>
                ))}
              </select>
            </Field>

            {textField("school_name", "学校・保育園・幼稚園名")}

            <Field name="allergy_status" label="アレルギーの有無" group>
              <Segmented
                name="allergy_status"
                options={options(ALLERGY_STATUSES)}
                value={allergyStatus}
                onChange={setAllergyStatus}
                allowUnset
              />
            </Field>

            {textField("allergy_types", "アレルギーの種類")}
            {textField("allergy_notes", "アレルギー症状・注意事項", true)}
            {textField("medical_history", "持病・既往歴", true)}
            {textField("regular_medicine", "常用薬", true)}
            {textField("family_doctor", "かかりつけ医")}
            {textField("memo", "メモ", true)}
          </div>
        )}
      </div>

      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}
