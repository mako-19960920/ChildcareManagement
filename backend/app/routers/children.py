"""子どもの API（C-01〜C-06）。"""

from fastapi import APIRouter, Depends, Response
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app import rules
from app.database import get_db
from app.models import Child, Schedule, ScheduleChild
from app.schemas import ChildInput, NotFoundError, child_detail, child_summary

router = APIRouter(prefix="/api/children", tags=["子ども"])


def _get_child(db: Session, child_id: int) -> Child:
    child = db.get(Child, child_id)
    if child is None:
        raise NotFoundError()
    return child


def _only_this_child_schedule_ids(db: Session, child_id: int) -> list[int]:
    """その子どもだけが紐づいている予定の ID（詳細設計書 7.8）。"""
    single_link_schedules = (
        select(ScheduleChild.schedule_id)
        .group_by(ScheduleChild.schedule_id)
        .having(func.count() == 1)
    )
    stmt = select(ScheduleChild.schedule_id).where(
        ScheduleChild.child_id == child_id,
        ScheduleChild.schedule_id.in_(single_link_schedules),
    )
    return list(db.scalars(stmt))


def _apply(child: Child, data: ChildInput) -> None:
    for field, value in data.model_dump().items():
        setattr(child, field, value)


@router.get("", summary="C-01 子どもの一覧")
def list_children(db: Session = Depends(get_db)):
    today = rules.today()
    children = db.scalars(select(Child).order_by(Child.id))
    return {"children": [child_summary(child, today) for child in children]}


@router.post("", status_code=201, summary="C-02 子どもの登録")
def create_child(data: ChildInput, db: Session = Depends(get_db)):
    today = rules.today()
    data.validate_and_normalize(today)
    child = Child()
    _apply(child, data)
    db.add(child)
    db.commit()
    return child_detail(child, today)


@router.get("/{child_id}", summary="C-03 子ども1人の取得")
def get_child(child_id: int, db: Session = Depends(get_db)):
    return child_detail(_get_child(db, child_id), rules.today())


@router.put("/{child_id}", summary="C-04 子どもの更新")
def update_child(child_id: int, data: ChildInput, db: Session = Depends(get_db)):
    today = rules.today()
    child = _get_child(db, child_id)
    data.validate_and_normalize(today)
    _apply(child, data)
    db.commit()
    return child_detail(child, today)


@router.delete("/{child_id}", status_code=204, summary="C-05 子どもの削除")
def delete_child(child_id: int, db: Session = Depends(get_db)):
    child = _get_child(db, child_id)
    # 1 つのトランザクションで、その子だけの予定 → 子どもの順に削除する。
    # 紐づけは外部キー（ON DELETE CASCADE）で一緒に削除される。途中で失敗したら commit せず取り消される。
    schedule_ids = _only_this_child_schedule_ids(db, child_id)
    if schedule_ids:
        db.execute(delete(Schedule).where(Schedule.id.in_(schedule_ids)))
    db.delete(child)
    db.commit()
    return Response(status_code=204)


@router.get("/{child_id}/deletion-summary", summary="C-06 削除したときの予定の件数")
def deletion_summary(child_id: int, db: Session = Depends(get_db)):
    _get_child(db, child_id)
    delete_count = len(_only_this_child_schedule_ids(db, child_id))
    linked_count = db.scalar(
        select(func.count()).select_from(ScheduleChild).where(ScheduleChild.child_id == child_id)
    )
    return {"delete_schedule_count": delete_count, "unlink_schedule_count": linked_count - delete_count}
