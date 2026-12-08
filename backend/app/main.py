"""API の起動ファイル。各 API（routers）は実装の工程で追加する。"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings

app = FastAPI(title="子育て総合管理アプリ API")

# ローカル開発では、Next.js の開発サーバーからの呼び出しだけを許可する。
# 公開環境は画面と API が同じ入口になるため、CORS_ORIGINS を空にして使わない。
if settings.cors_origin_list:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["*"],
        allow_headers=["*"],
    )
