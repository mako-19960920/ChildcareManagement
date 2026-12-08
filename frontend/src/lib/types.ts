// API の入出力の型（詳細設計書 5.2）。項目名は API と同じ英語。

export type BirthStatus = "born" | "expected";
export type Gender = "boy" | "girl";
export type BloodType = "A" | "B" | "O" | "AB" | "unknown";
export type AllergyStatus = "yes" | "no" | "unknown";
export type ThemeColor = "sakura" | "peach" | "lemon" | "leaf" | "mint" | "sky" | "lavender" | "milktea";
export type Category =
  | "vaccination"
  | "health_checkup"
  | "hospital"
  | "lesson"
  | "school_event"
  | "nursery_event"
  | "submission"
  | "family_event"
  | "pregnancy"
  | "other";
export type TimeType = "timed" | "undecided" | "all_day";
export type CompletionStatus = "completed" | "partial" | "not_completed";

/** 子どもの概要（一覧・ホーム） */
export type ChildSummary = {
  id: number;
  name: string;
  birth_status: BirthStatus;
  theme_color: ThemeColor;
  age_label: string;
};

/** 子どもの入力（C-02・C-04） */
export type ChildInput = {
  name: string;
  birth_status: BirthStatus | null;
  theme_color: ThemeColor | null;
  birth_date: string | null;
  due_date: string | null;
  gender: Gender | null;
  blood_type: BloodType | null;
  school_name: string | null;
  allergy_status: AllergyStatus | null;
  allergy_types: string | null;
  allergy_notes: string | null;
  medical_history: string | null;
  regular_medicine: string | null;
  family_doctor: string | null;
  memo: string | null;
};

/** 子ども（全項目） */
export type Child = ChildSummary & Omit<ChildInput, "name" | "birth_status" | "theme_color">;

export type DeletionSummary = {
  delete_schedule_count: number;
  unlink_schedule_count: number;
};

/** 予定の対象の子ども */
export type ScheduleChild = {
  id: number;
  name: string;
  theme_color: ThemeColor;
  is_completed: boolean;
};

/** 予定 */
export type Schedule = {
  id: number;
  title: string;
  category: Category;
  schedule_date: string;
  time_type: TimeType;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  belongings: string | null;
  memo: string | null;
  children: ScheduleChild[];
  completion_status: CompletionStatus;
  completed_count: number;
  total_count: number;
  is_overdue: boolean;
};

/** 予定の入力（S-02・S-04） */
export type ScheduleInput = {
  child_ids: number[];
  title: string;
  category: Category | null;
  schedule_date: string;
  time_type: TimeType | null;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  belongings: string | null;
  memo: string | null;
};

/** S-01 の応答 */
export type ScheduleList = {
  today: string;
  month: string | null;
  schedules: Schedule[];
};

/** H-01 の応答 */
export type Home = {
  today: string;
  children: ChildSummary[];
  overdue: Schedule[];
  today_schedules: Schedule[];
  next_7_days: Schedule[];
};

/** 絞り込みの条件 */
export type Filter = {
  childIds: number[];
  categories: Category[];
};

/** 項目ごとの入力エラー（項目名 → メッセージ） */
export type FieldErrors = Record<string, string>;
