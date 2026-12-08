"""テーブルの定義（詳細設計書 4章）。"""

from datetime import date, datetime, time

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, String, Time, false
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app import rules
from app.database import Base


def _now() -> datetime:
    return rules.now()


class Child(Base):
    """子ども"""

    __tablename__ = "children"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50))
    birth_status: Mapped[str] = mapped_column(String(20))
    birth_date: Mapped[date | None] = mapped_column(Date)
    due_date: Mapped[date | None] = mapped_column(Date)
    theme_color: Mapped[str] = mapped_column(String(20))
    gender: Mapped[str | None] = mapped_column(String(20))
    blood_type: Mapped[str | None] = mapped_column(String(20))
    school_name: Mapped[str | None] = mapped_column(String(100))
    allergy_status: Mapped[str | None] = mapped_column(String(20))
    allergy_types: Mapped[str | None] = mapped_column(String(200))
    allergy_notes: Mapped[str | None] = mapped_column(String(500))
    medical_history: Mapped[str | None] = mapped_column(String(500))
    regular_medicine: Mapped[str | None] = mapped_column(String(500))
    family_doctor: Mapped[str | None] = mapped_column(String(100))
    memo: Mapped[str | None] = mapped_column(String(1000))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=_now, onupdate=_now)

    # 子どもを削除すると紐づけも削除する（読み込んでいない紐づけは外部キーの ON DELETE CASCADE に任せる）
    links: Mapped[list["ScheduleChild"]] = relationship(
        back_populates="child", cascade="all", passive_deletes=True
    )


class Schedule(Base):
    """予定"""

    __tablename__ = "schedules"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(100))
    category: Mapped[str] = mapped_column(String(20))
    schedule_date: Mapped[date] = mapped_column(Date, index=True)
    time_type: Mapped[str] = mapped_column(String(20))
    start_time: Mapped[time | None] = mapped_column(Time)
    end_time: Mapped[time | None] = mapped_column(Time)
    location: Mapped[str | None] = mapped_column(String(100))
    belongings: Mapped[str | None] = mapped_column(String(500))
    memo: Mapped[str | None] = mapped_column(String(1000))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=_now, onupdate=_now)

    links: Mapped[list["ScheduleChild"]] = relationship(
        back_populates="schedule",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="ScheduleChild.child_id",
    )


class ScheduleChild(Base):
    """予定と子どもの紐づけ（子どもごとの完了状態）"""

    __tablename__ = "schedule_children"

    schedule_id: Mapped[int] = mapped_column(
        ForeignKey("schedules.id", ondelete="CASCADE"), primary_key=True
    )
    child_id: Mapped[int] = mapped_column(
        ForeignKey("children.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())

    schedule: Mapped[Schedule] = relationship(back_populates="links")
    child: Mapped[Child] = relationship(back_populates="links")
