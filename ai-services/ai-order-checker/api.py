"""Internal API for the Capstone duplicate-order checker."""
import os
import secrets
from datetime import datetime
from typing import List
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from order_checker import Order, analyze

app = FastAPI(title="Just Friends AI Order Checker", version="1.0.0")

def require_internal_key(x_api_key: str | None = Header(default=None, alias="X-API-Key")):
    expected = os.getenv("INTERNAL_API_KEY", "").strip()
    if not expected:
        raise HTTPException(status_code=503, detail="INTERNAL_API_KEY belum dikonfigurasi")
    if not x_api_key or not secrets.compare_digest(x_api_key, expected):
        raise HTTPException(status_code=401, detail="API internal key tidak valid")

class OrderIn(BaseModel):
    id: str = Field(max_length=64)
    name: str = Field(default="", max_length=100)
    phone: str = Field(default="", max_length=30)
    created_at: datetime
    items: dict[str, int]

@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-order-checker"}

@app.post("/api/check-orders", dependencies=[Depends(require_internal_key)])
def check_orders(orders: List[OrderIn]):
    normalized = [
        Order(o.id, o.name, o.phone, o.created_at.replace(tzinfo=None),
              {str(k): int(v) for k, v in o.items.items()})
        for o in orders
    ]
    return analyze(normalized)
