#!/bin/bash
# テスト用データベースと、テスト専用ユーザーを作成する。
# MySQL のデータが空の状態で初めて起動したときに 1 回だけ実行される。
# テスト専用ユーザーには、テスト用データベースの権限だけを与える（開発用データベースは操作できない）。
mysql --protocol=socket -uroot -p"${MYSQL_ROOT_PASSWORD}" <<EOSQL
CREATE DATABASE IF NOT EXISTS \`${MYSQL_TEST_DATABASE}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER IF NOT EXISTS '${MYSQL_TEST_USER}'@'%' IDENTIFIED BY '${MYSQL_TEST_PASSWORD}';
GRANT ALL PRIVILEGES ON \`${MYSQL_TEST_DATABASE}\`.* TO '${MYSQL_TEST_USER}'@'%';
FLUSH PRIVILEGES;
EOSQL
