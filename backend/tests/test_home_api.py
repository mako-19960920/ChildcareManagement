"""ホームの API（H-01）のテスト。現在時刻は 2026-12-08 10:00（conftest の FIXED_NOW）。"""

from datetime import datetime

from tests.conftest import make_child, make_schedule


def _titles(items):
    return [s["title"] for s in items]


def test_home_sections(client):
    kid = make_child(client)["id"]
    k = [kid]
    make_schedule(client, k, title="昨日の終日", schedule_date="2026-12-07", time_type="all_day")
    done = make_schedule(client, k, title="昨日の完了済み", schedule_date="2026-12-07", time_type="all_day")
    client.post(f"/api/schedules/{done['id']}/complete-all")
    make_schedule(client, k, title="先月の未完了", schedule_date="2026-11-01", time_type="undecided")
    make_schedule(client, k, title="今日9時まで", schedule_date="2026-12-08", start_time=None, end_time="09:00")
    make_schedule(client, k, title="今日11時", schedule_date="2026-12-08", start_time="11:00", end_time=None)
    make_schedule(client, k, title="今日の終日", schedule_date="2026-12-08", time_type="all_day")
    make_schedule(client, k, title="明日", schedule_date="2026-12-09", time_type="undecided")
    make_schedule(client, k, title="7日後", schedule_date="2026-12-15", time_type="all_day")
    make_schedule(client, k, title="8日後", schedule_date="2026-12-16", time_type="all_day")

    body = client.get("/api/home").json()
    assert body["today"] == "2026-12-08"
    assert [c["name"] for c in body["children"]] == ["はると"]
    # 期限切れは基準時刻の古い順。当日の時間指定（9時まで）も含む
    assert _titles(body["overdue"]) == ["先月の未完了", "昨日の終日", "今日9時まで"]
    assert all(s["is_overdue"] for s in body["overdue"])
    # 今日の予定には、期限切れになった当日の予定も表示する（両方に表示）
    assert _titles(body["today_schedules"]) == ["今日11時", "今日9時まで", "今日の終日"]
    assert _titles(body["next_7_days"]) == ["明日", "7日後"]


def test_home_today_all_day_becomes_overdue_at_midnight(client, clock):
    kid = make_child(client)["id"]
    make_schedule(client, [kid], title="今日の終日", schedule_date="2026-12-08", time_type="all_day")

    clock["now"] = datetime(2026, 12, 8, 23, 59, 59)
    assert client.get("/api/home").json()["overdue"] == []
    clock["now"] = datetime(2026, 12, 9, 0, 0, 0)
    assert _titles(client.get("/api/home").json()["overdue"]) == ["今日の終日"]


def test_home_completed_schedules_are_listed_but_not_overdue(client):
    kid = make_child(client)["id"]
    schedule = make_schedule(client, [kid], title="今日9時", schedule_date="2026-12-08", start_time="09:00")
    client.post(f"/api/schedules/{schedule['id']}/complete-all")
    body = client.get("/api/home").json()
    assert body["overdue"] == []
    assert body["today_schedules"][0]["completion_status"] == "completed"
