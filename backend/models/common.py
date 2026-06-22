from typing import Any, Literal

from pydantic import BaseModel, ConfigDict


class ApiModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ErrorResponse(ApiModel):
    error: str
    message: str
    path: str
    details: Any | None = None


class HealthResponse(ApiModel):
    app: str
    environment: str
    status: Literal["ok"]
    version: str
