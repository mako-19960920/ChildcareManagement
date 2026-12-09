# 作ったあとに表示する値（output）

output "instance_id" {
  description = "EC2 の ID"
  value       = aws_instance.app.id
}

output "public_ip" {
  description = "EC2 のパブリック IPv4 アドレス（作り直すたびに変わる）"
  value       = aws_instance.app.public_ip
}

output "app_url" {
  description = "ブラウザで開く URL（nginx の 80 番。自宅の IP からだけ開ける）"
  value       = "http://${aws_instance.app.public_ip}/"
}

output "ssh_command" {
  description = "EC2 に SSH でつなぐコマンドの例"
  value       = "ssh -i ~/.ssh/childcare-ec2 ec2-user@${aws_instance.app.public_ip}"
}

output "db_host" {
  description = "RDS のホスト名（EC2 の中からだけつながる）"
  value       = aws_db_instance.main.address
}

output "db_port" {
  description = "RDS のポート"
  value       = aws_db_instance.main.port
}

output "db_name" {
  description = "RDS の中のデータベースの名前"
  value       = aws_db_instance.main.db_name
}

output "db_username" {
  description = "RDS の管理用ユーザーの名前"
  value       = aws_db_instance.main.username
}

# backend/.env の DATABASE_URL に入れる値の形。<password> は db_password に置き換える
# ssl_ca：RDS の証明書（user_data.sh で EC2 に置く）で、SSL でつなぐ
output "database_url_template" {
  description = "backend/.env の DATABASE_URL の形（<password> を置き換える）"
  value       = "mysql+pymysql://${aws_db_instance.main.username}:<password>@${aws_db_instance.main.address}:${aws_db_instance.main.port}/${aws_db_instance.main.db_name}?charset=utf8mb4&ssl_ca=/etc/pki/rds/global-bundle.pem"
}

# パスワードは画面に出さない（sensitive）。見るときは terraform output -raw db_password
output "db_password" {
  description = "RDS の管理用ユーザーのパスワード"
  value       = random_password.db.result
  sensitive   = true
}
