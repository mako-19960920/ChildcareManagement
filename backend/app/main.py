"""API の起動ファイル。各 API の登録と、エラーの形をそろえる処理（詳細設計書 5.1）。"""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import settings
from app.constants import FIELD_LABELS
from app.routers import children, home, schedules
from app.schemas import InputError, NotFoundError

logger = logging.getLogger(__name__)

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

app.include_router(children.router)
app.include_router(schedules.router)
app.include_router(home.router)


# --- エラーの形をそろえる ------------------------------------------------------

INPUT_ERROR_MESSAGE = "入力内容に誤りがあります"
NOT_FOUND_MESSAGE = "対象のデータが見つかりませんでした"
SERVER_ERROR_MESSAGE = "問題が発生しました。時間をおいて、もう一度お試しください。"


def _body(message: str, errors: list | None = None) -> dict:
    return {"message": message, "errors": errors or []}


@app.exception_handler(InputError)
async def handle_input_error(_: Request, exc: InputError) -> JSONResponse:
    return JSONResponse(status_code=422, content=_body(INPUT_ERROR_MESSAGE, exc.errors))


@app.exception_handler(RequestValidationError)
async def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    """FastAPI 標準の入力エラー（形式の誤り）を、日本語の共通の形に変換する。"""
    errors = []
    for error in exc.errors():
        names = [part for part in error.get("loc", []) if isinstance(part, str)]
        field = names[-1] if len(names) > 1 else "body"
        label = FIELD_LABELS.get(field, "入力内容")
        errors.append({"field": field, "message": f"{label}の形式が正しくありません"})
    return JSONResponse(status_code=422, content=_body(INPUT_ERROR_MESSAGE, errors))


@app.exception_handler(NotFoundError)
async def handle_not_found(_: Request, __: NotFoundError) -> JSONResponse:
    return JSONResponse(status_code=404, content=_body(NOT_FOUND_MESSAGE))


@app.exception_handler(StarletteHTTPException)
async def handle_http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    message = NOT_FOUND_MESSAGE if exc.status_code == 404 else str(exc.detail)
    return JSONResponse(status_code=exc.status_code, content=_body(message))


@app.exception_handler(Exception)
async def handle_server_error(_: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unexpected error", exc_info=exc)
    return JSONResponse(status_code=500, content=_body(SERVER_ERROR_MESSAGE))
