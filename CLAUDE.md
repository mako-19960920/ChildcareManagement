# ChildcareManagement（子育て総合管理アプリ）

## 設計書（実装はこれに従う）

- docs/requirements.md（要件定義書）・docs/basic-design.md（基本設計書）・docs/detailed-design.md（詳細設計書）
- 確定済みの仕様は変えない。変える必要があるときは、先にユーザーに確認する。

## ポートと起動（固定。TaskManagement の 5173・8080・5433 とは別）

| 役割 | ポート | 起動（フォルダ） |
| --- | --- | --- |
| MySQL 8.4（Docker、コンテナ名 childcare-mysql） | 3306 | `docker compose up -d`（ルート） |
| API（FastAPI） | 8000 | `.venv\Scripts\python.exe -m uvicorn app.main:app --reload`（backend） |
| 画面（Next.js） | 3000 | `npm run dev`（frontend） |

- どれも各ツールの標準ポートなので、ポートを指定するオプションは付けない（RaiseTech のフックがポート変更をブロックする）。
- ポートが使用中なら、使っているプロセスを確認してから止める。別のポートで起動しない。
- TaskManagement のコンテナ（taskmanagement-db-1）やプロセスは止めない・変えない。

## データベースとテスト

- 開発用 DB `childcare`（ユーザー childcare）と、テスト用 DB `childcare_test`（ユーザー childcare_test）を分けている。テスト用ユーザーは開発用 DB を操作できない。
- 自動テストは必ず `TEST_DATABASE_URL`（テスト用 DB）に接続する。接続先の DB 名が `_test` で終わらない場合は、テストを始めずに止める仕組みを入れる。
- `backend/scripts/seed.py`（架空データ投入）は全件削除するため、実行前に `yes` の入力を求める（詳細設計書 4.5）。

## 注意点

- `backend/alembic.ini` は Windows の文字コード（cp932）で読まれるため、日本語を書かない（ASCII のみ）。
- 画面は静的書き出し（`output: "export"`）。Cache Components・画像最適化・Server Actions・リライトなどは使えない（frontend/node_modules/next/dist/docs/app/guides/static-exports.md）。
- 秘密情報は `.env`・`backend/.env`・`frontend/.env.local` に置き、GitHub に登録しない。

## 説明のしかた

- ユーザーは RaiseTech 受講中の未経験者。日本語で一つずつ丁寧に説明する。
