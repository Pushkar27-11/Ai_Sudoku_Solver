import logging
from uuid import uuid4

from fastapi import FastAPI, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from backend.models.common import ErrorResponse

logger = logging.getLogger("backend.errors")
HTTP_422_STATUS = getattr(status, "HTTP_422_UNPROCESSABLE_CONTENT", 422)


class ApplicationError(Exception):
    status_code = status.HTTP_400_BAD_REQUEST
    error_code = "application_error"

    def __init__(self, message: str, status_code: int | None = None):
        self.message = message
        if status_code is not None:
            self.status_code = status_code
        super().__init__(message)


class InvalidPuzzleError(ApplicationError):
    status_code = HTTP_422_STATUS
    error_code = "invalid_puzzle"


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApplicationError)
    async def application_error_handler(
        request: Request,
        exc: ApplicationError,
    ) -> JSONResponse:
        return _error_response(
            request=request,
            status_code=exc.status_code,
            error_code=exc.error_code,
            message=exc.message,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(
        request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        logger.info("Request validation failed", extra={"path": request.url.path})
        return _error_response(
            request=request,
            status_code=HTTP_422_STATUS,
            error_code="validation_error",
            message="Request validation failed.",
            details=exc.errors(),
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_error_handler(
        request: Request,
        exc: StarletteHTTPException,
    ) -> JSONResponse:
        return _error_response(
            request=request,
            status_code=exc.status_code,
            error_code="http_error",
            message=str(exc.detail),
        )

    @app.exception_handler(Exception)
    async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
        error_id = str(uuid4())
        logger.exception(
            "Unhandled application error",
            extra={"error_id": error_id, "path": request.url.path},
        )
        return _error_response(
            request=request,
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            error_code="internal_server_error",
            message="An unexpected error occurred.",
            details={"error_id": error_id},
        )


def _error_response(
    request: Request,
    status_code: int,
    error_code: str,
    message: str,
    details=None,
) -> JSONResponse:
    payload = ErrorResponse(
        error=error_code,
        message=message,
        path=request.url.path,
        details=_json_safe(details),
    )
    return JSONResponse(status_code=status_code, content=jsonable_encoder(payload))


def _json_safe(value):
    if isinstance(value, dict):
        return {key: _json_safe(item) for key, item in value.items()}

    if isinstance(value, list):
        return [_json_safe(item) for item in value]

    if isinstance(value, tuple):
        return [_json_safe(item) for item in value]

    if value is None or isinstance(value, str | int | float | bool):
        return value

    return str(value)
