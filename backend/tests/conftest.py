"""テストの共通設定。

- テストは必ずテスト用データベース（TEST_DATABASE_URL）に接続する。
  接続先の DB 名が「_test」で終わらない場合や、開発用と同じ接続先の場合は、テストを始めずに止める。
- 「現在時刻」は FIXED_NOW に固定する（テストごとに変更できる）。
"""

from collections.abc import Iterator
from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import Session, sessionmaker

import app.models  # noqa: F401  テーブル定義を Base.metadata に登録する
from app import rules
from app.config import settings
from app.database import Base, get_db
from app.main import app

FIXED_NOW = datetime(2026, 12, 8, 10, 0)  # 2026-12-08（火）10:00


def _safe_test_database_url() -> str:
    url = settings.test_database_url
    if not url:
        pytest.exit("TEST_DATABASE_URL が設定されていないため、テストを中止します。", returncode=1)
    database = make_url(url).database or ""
    if not database.endswith("_test"):
        pytest.exit(f"接続先 '{database}' はテスト用データベースではないため、テストを中止します。", returncode=1)
    if make_url(url).database == make_url(settings.database_url).database:
        pytest.exit("テスト用と開発用の接続先が同じため、テストを中止します。", returncode=1)
    return url


@pytest.fixture(scope="session")
def engine() -> Iterator[Engine]:
    test_engine = create_engine(_safe_test_database_url(), pool_pre_ping=True)
    Base.metadata.drop_all(test_engine)
    Base.metadata.create_all(test_engine)
    yield test_engine
    test_engine.dispose()


@pytest.fixture
def session_factory(engine: Engine) -> sessionmaker[Session]:
    """テストごとに、テスト用データベースの全テーブルを空にする。"""
    with engine.begin() as conn:
        conn.execute(text("SET FOREIGN_KEY_CHECKS = 0"))
        for table in Base.metadata.sorted_tables:
            conn.execute(text(f"TRUNCATE TABLE `{table.name}`"))
        conn.execute(text("SET FOREIGN_KEY_CHECKS = 1"))
    return sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


@pytest.fixture
def client(session_factory: sessionmaker[Session]) -> Iterator[TestClient]:
    def override_get_db() -> Iterator[Session]:
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture(autouse=True)
def clock(monkeypatch: pytest.MonkeyPatch) -> dict[str, datetime]:
    """現在時刻を固定する。clock["now"] = datetime(...) で変更できる。"""
    holder = {"now": FIXED_NOW}
    monkeypatch.setattr(rules, "now", lambda: holder["now"])
    return holder


# --- テストデータを作る関数 --------------------------------------------------


def make_child(client: TestClient, **overrides) -> dict:
    body = {"name": "はると", "birth_status": "born", "birth_date": "2023-10-15", "theme_color": "sky"}
    body.update(overrides)
    response = client.post("/api/children", json=body)
    assert response.status_code == 201, response.text
    return response.json()


def make_schedule(client: TestClient, child_ids: list[int], **overrides) -> dict:
    body = {
        "child_ids": child_ids,
        "title": "予防接種",
        "category": "vaccination",
        "schedule_date": "2026-12-08",
        "time_type": "timed",
        "start_time": "14:00",
        "end_time": "15:00",
    }
    body.update(overrides)
    response = client.post("/api/schedules", json=body)
    assert response.status_code == 201, response.text
    return response.json()


def error_fields(response) -> list[str]:
    assert response.status_code == 422, response.text
    body = response.json()
    assert body["message"] == "入力内容に誤りがあります"
    return [error["field"] for error in body["errors"]]
