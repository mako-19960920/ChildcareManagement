"""アプリの設定。backend/.env（なければ環境変数）から読み込む。"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # 開発用（公開環境では本番用）データベースの接続先
    database_url: str
    # テスト用データベースの接続先（自動テストだけで使う）
    test_database_url: str = ""
    # API の呼び出しを許可する画面の URL（カンマ区切り）。空なら CORS を設定しない
    cors_origins: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
