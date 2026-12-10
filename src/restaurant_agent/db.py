"""Neon PostgreSQL persistence with automatic in-memory fallback."""

from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import DateTime, Integer, String, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class OrderRecord(Base):
    __tablename__ = "restaurant_orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    dish_name: Mapped[str] = mapped_column(String(120), default="")
    required_quantity: Mapped[int] = mapped_column(Integer, default=0)
    available_quantity: Mapped[int] = mapped_column(Integer, default=0)
    final_result: Mapped[str] = mapped_column(String(255), default="")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


_MEMORY_ORDERS: list[dict[str, Any]] = []
_ENGINE = None


def _get_engine():
    global _ENGINE
    db_url = os.getenv("DATABASE_URL", "").strip()
    if not db_url:
        return None
    if db_url.startswith("postgres://"):
        db_url = db_url.replace("postgres://", "postgresql+psycopg://", 1)
    elif db_url.startswith("postgresql://") and "+psycopg" not in db_url:
        db_url = db_url.replace("postgresql://", "postgresql+psycopg://", 1)
    if _ENGINE is None:
        _ENGINE = create_engine(db_url, pool_pre_ping=True)
        Base.metadata.create_all(_ENGINE)
    return _ENGINE


def save_order(
    dish_name: str,
    required_quantity: int,
    available_quantity: int,
    final_result: str,
) -> dict[str, Any]:
    engine = _get_engine()
    if engine is None:
        record = {
            "id": len(_MEMORY_ORDERS) + 1,
            "dish_name": dish_name,
            "required_quantity": required_quantity,
            "available_quantity": available_quantity,
            "final_result": final_result,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        _MEMORY_ORDERS.insert(0, record)
        return record

    with Session(engine) as session:
        row = OrderRecord(
            dish_name=dish_name,
            required_quantity=required_quantity,
            available_quantity=available_quantity,
            final_result=final_result,
        )
        session.add(row)
        session.commit()
        session.refresh(row)
        return {
            "id": row.id,
            "dish_name": row.dish_name,
            "required_quantity": row.required_quantity,
            "available_quantity": row.available_quantity,
            "final_result": row.final_result,
            "created_at": row.created_at.isoformat(),
        }


def list_orders(limit: int = 25) -> list[dict[str, Any]]:
    engine = _get_engine()
    if engine is None:
        return _MEMORY_ORDERS[:limit]

    with Session(engine) as session:
        rows = session.scalars(
            select(OrderRecord).order_by(OrderRecord.id.desc()).limit(limit)
        ).all()
        return [
            {
                "id": r.id,
                "dish_name": r.dish_name,
                "required_quantity": r.required_quantity,
                "available_quantity": r.available_quantity,
                "final_result": r.final_result,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
