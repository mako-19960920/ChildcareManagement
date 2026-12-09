# 外から渡す値（variable）
#
# default がある値は、何も指定しなければ default が使われる。
# default が無い値（my_ip_cidr）は、terraform.tfvars に書いて渡す。

variable "region" {
  description = "使うリージョン（東京）"
  type        = string
  default     = "ap-northeast-1"
}

variable "availability_zone" {
  description = "サブネットを置く AZ（データセンターの区画）"
  type        = string
  default     = "ap-northeast-1a"
}

variable "secondary_availability_zone" {
  description = "RDS 用の 2 つ目のサブネットを置く AZ（RDS の決まりで 2 つ要る）"
  type        = string
  default     = "ap-northeast-1c"
}

variable "project_name" {
  description = "作るものの名前の頭に付ける文字"
  type        = string
  default     = "childcare"
}

variable "instance_type" {
  description = "EC2 の大きさ。t3.micro（メモリ 1 GiB）は無料プランの対象。足りないときだけ t3.small にする"
  type        = string
  default     = "t3.micro"
}

variable "root_volume_size" {
  description = "EC2 のディスク（EBS gp3）の大きさ（GB）。Amazon Linux 2023 の最小の 8"
  type        = number
  default     = 8
}

variable "my_ip_cidr" {
  description = "自宅のグローバル IP アドレス。最後に /32 を付ける（例：203.0.113.10/32）"
  type        = string

  validation {
    condition     = can(cidrhost(var.my_ip_cidr, 0)) && endswith(var.my_ip_cidr, "/32")
    error_message = "my_ip_cidr は「203.0.113.10/32」のように、IP アドレスの最後に /32 を付けて書いてください。"
  }
}

variable "db_instance_class" {
  description = "RDS の大きさ。db.t4g.micro は無料プランの対象"
  type        = string
  default     = "db.t4g.micro"
}

variable "db_engine_version" {
  description = "MySQL の版（手元の Docker と同じ 8.4。細かい版は AWS が決める）"
  type        = string
  default     = "8.4"
}

variable "db_allocated_storage" {
  description = "RDS のディスクの大きさ（GB）"
  type        = number
  default     = 20
}

variable "db_storage_type" {
  description = "RDS のディスクの種類（TaskManagement と同じ gp2）"
  type        = string
  default     = "gp2"
}

variable "db_name" {
  description = "RDS の中に作るデータベースの名前（手元の Docker と同じ）"
  type        = string
  default     = "childcare"
}

variable "db_username" {
  description = "RDS の管理用ユーザーの名前（手元の Docker と同じ）"
  type        = string
  default     = "childcare"
}

variable "public_key_path" {
  description = "SSH の公開鍵のファイル（ssh-keygen で作ったもの。.pub のほう）"
  type        = string
  default     = "~/.ssh/childcare-ec2.pub"
}
