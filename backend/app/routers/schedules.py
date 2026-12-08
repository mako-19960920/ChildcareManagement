"""予定の API（S-01〜S-07）。"""

import re
from calendar import monthrange
from datetime import date

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app import rules
from app.constants import CATEGORIES
from app.database import get_db
from app.models import Child, Schedule, ScheduleChild
from app.schemas import (
    CompletionInput,
    InputError,
    NotFoundError,
    ScheduleInput,
    schedule_detail,
)

router = APIRouter(prefix="/api/schedules", tags=["予定"])

# 予定を取得するときは、紐づけと子どもも一緒に読み込む
_WITH_CHILDREN = selectinload(Schedule.links).selectinload(ScheduleChild.child)


def _get_schedule(db: Session, schedule_id: int) -> Schedule:
    schedule = db.scalar(select(Schedule).options(_WITH_CHILDREN).where(Schedule.id == schedule_id))
    if schedule is None:
        raise NotFoundError()
    return schedule


def _existing_child_ids(db: Session, child_ids: list[int] | None) -> set[int]:
    if not child_ids:
        return set()
    return set(db.scalars(select(Child.id).where(Child.id.in_(child_ids))))


def _apply_fields(schedule: Schedule, data: ScheduleInput) -> None:
    for field in (
        "title",
        "category",
        "schedule_date",
        "time_type",
        "start_time",
        "end_time",
        "location",
        "belongings",
        "memo",
    ):
        setattr(schedule, field, getattr(data, field))


def _reload(db: Session, schedule_id: int) -> Schedule:
    db.expire_all()
    return _get_schedule(db, schedule_id)


def _parse_month(value: str | None, today: date) -> tuple[date, date, str]:
    """「2026-12」→ その月の 1 日・末日・表記。省略時は今月。"""
    if value is None:
        year, month = today.year, today.month
    else:
        match = re.fullmatch(r"(\d{4})-(\d{2})", value)
        if not match or not (1 <= int(match.group(2)) <= 12) or not (2000 <= int(match.group(1)) <= 2099):
            raise InputError([{"field": "month", "message": "月の形式が正しくありません（例：2026-12）"}])
        year, month = int(match.group(1)), int(match.group(2))
    first = date(year, month, 1)
    last = date(year, month, monthrange(year, month)[1])
    return first, last, f"{year:04d}-{month:02d}"


@router.get("", summary="S-01 予定の一覧")
def list_schedules(
    range_: str = Query("upcoming", alias="range", description="month / upcoming / all"),
    month: str | None = Query(None, description="range=month のときの月（例：2026-12）"),
    child_ids: list[int] = Query([], description="子どもで絞り込む（複数可）"),
    categories: list[str] = Query([], description="カテゴリで絞り込む（複数可）"),
    db: Session = Depends(get_db),
):
    current = rules.now()
    today = current.date()

    if range_ not in ("month", "upcoming", "all"):
        raise InputError([{"field": "range", "message": "期間の値が正しくありません"}])
    if any(category not in CATEGORIES for category in categories):
        raise InputError([{"field": "categories", "message": "カテゴリの値が正しくありません"}])

    stmt = select(Schedule).options(_WITH_CHILDREN)
    month_label = None
    if range_ == "month":
        first, last, month_label = _parse_month(month, today)
        stmt = stmt.where(Schedule.schedule_date.between(first, last))
    elif range_ == "upcoming":
        stmt = stmt.where(Schedule.schedule_date >= today)
    # 同じ種類の中は「いずれか」、種類の間は「かつ」（詳細設計書 7.6）
    if categories:
        stmt = stmt.where(Schedule.category.in_(categories))
    if child_ids:
        stmt = stmt.where(Schedule.links.any(ScheduleChild.child_id.in_(child_ids)))

    schedules = sorted(db.scalars(stmt), key=rules.sort_key)
    return {
        "today": today.isoformat(),
        "month": month_label,
        "schedules": [schedule_detail(s, current) for s in schedules],
    }


@router.post("", status_code=201, summary="S-02 予定の登録")
def create_schedule(data: ScheduleInput, db: Session = Depends(get_db)):
    data.validate_and_normalize(_existing_child_ids(db, data.child_ids))
    schedule = Schedule()
    _apply_fields(schedule, data)
    schedule.links = [ScheduleChild(child_id=child_id, is_completed=False) for child_id in data.child_ids]
    db.add(schedule)
    db.commit()  # 予定と紐づけを 1 つのトランザクションで保存
    return schedule_detail(_reload(db, schedule.id), rules.now())


@router.get("/{schedule_id}", summary="S-03 予定1件の取得")
def get_schedule(schedule_id: int, db: Session = Depends(get_db)):
    return schedule_detail(_get_schedule(db, schedule_id), rules.now())


@router.put("/{schedule_id}", summary="S-04 予定の更新")
def update_schedule(schedule_id: int, data: ScheduleInput, db: Session = Depends(get_db)):
    schedule = _get_schedule(db, schedule_id)
    data.validate_and_normalize(_existing_child_ids(db, data.child_ids))
    _apply_fields(schedule, data)

    # 紐づけの更新：残った子どもは完了状態を引き継ぎ、外された子どもは削除、追加された子どもは未完了（7.10）
    new_ids = set(data.child_ids)
    kept = [link for link in schedule.links if link.child_id in new_ids]
    kept_ids = {link.child_id for link in kept}
    added = [ScheduleChild(child_id=cid, is_completed=False) for cid in data.child_ids if cid not in kept_ids]
    schedule.links = kept + added
    db.commit()  # 予定と紐づけを 1 つのトランザクションで保存
    return schedule_detail(_reload(db, schedule_id), rules.now())


@router.delete("/{schedule_id}", status_code=204, summary="S-05 予定の削除")
def delete_schedule(schedule_id: int, db: Session = Depends(get_db)):
    schedule = _get_schedule(db, schedule_id)
    db.delete(schedule)  # 紐づけも一緒に削除される
    db.commit()
    return Response(status_code=204)


@router.put("/{schedule_id}/children/{child_id}/completion", summary="S-06 子ども1人の完了状態の切り替え")
def set_completion(schedule_id: int, child_id: int, data: CompletionInput, db: Session = Depends(get_db)):
    schedule = _get_schedule(db, schedule_id)
    link = next((link for link in schedule.links if link.child_id == child_id), None)
    if link is None:
        raise NotFoundError()
    link.is_completed = data.validated_value()
    db.commit()
    return schedule_detail(_reload(db, schedule_id), rules.now())


@router.post("/{schedule_id}/complete-all", summary="S-07 全員完了")
def complete_all(schedule_id: int, db: Session = Depends(get_db)):
    schedule = _get_schedule(db, schedule_id)
    for link in schedule.links:
        link.is_completed = True
    db.commit()
    return schedule_detail(_reload(db, schedule_id), rules.now())
