"""予定の API（S-01〜S-07）のテスト。"""

import pytest

from tests.conftest import error_fields, make_child, make_schedule


@pytest.fixture
def kids(client):
    return [
        make_child(client)["id"],
        make_child(client, name="さくら", birth_date="2026-04-01", theme_color="sakura")["id"],
        make_child(client, name="赤ちゃん", birth_status="expected", due_date="2027-02-01",
                   theme_color="lavender")["id"],
    ]


def test_create_and_get_schedule(client, kids):
    created = make_schedule(client, [kids[1], kids[0], kids[0]], location="みどり小児科", start_time="14:00:30")
    assert created["start_time"] == "14:00"  # 分までにそろえる
    assert [c["id"] for c in created["children"]] == [kids[0], kids[1]]  # 重複はまとめ、子どもの登録順
    assert all(c["is_completed"] is False for c in created["children"])
    assert (created["completion_status"], created["completed_count"], created["total_count"]) == ("not_completed", 0, 2)
    assert created["is_overdue"] is False
    assert client.get(f"/api/schedules/{created['id']}").json() == created


def test_non_timed_schedule_clears_times(client, kids):
    created = make_schedule(client, [kids[2]], category="pregnancy", time_type="undecided",
                            start_time="10:00", end_time="11:00")
    assert (created["start_time"], created["end_time"]) == (None, None)


def test_create_schedule_validation(client, kids):
    assert set(error_fields(client.post("/api/schedules", json={}))) == {
        "child_ids", "title", "category", "schedule_date", "time_type"}
    base = {"child_ids": [kids[0]], "title": "t", "category": "vaccination",
            "schedule_date": "2026-12-08", "time_type": "timed"}
    assert error_fields(client.post("/api/schedules", json=base)) == ["start_time"]
    assert error_fields(client.post("/api/schedules", json={
        **base, "start_time": "11:00", "end_time": "10:00"})) == ["end_time"]
    # 開始 = 終了 は登録できる
    assert client.post("/api/schedules", json={**base, "start_time": "10:00", "end_time": "10:00"}).status_code == 201
    response = client.post("/api/schedules", json={**base, "end_time": "17:00", "child_ids": [999]})
    assert error_fields(response) == ["child_ids"]
    assert response.json()["errors"][0]["message"] == "選択された子どもが見つかりません"
    assert error_fields(client.post("/api/schedules", json={
        **base, "end_time": "17:00", "category": "party", "schedule_date": "2100-01-01"})) == [
        "category", "schedule_date"]


def test_update_schedule_keeps_completion_of_remaining_children(client, kids):
    haruto, sakura, baby = kids
    schedule = make_schedule(client, [haruto, sakura])
    client.put(f"/api/schedules/{schedule['id']}/children/{sakura}/completion", json={"is_completed": True})

    response = client.put(f"/api/schedules/{schedule['id']}", json={
        "child_ids": [sakura, baby], "title": "健診", "category": "health_checkup",
        "schedule_date": "2026-12-10", "time_type": "all_day", "start_time": "10:00"})
    assert response.status_code == 200
    body = response.json()
    assert {c["id"]: c["is_completed"] for c in body["children"]} == {sakura: True, baby: False}
    assert (body["title"], body["time_type"], body["start_time"]) == ("健診", "all_day", None)
    assert body["completion_status"] == "partial"


def test_completion_endpoints(client, kids):
    schedule = make_schedule(client, [kids[0], kids[1]])
    url = f"/api/schedules/{schedule['id']}"
    body = client.put(f"{url}/children/{kids[0]}/completion", json={"is_completed": True}).json()
    assert (body["completion_status"], body["completed_count"]) == ("partial", 1)
    body = client.put(f"{url}/children/{kids[0]}/completion", json={"is_completed": False}).json()
    assert body["completion_status"] == "not_completed"
    body = client.post(f"{url}/complete-all").json()
    assert (body["completion_status"], body["completed_count"]) == ("completed", 2)

    assert client.put(f"{url}/children/{kids[2]}/completion", json={"is_completed": True}).status_code == 404
    response = client.put(f"{url}/children/{kids[0]}/completion", json={"is_completed": "yes"})
    assert error_fields(response) == ["is_completed"]
    assert client.post("/api/schedules/999/complete-all").status_code == 404


def test_delete_schedule(client, kids):
    schedule = make_schedule(client, [kids[0]])
    assert client.delete(f"/api/schedules/{schedule['id']}").status_code == 204
    assert client.get(f"/api/schedules/{schedule['id']}").status_code == 404
    assert client.delete(f"/api/schedules/{schedule['id']}").status_code == 404


def test_list_ranges_and_sort_order(client, kids):
    k = [kids[0]]
    make_schedule(client, k, title="過去", schedule_date="2026-11-30")
    make_schedule(client, k, title="未定", schedule_date="2026-12-08", time_type="undecided")
    make_schedule(client, k, title="終日", schedule_date="2026-12-08", time_type="all_day")
    make_schedule(client, k, title="〜9時", schedule_date="2026-12-08", start_time=None, end_time="09:00")
    make_schedule(client, k, title="15時", schedule_date="2026-12-08", start_time="15:00", end_time=None)
    make_schedule(client, k, title="9時", schedule_date="2026-12-08", start_time="09:00", end_time=None)
    make_schedule(client, k, title="来月", schedule_date="2027-01-05")

    upcoming = client.get("/api/schedules").json()
    assert upcoming["today"] == "2026-12-08" and upcoming["month"] is None
    assert [s["title"] for s in upcoming["schedules"]] == ["9時", "15時", "〜9時", "終日", "未定", "来月"]

    month = client.get("/api/schedules?range=month&month=2026-11").json()
    assert (month["month"], [s["title"] for s in month["schedules"]]) == ("2026-11", ["過去"])
    assert client.get("/api/schedules?range=month").json()["month"] == "2026-12"
    assert len(client.get("/api/schedules?range=all").json()["schedules"]) == 7


def test_list_filters(client, kids):
    haruto, sakura, baby = kids
    make_schedule(client, [haruto], title="A", category="lesson")
    make_schedule(client, [haruto, sakura], title="B", category="vaccination")
    make_schedule(client, [sakura], title="C", category="lesson")
    make_schedule(client, [baby], title="D", category="pregnancy")

    def titles(query):
        return sorted(s["title"] for s in client.get(f"/api/schedules?range=all&{query}").json()["schedules"])

    assert titles(f"child_ids={sakura}") == ["B", "C"]  # 共通の予定も含む
    assert titles(f"child_ids={haruto}&child_ids={baby}") == ["A", "B", "D"]  # 同じ種類の中は「いずれか」
    assert titles("categories=lesson&categories=pregnancy") == ["A", "C", "D"]
    assert titles(f"child_ids={sakura}&categories=lesson") == ["C"]  # 種類の間は「かつ」
    assert titles("child_ids=999") == []


def test_list_invalid_queries(client):
    assert error_fields(client.get("/api/schedules?range=week")) == ["range"]
    assert error_fields(client.get("/api/schedules?range=month&month=2026-13")) == ["month"]
    assert error_fields(client.get("/api/schedules?categories=party")) == ["categories"]
    assert error_fields(client.get("/api/schedules?child_ids=abc")) == ["child_ids"]
