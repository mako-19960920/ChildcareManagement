"""業務ルール（詳細設計書 7章）。今日・年齢・期限切れ・完了表示・並び順をここだけで計算する。"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta, timezone
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models import Child, Schedule

# 日本時間（UTC+9）。日本には夏時間がないため、時差は常に 9 時間（詳細設計書 7.1）。
JST = timezone(timedelta(hours=9))


def now() -> datetime:
    """現在の日本時間（タイムゾーン情報なし・秒まで）。すべての処理はこの関数を使う。"""
    return datetime.now(JST).replace(tzinfo=None, microsecond=0)


def today() -> date:
    return now().date()


def add_one_year(d: date) -> date:
    """1 年後の日付。2/29 の 1 年後は 2/28 とする。"""
    try:
        return d.replace(year=d.year + 1)
    except ValueError:
        return d.replace(year=d.year + 1, day=28)


# --- 年齢（7.2） ---------------------------------------------------------


def age_label(child: Child, on: date) -> str:
    """出生済みは「○歳○か月」、出産予定は「出産予定」。"""
    if child.birth_status != "born" or child.birth_date is None:
        return "出産予定"
    birth = child.birth_date
    months = (on.year - birth.year) * 12 + (on.month - birth.month)
    if on.day < birth.day:
        months -= 1
    months = max(months, 0)
    return f"{months // 12}歳{months % 12}か月"


# --- 期限切れ（7.3） -----------------------------------------------------


def deadline(schedule: Schedule) -> datetime:
    """期限切れの基準時刻。"""
    if schedule.time_type == "timed":
        base_time = schedule.end_time or schedule.start_time or time.min
        return datetime.combine(schedule.schedule_date, base_time)
    # 時間未定・終日は予定日の翌日 0:00
    return datetime.combine(schedule.schedule_date + timedelta(days=1), time.min)


def is_overdue(schedule: Schedule, current: datetime) -> bool:
    done, total = completion_counts(schedule)
    if done >= total:
        return False
    if schedule.time_type == "timed":
        return current > deadline(schedule)
    # 時間未定・終日は翌日 0:00 ちょうどから期限切れ
    return current >= deadline(schedule)


# --- 完了表示（7.4） -----------------------------------------------------


def completion_counts(schedule: Schedule) -> tuple[int, int]:
    total = len(schedule.links)
    done = sum(1 for link in schedule.links if link.is_completed)
    return done, total


def completion_status(schedule: Schedule) -> str:
    done, total = completion_counts(schedule)
    if total > 0 and done == total:
        return "completed"
    if done > 0:
        return "partial"
    return "not_completed"


# --- 並び順（7.5） -------------------------------------------------------


def sort_key(schedule: Schedule) -> tuple:
    """日付 → 種類（時間指定(開始あり) → 時間指定(終了のみ) → 終日 → 時間未定）→ 時刻 → 登録順。"""
    if schedule.time_type == "timed" and schedule.start_time is not None:
        group, clock = 0, schedule.start_time
    elif schedule.time_type == "timed":
        group, clock = 1, schedule.end_time or time.min
    elif schedule.time_type == "all_day":
        group, clock = 2, time.min
    else:
        group, clock = 3, time.min
    return (schedule.schedule_date, group, clock, schedule.id)


def overdue_sort_key(schedule: Schedule) -> tuple:
    """期限切れ欄の並び：基準時刻の古い順 → 登録順。"""
    return (deadline(schedule), schedule.id)
