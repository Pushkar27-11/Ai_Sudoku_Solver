import logging
from logging.config import dictConfig


def configure_logging(level: str = "INFO") -> None:
    dictConfig(
        {
            "version": 1,
            "disable_existing_loggers": False,
            "formatters": {
                "default": {
                    "format": "%(asctime)s %(levelname)s [%(name)s] %(message)s",
                },
                "access": {
                    "format": "%(asctime)s %(levelname)s [%(name)s] %(method)s %(path)s %(status_code)s %(duration_ms)sms",
                },
            },
            "handlers": {
                "default": {
                    "class": "logging.StreamHandler",
                    "formatter": "default",
                    "level": level,
                },
                "access": {
                    "class": "logging.StreamHandler",
                    "formatter": "access",
                    "level": level,
                },
            },
            "loggers": {
                "backend": {
                    "handlers": ["default"],
                    "level": level,
                    "propagate": False,
                },
                "backend.access": {
                    "handlers": ["access"],
                    "level": level,
                    "propagate": False,
                },
                "uvicorn.error": {
                    "handlers": ["default"],
                    "level": level,
                    "propagate": False,
                },
                "uvicorn.access": {
                    "handlers": ["default"],
                    "level": level,
                    "propagate": False,
                },
            },
            "root": {
                "handlers": ["default"],
                "level": level,
            },
        },
    )

    logging.getLogger("backend").debug("Logging configured")
