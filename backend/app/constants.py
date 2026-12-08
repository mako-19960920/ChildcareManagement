"""区分値・文字数の上限・日付の範囲（詳細設計書 4章・6章、基本設計書 6.6）。"""

from datetime import date

# 区分値（保存する値: 画面の表示）。並び順は選択肢の表示順。
BIRTH_STATUSES = {"born": "出生済み", "expected": "出産予定"}
GENDERS = {"boy": "男の子", "girl": "女の子"}
BLOOD_TYPES = {"A": "A", "B": "B", "O": "O", "AB": "AB", "unknown": "不明"}
ALLERGY_STATUSES = {"yes": "あり", "no": "なし", "unknown": "不明"}
THEME_COLORS = {
    "sakura": "#F8BBD0",
    "peach": "#FFCCBC",
    "lemon": "#FFF59D",
    "leaf": "#C5E1A5",
    "mint": "#B2DFDB",
    "sky": "#B3E5FC",
    "lavender": "#D1C4E9",
    "milktea": "#D7CCC8",
}
CATEGORIES = {
    "vaccination": "予防接種",
    "health_checkup": "自治体の健診",
    "hospital": "病院・通院",
    "lesson": "習い事",
    "school_event": "学校行事",
    "nursery_event": "保育園・幼稚園行事",
    "submission": "提出物",
    "family_event": "家族行事",
    "pregnancy": "妊娠・出産",
    "other": "その他",
}
TIME_TYPES = {"timed": "時間指定", "undecided": "時間未定", "all_day": "終日"}

# 文字数の上限（詳細設計書 6章）
MAX_LENGTHS = {
    "name": 50,
    "school_name": 100,
    "allergy_types": 200,
    "allergy_notes": 500,
    "medical_history": 500,
    "regular_medicine": 500,
    "family_doctor": 100,
    "title": 100,
    "location": 100,
    "belongings": 500,
    "memo": 1000,
}

# 日付の範囲（詳細設計書 2章 No.5）
MIN_DATE = date(2000, 1, 1)
MAX_SCHEDULE_DATE = date(2099, 12, 31)

# 入力項目の日本語名（エラーメッセージで使う）
FIELD_LABELS = {
    "name": "名前またはニックネーム",
    "birth_status": "出生状態",
    "birth_date": "生年月日",
    "due_date": "出産予定日",
    "theme_color": "テーマカラー",
    "gender": "性別",
    "blood_type": "血液型",
    "school_name": "学校・保育園・幼稚園名",
    "allergy_status": "アレルギーの有無",
    "allergy_types": "アレルギーの種類",
    "allergy_notes": "アレルギー症状・注意事項",
    "medical_history": "持病・既往歴",
    "regular_medicine": "常用薬",
    "family_doctor": "かかりつけ医",
    "memo": "メモ",
    "child_ids": "対象の子ども",
    "title": "予定タイトル",
    "category": "カテゴリ",
    "categories": "カテゴリ",
    "schedule_date": "日付",
    "time_type": "時間設定",
    "start_time": "開始時間",
    "end_time": "終了時間",
    "location": "場所",
    "belongings": "持ち物",
    "is_completed": "完了状態",
    "range": "期間",
    "month": "月",
    "id": "ID",
    "child_id": "子どもID",
}
