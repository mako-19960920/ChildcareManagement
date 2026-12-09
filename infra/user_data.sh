#!/bin/bash
# EC2 を初めて起動したときに、1 回だけ自動で動くスクリプト（user_data）。root で動く。
# （TaskManagement の infra/user_data.sh をもとに、Java・Node.js を Python に変えている）
#
# することは「アプリを動かすためのソフトと設定を入れる」ところまで。
# アプリ本体（画面のファイルと API のコード）を置いて起動するのは、apply のあとに行う。
#
# 動いた結果（ログ）は、EC2 の中の /var/log/cloud-init-output.log で見られる。

# 途中でエラーが出たら、そこで止める。実行したコマンドをログに残す
set -euxo pipefail
export HOME=/root

# 1. ソフトを入れる
#    - nginx : 画面のファイルを 80 番で配り、/api/ を FastAPI へ渡す Web サーバー
#    - tar   : 下の uv を入れるときに使う
dnf install -y nginx tar

# 2. Python 3.15 を入れる（手元と同じ版）
#    Amazon Linux 2023 の dnf には 3.15 が無いため、uv（Python を入れられるツール）で入れる。
#    入れた Python は /usr/local/bin/python3.15 で使えるようにする
curl -LsSf https://astral.sh/uv/install.sh | env UV_INSTALL_DIR=/usr/local/bin UV_NO_MODIFY_PATH=1 sh
export UV_PYTHON_INSTALL_DIR=/opt/python UV_PYTHON_PREFERENCE=only-managed
/usr/local/bin/uv python install 3.15
ln -sf "$(/usr/local/bin/uv python find 3.15)" /usr/local/bin/python3.15

# 3. RDS の証明書（RDS に SSL でつなぐときに、相手が本物の RDS かを確かめるため）
mkdir -p /etc/pki/rds
curl -fsSL -o /etc/pki/rds/global-bundle.pem https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
chmod 644 /etc/pki/rds/global-bundle.pem

# 4. API を動かす専用のユーザー（ログインできない）と、ファイルを置く場所
#    あとで ec2-user が PC からファイルを送れるように、持ち主を ec2-user にする
useradd --system --no-create-home --shell /sbin/nologin childcare
mkdir -p /var/www/childcare /opt/childcare
chown ec2-user:ec2-user /var/www/childcare /opt/childcare

# アプリを入れるまでの仮のページ（80 番で配れているかを確かめるため）
cat > /var/www/childcare/index.html <<'EOF'
<!doctype html>
<html lang="ja">
<head><meta charset="utf-8"><title>childcare</title></head>
<body><p>nginx は動いています。アプリはまだ入っていません。</p></body>
</html>
EOF
chown ec2-user:ec2-user /var/www/childcare/index.html

# 5. nginx の設定（元の設定ファイルを、この内容で置き換える）
#    - 80 番で /var/www/childcare の画面のファイル（Next.js で書き出したもの）を配る
#    - /calendar のような URL には calendar.html を返す。無いページは 404.html を返す
#    - /api/ で始まる通信は、同じ EC2 の FastAPI（8000 番）へ渡す
cat > /etc/nginx/nginx.conf <<'EOF'
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

include /usr/share/nginx/modules/*.conf;

events {
    worker_connections 1024;
}

http {
    include       /etc/nginx/mime.types;
    default_type  application/octet-stream;
    access_log    /var/log/nginx/access.log;
    sendfile      on;

    server {
        listen      80;
        server_name _;
        root        /var/www/childcare;
        index       index.html;

        # API は FastAPI（8000 番）へ渡す
        location /api/ {
            proxy_pass http://127.0.0.1:8000;
            proxy_set_header Host              $host;
            proxy_set_header X-Real-IP         $remote_addr;
            proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # それ以外は画面のファイル。/calendar → calendar.html の順に探す
        location / {
            try_files $uri $uri.html $uri/ =404;
        }

        error_page 404 /404.html;
    }
}
EOF

# 設定の書き方が正しいかを確かめてから、nginx を起動する（再起動しても自動で起動する）
nginx -t
systemctl enable --now nginx

# 6. API を動かす systemd のサービス（起動は、コードと .env を置いたあとに行う）
#    ポートは uvicorn の標準（127.0.0.1 の 8000 番）のまま。--reload は付けない
cat > /etc/systemd/system/childcare-api.service <<'EOF'
[Unit]
Description=Childcare API (FastAPI)
After=network-online.target
Wants=network-online.target

[Service]
User=childcare
Group=childcare
WorkingDirectory=/opt/childcare/backend
ExecStart=/opt/childcare/backend/.venv/bin/python -m uvicorn app.main:app
Restart=on-failure

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload

# 7. 入ったソフトの版をログに残す
/usr/local/bin/python3.15 --version
nginx -v
