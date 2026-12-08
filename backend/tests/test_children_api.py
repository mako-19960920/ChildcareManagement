"""子どもの API（C-01〜C-06）のテスト。"""

from tests.conftest import error_fields, make_child, make_schedule


def test_create_get_and_list_children(client):
    haruto = make_child(client, gender="boy", allergy_status="yes", allergy_types="卵", memo="  ")
    assert haruto["age_label"] == "3歳1か月"
    assert haruto["memo"] is None  # 空白だけの入力は空として保存
    baby = make_child(client, name="赤ちゃん", birth_status="expected", birth_date="2020-01-01",
                      due_date="2027-02-01", theme_color="lavender")
    assert baby["age_label"] == "出産予定"
    assert baby["birth_date"] is None  # 出産予定のときは生年月日を保存しない

    got = client.get(f"/api/children/{haruto['id']}")
    assert got.status_code == 200
    assert got.json()["allergy_types"] == "卵"

    listed = client.get("/api/children").json()["children"]
    assert [c["name"] for c in listed] == ["はると", "赤ちゃん"]  # 登録した順
    assert set(listed[0]) == {"id", "name", "birth_status", "theme_color", "age_label"}


def test_create_child_required_fields(client):
    response = client.post("/api/children", json={})
    assert set(error_fields(response)) == {"name", "birth_status", "theme_color"}
    messages = {e["field"]: e["message"] for e in response.json()["errors"]}
    assert messages["name"] == "名前またはニックネームを入力してください"


def test_create_child_date_rules(client):
    assert error_fields(client.post("/api/children", json={
        "name": "a", "birth_status": "born", "theme_color": "sky"})) == ["birth_date"]
    assert error_fields(client.post("/api/children", json={
        "name": "a", "birth_status": "born", "birth_date": "2026-12-09", "theme_color": "sky"})) == ["birth_date"]
    assert error_fields(client.post("/api/children", json={
        "name": "a", "birth_status": "born", "birth_date": "1999-12-31", "theme_color": "sky"})) == ["birth_date"]
    assert error_fields(client.post("/api/children", json={
        "name": "a", "birth_status": "expected", "theme_color": "sky"})) == ["due_date"]
    assert error_fields(client.post("/api/children", json={
        "name": "a", "birth_status": "expected", "due_date": "2027-12-09", "theme_color": "sky"})) == ["due_date"]
    # 今日の 1 年後までは登録できる
    make_child(client, birth_status="expected", due_date="2027-12-08")


def test_create_child_length_choice_and_format(client):
    response = client.post("/api/children", json={
        "name": "あ" * 51, "birth_status": "born", "birth_date": "2023-10-15", "theme_color": "red",
        "gender": "other", "memo": "x" * 1001})
    assert set(error_fields(response)) == {"name", "theme_color", "gender", "memo"}
    messages = {e["field"]: e["message"] for e in response.json()["errors"]}
    assert messages["name"] == "名前またはニックネームは50文字以内で入力してください"
    assert messages["gender"] == "性別の値が正しくありません"

    response = client.post("/api/children", json={
        "name": "a", "birth_status": "born", "birth_date": "2026-13-01", "theme_color": "sky"})
    assert error_fields(response) == ["birth_date"]
    assert response.json()["errors"][0]["message"] == "生年月日の形式が正しくありません"


def test_update_child_switches_birth_status(client):
    baby = make_child(client, name="赤ちゃん", birth_status="expected", due_date="2027-02-01")
    response = client.put(f"/api/children/{baby['id']}", json={
        "name": "ひなた", "birth_status": "born", "birth_date": "2026-12-01", "due_date": "2027-02-01",
        "theme_color": "mint"})
    assert response.status_code == 200
    body = response.json()
    assert (body["name"], body["age_label"], body["due_date"]) == ("ひなた", "0歳0か月", None)


def test_child_not_found(client):
    for method, path in (("get", "/api/children/999"), ("delete", "/api/children/999"),
                         ("get", "/api/children/999/deletion-summary")):
        response = getattr(client, method)(path)
        assert response.status_code == 404
        assert response.json() == {"message": "対象のデータが見つかりませんでした", "errors": []}
    response = client.put("/api/children/999", json={"name": "a", "birth_status": "born",
                                                    "birth_date": "2023-01-01", "theme_color": "sky"})
    assert response.status_code == 404


def test_delete_child_removes_only_own_schedules(client):
    haruto = make_child(client)
    sakura = make_child(client, name="さくら", birth_date="2026-04-01", theme_color="sakura")
    own = make_schedule(client, [haruto["id"]], title="スイミング")
    shared = make_schedule(client, [haruto["id"], sakura["id"]], title="予防接種")
    make_schedule(client, [sakura["id"]], title="さくらの健診")

    summary = client.get(f"/api/children/{haruto['id']}/deletion-summary").json()
    assert summary == {"delete_schedule_count": 1, "unlink_schedule_count": 1}

    assert client.delete(f"/api/children/{haruto['id']}").status_code == 204
    assert client.get(f"/api/children/{haruto['id']}").status_code == 404
    assert client.get(f"/api/schedules/{own['id']}").status_code == 404
    remaining = client.get(f"/api/schedules/{shared['id']}").json()
    assert [c["name"] for c in remaining["children"]] == ["さくら"]
    assert len(client.get("/api/schedules?range=all").json()["schedules"]) == 2
