"""データベースへの接続。"""

from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings

engine = create_engine(settings.database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """すべてのテーブル定義の元になるクラス。"""


def get_db() -> Iterator[Session]:
    """API の処理ごとにデータベースのセッションを作り、終わったら閉じる。"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
