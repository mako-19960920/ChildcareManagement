# ChildcareManagement

子育て総合管理アプリ

子どもの情報と予定を一元管理し、保護者の管理負担を軽減する Web アプリです（RaiseTech AIエンジニアコース初級編 最終課題）。
兄弟姉妹の予防接種・健診・習い事・行事などを、子どもごとの色で見分けながら、スマートフォンでも PC でも確認できます。

## 操作動画

AWS（EC2・RDS）に構築した公開環境で撮影しました（スマートフォン幅、架空データ）。

> AWS の環境は、2026-12-09 に構築して動作確認と撮影を行ったあと、費用削減のため `terraform destroy` で削除しました。そのため、公開 URL はありません。同じ環境は [AWS への構築手順](#aws-への構築手順) で作り直せます。

<img src="docs/images/demo.gif" alt="操作動画：ホーム→カレンダー→予定一覧の絞り込み→予定の登録→完了チェック→削除→子ども詳細" width="300">

ホーム → カレンダー → 予定一覧の絞り込み → 予定の登録 → 子どもごとの完了チェック → 予定の削除 → 子ども詳細

## スクリーンショット

### PC

| ホーム | カレンダー |
| --- | --- |
| <img src="docs/images/pc-home.png" alt="PC のホーム" width="420"> | <img src="docs/images/pc-calendar.png" alt="PC のカレンダー" width="420"> |

### スマートフォン

| ホーム | カレンダー | 予定一覧（絞り込み） |
| --- | --- | --- |
| <img src="docs/images/sp-home.png" alt="スマホのホーム" width="240"> | <img src="docs/images/sp-calendar.png" alt="スマホのカレンダー" width="240"> | <img src="docs/images/sp-schedules-filter.png" alt="スマホの予定一覧（絞り込み）" width="240"> |

| 予定詳細 | 予定登録 | 子ども詳細 |
| --- | --- | --- |
| <img src="docs/images/sp-schedule-detail.png" alt="スマホの予定詳細" width="240"> | <img src="docs/images/sp-schedule-new.png" alt="スマホの予定登録" width="240"> | <img src="docs/images/sp-child-detail.png" alt="スマホの子ども詳細" width="240"> |

## 主な機能

| 機能 | 内容 |
| --- | --- |
| 子ども管理 | 子どもの登録・編集・削除。年齢（〇歳〇か月）を自動で計算。出産予定の赤ちゃんも登録でき、子どもごとにテーマカラー（パステル8色）を設定 |
| 予定管理 | 予定の登録・編集・削除。カテゴリ10種類（予防接種・健診・習い事・行事・妊娠・出産など）、時間指定／時間未定／終日、複数の子どもに共通の予定 |
| 完了状態 | 子どもごとに完了をチェック（「1/2人完了」の表示）、全員完了。期限を過ぎた未完了の予定を目立たせて表示 |
| ホーム | 子どもの一覧、期限を過ぎた未完了の予定、今日の予定、今後7日間の予定 |
| カレンダー | 月のカレンダーで、日ごとの予定を子どもの色の点で表示。日付を選ぶとその日の予定を表示 |
| 予定一覧 | 日付順の一覧。子ども別・カテゴリ別の絞り込み（組み合わせ・複数選択） |
| 画面 | スマートフォン（下部メニュー）と PC（上部メニュー）の両方に対応 |

ログイン機能はありません。実際の個人情報・健康情報は登録せず、架空のデータのみを使います。

## 使用技術

| 種類 | 技術 | バージョン |
| --- | --- | --- |
| 画面 | Next.js / React / TypeScript / Tailwind CSS | 16.5.1 / 19.3.1 / 5.9.3 / 4.3.3 |
| アイコン | lucide-react | 1.88.0 |
| API | Python / FastAPI / SQLAlchemy / Alembic | 3.15.0 / 0.165.2 / 2.1.10 / 1.20.1 |
| データベース | MySQL Community Edition（ローカル、Docker）／ Amazon RDS for MySQL（AWS） | 8.4 |
| 公開環境 | AWS（EC2・RDS・VPC）、Amazon Linux 2023、Nginx | ― |
| IaC | Terraform / AWS Provider | 1.17 / 6.75.0 |
| 実行環境 | Node.js / Docker | 24 系 / Docker Compose v2 以降 |
| 開発支援 | Cursor、Claude Code | ― |

Python のライブラリのバージョンは [backend/requirements.txt](backend/requirements.txt)、画面のライブラリは `frontend/package-lock.json` で固定しています。

## システム構成（AWS）

```mermaid
flowchart LR
    U["ブラウザ<br>（自宅の IP アドレスからのみ）"]
    subgraph AWS["AWS 東京リージョン（VPC）"]
        subgraph PUB["パブリックサブネット"]
            subgraph EC2["EC2（Amazon Linux 2023）"]
                N["Nginx（80番）"]
                S["画面のファイル<br>（Next.js の静的書き出し）"]
                F["FastAPI（8000番、EC2 の中だけ）"]
            end
        end
        subgraph PRI["プライベートサブネット"]
            R[("RDS for MySQL 8.4")]
        end
    end
    U -- "HTTP" --> N
    N --> S
    N -- "/api を転送" --> F
    F -- "3306番（SSL）" --> R
```

- 画面は Next.js を静的ファイルに書き出し、Nginx が配信します。`/api` で始まる通信だけを FastAPI へ転送するため、画面と API が同じ入口になります。
- RDS はインターネットから接続できず、EC2 からだけ接続できます。SSH と HTTP は自宅の IP アドレスからだけ許可しています。
- 独自ドメイン・HTTPS は使いません（架空データのみで、費用を抑えるため）。詳しくは [詳細設計書 10章](docs/detailed-design.md#10-aws-公開環境)。

## 設計書・テスト

- [要件定義書](docs/requirements.md)
- [基本設計書](docs/basic-design.md)
- [詳細設計書](docs/detailed-design.md)（AWS の構成は 10章）
- [テスト結果報告書（総合テスト）](docs/test-report.md)

## 動作確認結果

| 環境 | 確認内容 | 結果 |
| --- | --- | --- |
| ローカル | 自動テスト（pytest 28件）、リント、型チェック、ビルド | すべて合格 |
| ローカル | 総合テスト（画面の操作 60項目など、Edge・Chrome × PC・スマホ幅）。詳しくは [テスト結果報告書](docs/test-report.md) | 74項目すべて合格 |
| ローカル（自宅の LAN） | iPhone Safari の実機確認 12項目（PC のローカル環境に同じ Wi-Fi から接続して、手で操作）。詳しくは [テスト結果報告書 5.13](docs/test-report.md#513-スマートフォン実機iphone-safari) | 12項目すべて合格（日付・時刻の入力欄の表示崩れを修正後に再確認） |
| AWS | 公開時の形（画面の URL・`/api`・存在しないページの 404）、セキュリティ（RDS への SSL 接続、外から API の 8000番・RDS に直接つながらないこと） | すべて合格 |
| AWS | 画面の操作 37項目（Chrome・PC 幅）、システム全体の確認 24項目（Edge・スマホ幅）。登録・編集・削除・完了・絞り込み・カレンダー・エラー表示など | 61項目すべて合格 |

- AWS での確認は 2026-12-09 に行いました。確認と撮影のあと、費用削減のため AWS の環境は削除し、課金対象のリソース（EC2・EBS・RDS・スナップショット・Elastic IP など）が残っていないことを確認しています。

- iPhone Safari の実機確認は、AWS ではなく PC で動かしたローカル環境で行いました（自宅の LAN からだけ接続できる形、架空データのみ）。
- Android Chrome の実機での確認は未実施です（[テスト結果報告書 7章](docs/test-report.md#7-未実施の項目)）。

## ローカル環境の構築

### ポート

| 役割 | ポート |
| --- | --- |
| 画面（Next.js 開発サーバー） | 3000 |
| API（FastAPI） | 8000 |
| データベース（MySQL） | 3306（自分の PC からのみ接続可） |

### はじめての準備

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

### 起動

| 対象 | フォルダ | コマンド | 確認する URL |
| --- | --- | --- | --- |
| データベース | ルート | `docker compose up -d` | ― |
| API | `backend` | `.venv\Scripts\python.exe -m uvicorn app.main:app --reload` | http://localhost:8000/docs |
| 画面 | `frontend` | `npm run dev` | http://localhost:3000 |

停止：API・画面は `Ctrl + C`、データベースは `docker compose stop`。

### テスト・架空データ（`backend` フォルダで）

| 目的 | コマンド | 説明 |
| --- | --- | --- |
| 自動テスト | `.venv\Scripts\python.exe -m pytest` | テスト用データベース（`childcare_test`）だけを使う。接続先がテスト用でなければ、始める前に止まる |
| 架空データの投入 | `.venv\Scripts\python.exe -m scripts.seed` | 開発用データベースの子ども・予定を全件削除してから入れ直す。`yes` と入力したときだけ実行する |

## AWS への構築手順

AWS の環境は常に動かさず、使うときだけ作り、使い終わったら削除します（費用は動かした時間の分だけ。[詳細設計書 10.6](docs/detailed-design.md#106-費用)）。

1. 準備
   - AWS CLI で認証情報を設定する（`aws configure`。アクセスキーはコードに書かない）
   - SSH の鍵を作る：`ssh-keygen -t ed25519 -f ~/.ssh/childcare-ec2`
   - `infra/terraform.tfvars.example` をコピーして `infra/terraform.tfvars` を作り、`my_ip_cidr` に自宅のグローバル IP アドレス（最後に `/32`）を書く（Git には登録しない）
2. AWS のリソースを作る（`infra` フォルダで）
   ```powershell
   terraform init
   terraform plan
   terraform apply
   ```
3. アプリを置く（[詳細設計書 10.5](docs/detailed-design.md#105-デプロイの流れ)）
   - 画面は `NEXT_PUBLIC_API_BASE_URL` を空にしてビルドし（`frontend/out`）、API のコードと一緒に `scp` で EC2 に送る
   - EC2 で Python の仮想環境を作り、`.env`（RDS の接続先）を置いて、`alembic upgrade head` と架空データの投入を行い、systemd で API を起動する
4. ブラウザで `terraform output app_url` の URL を開く（HTTPS を使わないため、ブラウザによっては「安全でない接続」の警告が出る。架空データのみなので、そのまま進んでよい）
5. 使い終わったら削除する：`terraform destroy`（EC2・RDS・スナップショットが残っていないことを確認する）

## 注意

- ログイン機能がないため、実際の個人情報・健康情報は登録せず、架空のデータのみを使ってください。
- `.env`・`backend/.env`・`frontend/.env.local`・`infra/terraform.tfvars`・`infra/terraform.tfstate` には秘密情報が入るため、GitHub に登録しません。
