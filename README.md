# ChildcareManagement

子育て総合管理アプリ

子どもの情報と予定を一元管理し、保護者の管理負担を軽減する Web アプリです（RaiseTech AIエンジニアコース初級編 最終課題）。

## 設計書

- [要件定義書](docs/requirements.md)
- [基本設計書](docs/basic-design.md)
- [詳細設計書](docs/detailed-design.md)
- [テスト結果報告書（総合テスト）](docs/test-report.md)

## 開発環境

| 種類 | 技術 | バージョン |
| --- | --- | --- |
| 画面 | Next.js / React / TypeScript / Tailwind CSS | 16.5.1 / 19.3.1 / 5.9.3 / 4.3.3 |
| アイコン | lucide-react | 1.88.0 |
| API | Python / FastAPI / SQLAlchemy / Alembic | 3.15.0 / 0.165.2 / 2.1.10 / 1.20.1 |
| データベース | MySQL Community Edition（Docker） | 8.4 |
| 実行環境 | Node.js / Docker | 24 系 / Docker Compose v2 以降 |

Python のライブラリのバージョンは [backend/requirements.txt](backend/requirements.txt)、画面のライブラリは `frontend/package-lock.json` で固定しています。

### ポート

| 役割 | ポート |
| --- | --- |
| 画面（Next.js 開発サーバー） | 3000 |
| API（FastAPI） | 8000 |
| データベース（MySQL） | 3306（自分の PC からのみ接続可） |

## はじめての準備

1. 設定ファイルを作る（パスワードは英数字・ハイフン・アンダースコアで自由に決める）
   - ルートの `.env.example` をコピーして `.env` を作り、パスワードを設定する
   - `backend/.env.example` をコピーして `backend/.env` を作り、`<...>` を `.env` と同じパスワードにする
   - `frontend/.env.local.example` をコピーして `frontend/.env.local` を作る
2. データベースを起動する：`docker compose up -d`
3. API の準備（`backend` フォルダで）
   ```powershell
   python -m venv .venv
   .venv\Scripts\python.exe -m pip install -r requirements.txt
   .venv\Scripts\alembic.exe upgrade head
   ```
4. 画面の準備（`frontend` フォルダで）：`npm install`

## 起動

| 対象 | フォルダ | コマンド | 確認する URL |
| --- | --- | --- | --- |
| データベース | ルート | `docker compose up -d` | ― |
| API | `backend` | `.venv\Scripts\python.exe -m uvicorn app.main:app --reload` | http://localhost:8000/docs |
| 画面 | `frontend` | `npm run dev` | http://localhost:3000 |

停止：API・画面は `Ctrl + C`、データベースは `docker compose stop`。

## テスト・架空データ（`backend` フォルダで）

| 目的 | コマンド | 説明 |
| --- | --- | --- |
| 自動テスト | `.venv\Scripts\python.exe -m pytest` | テスト用データベース（`childcare_test`）だけを使う。接続先がテスト用でなければ、始める前に止まる |
| 架空データの投入 | `.venv\Scripts\python.exe -m scripts.seed` | 開発用データベースの子ども・予定を全件削除してから入れ直す。`yes` と入力したときだけ実行する |

## 注意

- ログイン機能がないため、実際の個人情報・健康情報は登録せず、架空のデータのみを使ってください。
- `.env`・`backend/.env`・`frontend/.env.local` には秘密情報が入るため、GitHub に登録しません。
