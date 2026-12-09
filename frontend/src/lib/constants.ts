// 区分値の表示名・テーマカラーの色コード・カテゴリのアイコン
// （基本設計書 5章・6.6。並び順は選択肢の表示順）

import {
  Blocks,
  Ellipsis,
  FileText,
  EighthNote,
  Hospital,
  Milk,
  School,
  Stethoscope,
  Syringe,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { AllergyStatus, BirthStatus, BloodType, Category, Gender, ThemeColor, TimeType } from "./types";

export const BIRTH_STATUSES: Record<BirthStatus, string> = { born: "出生済み", expected: "出産予定" };
export const GENDERS: Record<Gender, string> = { boy: "男の子", girl: "女の子" };
export const BLOOD_TYPES: Record<BloodType, string> = { A: "A", B: "B", O: "O", AB: "AB", unknown: "不明" };
export const ALLERGY_STATUSES: Record<AllergyStatus, string> = { yes: "あり", no: "なし", unknown: "不明" };
export const TIME_TYPES: Record<TimeType, string> = { timed: "時間指定", undecided: "時間未定", all_day: "終日" };

// hex：パステルカラー（塗り）。edge：同じ色味の濃い色（縁取り。白い背景でも色を見分けやすくする）
export const THEME_COLORS: Record<ThemeColor, { name: string; hex: string; edge: string }> = {
  sakura: { name: "さくら", hex: "#F8BBD0", edge: "#D9638F" },
  peach: { name: "ピーチ", hex: "#FFCCBC", edge: "#E57A52" },
  lemon: { name: "レモン", hex: "#FFF59D", edge: "#C9AE10" },
  leaf: { name: "リーフ", hex: "#C5E1A5", edge: "#6FA33A" },
  mint: { name: "ミント", hex: "#B2DFDB", edge: "#3E9E94" },
  sky: { name: "スカイ", hex: "#B3E5FC", edge: "#2B96CC" },
  lavender: { name: "ラベンダー", hex: "#D1C4E9", edge: "#8466C2" },
  milktea: { name: "ミルクティー", hex: "#D7CCC8", edge: "#957A70" },
};

export const CATEGORIES: Record<Category, { label: string; icon: LucideIcon }> = {
  vaccination: { label: "予防接種", icon: Syringe },
  health_checkup: { label: "自治体の健診", icon: Stethoscope },
  hospital: { label: "病院・通院", icon: Hospital },
  lesson: { label: "習い事", icon: EighthNote },
  school_event: { label: "学校行事", icon: School },
  nursery_event: { label: "保育園・幼稚園行事", icon: Blocks },
  submission: { label: "提出物", icon: FileText },
  family_event: { label: "家族行事", icon: Users },
  pregnancy: { label: "妊娠・出産", icon: Milk },
  other: { label: "その他", icon: Ellipsis },
};

/** Object.keys の型を保ったまま、選択肢の順に並べる */
export function keysOf<K extends string>(record: Record<K, unknown>): K[] {
  return Object.keys(record) as K[];
}

// 入力チェック（詳細設計書 6章）で使う値
export const MAX_LENGTHS = {
  name: 50,
  school_name: 100,
  allergy_types: 200,
  allergy_notes: 500,
  medical_history: 500,
  regular_medicine: 500,
  family_doctor: 100,
  title: 100,
  location: 100,
  belongings: 500,
  memo: 1000,
} as const;

export const FIELD_LABELS: Record<string, string> = {
  name: "名前またはニックネーム",
  school_name: "学校・保育園・幼稚園名",
  allergy_types: "アレルギーの種類",
  allergy_notes: "アレルギー症状・注意事項",
  medical_history: "持病・既往歴",
  regular_medicine: "常用薬",
  family_doctor: "かかりつけ医",
  memo: "メモ",
  title: "予定タイトル",
  location: "場所",
  belongings: "持ち物",
};

export const MIN_DATE = "2000-01-01";
export const MAX_SCHEDULE_DATE = "2099-12-31";
