"""FastAPI backend for the Restaurant LangGraph Agent."""

import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from restaurant_agent.agent import MENU, simulate
from restaurant_agent.db import list_orders, save_order

app = FastAPI(title="Restaurant LangGraph Agent API", version="0.1.0")

_origins = [o.strip() for o in os.getenv("FRONTEND_URL", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class OrderRequest(BaseModel):
    messages: list[str] = Field(..., min_length=1)
    cook_outcomes: list[bool] | None = None
    serve_outcomes: list[bool] | None = None


@app.get("/health")
def health():
    return {"status": "ok", "database": bool(os.getenv("DATABASE_URL"))}


@app.get("/menu")
def get_menu():
    return {"menu": MENU}


@app.get("/orders")
def get_orders():
    return {"orders": list_orders()}


@app.post("/order")
def create_order(payload: OrderRequest):
    if not os.getenv("GROQ_API_KEY"):
        raise HTTPException(status_code=503, detail="GROQ_API_KEY is not configured.")
    state = simulate(
        payload.messages,
        cook_outcomes=payload.cook_outcomes,
        serve_outcomes=payload.serve_outcomes,
    )
    order = state["order"]
    saved = save_order(
        dish_name=order.get("dish_name", ""),
        required_quantity=order.get("required_quantity", 0),
        available_quantity=order.get("available_quantity", 0),
        final_result=state.get("final_result", ""),
    )
    transcript = [
        {"role": m.type, "content": m.content}
        for m in state.get("messages", [])
    ]
    return {
        "order": saved,
        "status": state["status"],
        "final_result": state["final_result"],
        "transcript": transcript,
    }
