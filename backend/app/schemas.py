"""API の入出力の形と入力チェック（詳細設計書 5章・6章）。"""

from __future__ import annotations

from datetime import date, datetime, time
from typing import Any

from pydantic import BaseModel, field_validator

from app import rules
from app.constants import (
    ALLERGY_STATUSES,
    BIRTH_STATUSES,
    BLOOD_TYPES,
    CATEGORIES,
    FIELD_LABELS,
    GENDERS,
    MAX_LENGTHS,
    MAX_SCHEDULE_DATE,
    MIN_DATE,
    THEME_COLORS,
    TIME_TYPES,
)
from app.models import Child, Schedule

# --- エラー ----------------------------------------------------------------


class InputError(Exception):
    """入力エラー（422）。errors は [{"field": ..., "message": ...}]。"""

    def __init__(self, errors: list[dict[str, str]]):
        super().__init__("input error")
        self.errors = errors


class NotFoundError(Exception):
    """対象が見つからない（404）。"""


def _error(field: str, message: str) -> dict[str, str]:
    return {"field": field, "message": message}


def _check_length(errors: list, field: str, value: str | None) -> None:
    limit = MAX_LENGTHS[field]
    if value is not None and len(value) > limit:
        errors.append(_error(field, f"{FIELD_LABELS[field]}は{limit}文字以内で入力してください"))


def _check_choice(errors: list, field: str, value: str | None, choices: dict) -> None:
    if value is not None and value not in choices:
        errors.append(_error(field, f"{FIELD_LABELS[field]}の値が正しくありません"))


class _Input(BaseModel):
    """文字は前後の空白を取り除き、空になったら None にする（詳細設計書 6章）。"""

    @field_validator("*", mode="before")
    @classmethod
    def _strip(cls, value: Any) -> Any:
        if isinstance(value, str):
            value = value.strip()
            return value or None
        return value


# --- 子ども ------------------------------------------------------------------


class ChildInput(_Input):
    name: str | None = None
    birth_status: str | None = None
    birth_date: date | None = None
    due_date: date | None = None
    theme_color: str | None = None
    gender: str | None = None
    blood_type: str | None = None
    school_name: str | None = None
    allergy_status: str | None = None
    allergy_types: str | None = None
    allergy_notes: str | None = None
    medical_history: str | None = None
    regular_medicine: str | None = None
    family_doctor: str | None = None
    memo: str | None = None

    def validate_and_normalize(self, today: date) -> None:
        """入力チェックを行い、誤りがあれば InputError を出す。使わない日付は空にする。"""
        errors: list[dict[str, str]] = []

        if self.name is None:
            errors.append(_error("name", "名前またはニックネームを入力してください"))
        _check_length(errors, "name", self.name)

        if self.birth_status is None:
            errors.append(_error("birth_status", "出生状態を選んでください"))
        _check_choice(errors, "birth_status", self.birth_status, BIRTH_STATUSES)

        if self.birth_status == "born":
            self.due_date = None
            if self.birth_date is None:
                errors.append(_error("birth_date", "生年月日を入力してください"))
            elif self.birth_date > today:
                errors.append(_error("birth_date", "生年月日には今日以前の日付を入力してください"))
            elif self.birth_date < MIN_DATE:
                errors.append(_error("birth_date", "生年月日は2000年1月1日以降の日付を入力してください"))
        elif self.birth_status == "expected":
            self.birth_date = None
            if self.due_date is None:
                errors.append(_error("due_date", "出産予定日を入力してください"))
            elif not (MIN_DATE <= self.due_date <= rules.add_one_year(today)):
                errors.append(
                    _error("due_date", "出産予定日は2000年1月1日から今日の1年後までの日付を入力してください")
                )

        if self.theme_color is None:
            errors.append(_error("theme_color", "テーマカラーを選んでください"))
        _check_choice(errors, "theme_color", self.theme_color, THEME_COLORS)

        _check_choice(errors, "gender", self.gender, GENDERS)
        _check_choice(errors, "blood_type", self.blood_type, BLOOD_TYPES)
        _check_choice(errors, "allergy_status", self.allergy_status, ALLERGY_STATUSES)
        for field in (
            "school_name",
            "allergy_types",
            "allergy_notes",
            "medical_history",
            "regular_medicine",
            "family_doctor",
            "memo",
        ):
            _check_length(errors, field, getattr(self, field))

        if errors:
            raise InputError(errors)


# --- 予定 --------------------------------------------------------------------


class ScheduleInput(_Input):
    child_ids: list[int] | None = None
    title: str | None = None
    category: str | None = None
    schedule_date: date | None = None
    time_type: str | None = None
    start_time: time | None = None
    end_time: time | None = None
    location: str | None = None
    belongings: str | None = None
    memo: str | None = None

    def validate_and_normalize(self, existing_child_ids: set[int]) -> None:
        """入力チェックを行い、誤りがあれば InputError を出す。"""
        errors: list[dict[str, str]] = []

        # 対象の子ども：重複は 1 つにまとめる（並びは指定順）
        self.child_ids = list(dict.fromkeys(self.child_ids or []))
        if not self.child_ids:
            errors.append(_error("child_ids", "対象の子どもを1人以上選んでください"))
        elif any(child_id not in existing_child_ids for child_id in self.child_ids):
            errors.append(_error("child_ids", "選択された子どもが見つかりません"))

        if self.title is None:
            errors.append(_error("title", "予定タイトルを入力してください"))
        _check_length(errors, "title", self.title)

        if self.category is None:
            errors.append(_error("category", "カテゴリを選んでください"))
        _check_choice(errors, "category", self.category, CATEGORIES)

        if self.schedule_date is None:
            errors.append(_error("schedule_date", "日付を入力してください"))
        elif not (MIN_DATE <= self.schedule_date <= MAX_SCHEDULE_DATE):
            errors.append(
                _error("schedule_date", "日付は2000年1月1日から2099年12月31日までの間で入力してください")
            )

        if self.time_type is None:
            errors.append(_error("time_type", "時間設定を選んでください"))
        _check_choice(errors, "time_type", self.time_type, TIME_TYPES)

        if self.time_type == "timed":
            # 時刻は分までにそろえる（詳細設計書 4.1）
            if self.start_time is not None:
                self.start_time = self.start_time.replace(second=0, microsecond=0, tzinfo=None)
            if self.end_time is not None:
                self.end_time = self.end_time.replace(second=0, microsecond=0, tzinfo=None)
            if self.start_time is None and self.end_time is None:
                errors.append(
                    _error("start_time", "時間指定の場合は、開始時間か終了時間のどちらかを入力してください")
                )
            elif self.start_time and self.end_time and self.start_time > self.end_time:
                errors.append(_error("end_time", "終了時間は、開始時間と同じかそれより後の時刻にしてください"))
        else:
            # 時間指定以外は開始・終了時間を使わない（詳細設計書 7.10）
            self.start_time = None
            self.end_time = None

        _check_length(errors, "location", self.location)
        _check_length(errors, "belongings", self.belongings)
        _check_length(errors, "memo", self.memo)

        if errors:
            raise InputError(errors)


class CompletionInput(BaseModel):
    is_completed: Any = None

    def validated_value(self) -> bool:
        if not isinstance(self.is_completed, bool):
            raise InputError([_error("is_completed", "完了状態の値が正しくありません")])
        return self.is_completed


# --- 出力（詳細設計書 5.2） ----------------------------------------------------


def _hhmm(value: time | None) -> str | None:
    return value.strftime("%H:%M") if value else None


def child_summary(child: Child, today: date) -> dict[str, Any]:
    return {
        "id": child.id,
        "name": child.name,
        "birth_status": child.birth_status,
        "theme_color": child.theme_color,
        "age_label": rules.age_label(child, today),
    }


def child_detail(child: Child, today: date) -> dict[str, Any]:
    return {
        **child_summary(child, today),
        "birth_date": child.birth_date.isoformat() if child.birth_date else None,
        "due_date": child.due_date.isoformat() if child.due_date else None,
        "gender": child.gender,
        "blood_type": child.blood_type,
        "school_name": child.school_name,
        "allergy_status": child.allergy_status,
        "allergy_types": child.allergy_types,
        "allergy_notes": child.allergy_notes,
        "medical_history": child.medical_history,
        "regular_medicine": child.regular_medicine,
        "family_doctor": child.family_doctor,
        "memo": child.memo,
    }


def schedule_detail(schedule: Schedule, current: datetime) -> dict[str, Any]:
    done, total = rules.completion_counts(schedule)
    return {
        "id": schedule.id,
        "title": schedule.title,
        "category": schedule.category,
        "schedule_date": schedule.schedule_date.isoformat(),
        "time_type": schedule.time_type,
        "start_time": _hhmm(schedule.start_time),
        "end_time": _hhmm(schedule.end_time),
        "location": schedule.location,
        "belongings": schedule.belongings,
        "memo": schedule.memo,
        "children": [
            {
                "id": link.child.id,
                "name": link.child.name,
                "theme_color": link.child.theme_color,
                "is_completed": link.is_completed,
            }
            for link in schedule.links
        ],
        "completion_status": rules.completion_status(schedule),
        "completed_count": done,
        "total_count": total,
        "is_overdue": rules.is_overdue(schedule, current),
    }
