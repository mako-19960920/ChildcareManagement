"""ホームの API（H-01）。"""

from datetime import timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session, selectinload

from app import rules
from app.database import get_db
from app.models import Child, Schedule, ScheduleChild
from app.schemas import child_summary, schedule_detail

router = APIRouter(prefix="/api/home", tags=["ホーム"])


@router.get("", summary="H-01 ホーム用のまとめ")
def get_home(db: Session = Depends(get_db)):
    current = rules.now()
    today = current.date()
    last_day = today + timedelta(days=7)

    children = db.scalars(select(Child).order_by(Child.id))

    # 今日〜7日後の予定と、今日より前で未完了の子どもがいる予定（期限切れの候補）を取得する
    stmt = (
        select(Schedule)
        .options(selectinload(Schedule.links).selectinload(ScheduleChild.child))
        .where(
            or_(
                Schedule.schedule_date.between(today, last_day),
                and_(
                    Schedule.schedule_date < today,
                    Schedule.links.any(ScheduleChild.is_completed.is_(False)),
                ),
            )
        )
    )
    schedules = sorted(db.scalars(stmt), key=rules.sort_key)

    overdue = sorted(
        (s for s in schedules if s.schedule_date <= today and rules.is_overdue(s, current)),
        key=rules.overdue_sort_key,
    )
    return {
        "today": today.isoformat(),
        "children": [child_summary(child, today) for child in children],
        "overdue": [schedule_detail(s, current) for s in overdue],
        "today_schedules": [schedule_detail(s, current) for s in schedules if s.schedule_date == today],
        "next_7_days": [
            schedule_detail(s, current) for s in schedules if today < s.schedule_date <= last_day
        ],
    }
