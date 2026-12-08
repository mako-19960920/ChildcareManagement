"""業務ルール（詳細設計書 7章）のテスト。"""

from datetime import date, datetime, time

from app import rules
from app.models import Child, Schedule, ScheduleChild


def _schedule(id=1, day=date(2026, 12, 8), time_type="timed", start=None, end=None, done=(False,)):
    schedule = Schedule(id=id, schedule_date=day, time_type=time_type, start_time=start, end_time=end)
    schedule.links = [ScheduleChild(child_id=i + 1, is_completed=d) for i, d in enumerate(done)]
    return schedule


# --- 年齢（7.2） ---


def test_age_label_counts_months_until_birthday_day():
    child = Child(birth_status="born", birth_date=date(2023, 10, 15))
    assert rules.age_label(child, date(2026, 12, 8)) == "3歳1か月"
    assert rules.age_label(child, date(2026, 12, 15)) == "3歳2か月"


def test_age_label_born_today_and_end_of_month():
    assert rules.age_label(Child(birth_status="born", birth_date=date(2026, 12, 8)), date(2026, 12, 8)) == "0歳0か月"
    jan31 = Child(birth_status="born", birth_date=date(2026, 1, 31))
    assert rules.age_label(jan31, date(2026, 2, 28)) == "0歳0か月"
    assert rules.age_label(jan31, date(2026, 3, 1)) == "0歳1か月"


def test_age_label_expected():
    assert rules.age_label(Child(birth_status="expected", due_date=date(2027, 2, 1)), date(2026, 12, 8)) == "出産予定"


# --- 期限切れ（7.3） ---


def test_overdue_timed_uses_end_time_then_start_time():
    with_end = _schedule(start=time(10, 0), end=time(11, 0))
    assert not rules.is_overdue(with_end, datetime(2026, 12, 8, 11, 0))  # ちょうどは期限内
    assert rules.is_overdue(with_end, datetime(2026, 12, 8, 11, 0, 1))
    start_only = _schedule(start=time(10, 0))
    assert rules.is_overdue(start_only, datetime(2026, 12, 8, 10, 0, 1))
    end_only = _schedule(end=time(9, 0))
    assert rules.is_overdue(end_only, datetime(2026, 12, 8, 9, 0, 1))


def test_overdue_all_day_and_undecided_from_next_day_midnight_exactly():
    for time_type in ("all_day", "undecided"):
        schedule = _schedule(time_type=time_type)
        assert not rules.is_overdue(schedule, datetime(2026, 12, 8, 23, 59, 59))
        assert rules.is_overdue(schedule, datetime(2026, 12, 9, 0, 0, 0))


def test_overdue_is_false_when_everyone_completed():
    assert not rules.is_overdue(_schedule(time_type="all_day", done=(True, True)), datetime(2026, 12, 20))
    assert rules.is_overdue(_schedule(time_type="all_day", done=(True, False)), datetime(2026, 12, 20))


# --- 完了表示（7.4） ---


def test_completion_status():
    assert rules.completion_status(_schedule(done=(True, True))) == "completed"
    assert rules.completion_status(_schedule(done=(True, False))) == "partial"
    assert rules.completion_status(_schedule(done=(False, False))) == "not_completed"
    assert rules.completion_counts(_schedule(done=(True, False))) == (1, 2)


# --- 並び順（7.5） ---


def test_sort_key_orders_by_type_then_time_then_id():
    schedules = [
        _schedule(id=1, time_type="undecided"),
        _schedule(id=2, time_type="all_day"),
        _schedule(id=3, end=time(8, 0)),  # 終了時間だけ → 時間指定の最後
        _schedule(id=4, start=time(15, 0)),
        _schedule(id=5, start=time(9, 0)),
        _schedule(id=6, start=time(9, 0)),  # 同じ時刻は登録順
        _schedule(id=7, day=date(2026, 12, 7), time_type="undecided"),  # 前の日が先
    ]
    assert [s.id for s in sorted(schedules, key=rules.sort_key)] == [7, 5, 6, 4, 3, 2, 1]


def test_add_one_year_handles_leap_day():
    assert rules.add_one_year(date(2028, 2, 29)) == date(2029, 2, 28)
    assert rules.add_one_year(date(2026, 12, 8)) == date(2027, 12, 8)
