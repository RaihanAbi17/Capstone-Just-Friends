"""API pemeriksa pesanan ganda dan jumlah tidak wajar (FastAPI).

Jalankan:  python -m uvicorn api:app --reload --port 8001
Dokumentasi interaktif: http://127.0.0.1:8001/docs

Hanya memberi PENANDA untuk ditinjau tim. Tidak ada pesanan yang dihapus atau dibatalkan otomatis.
Berjalan lokal, tanpa layanan AI, jadi nama dan nomor pelanggan tidak dikirim ke pihak lain.
"""
import os
from datetime import datetime
from typing import List

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from order_checker import Order, analyze

app = FastAPI(title="Just Friends - Pemeriksa Pesanan")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("JF_CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",") if o.strip()],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class OrderIn(BaseModel):
    id: str
    name: str
    phone: str
    created_at: datetime
    items: dict  # {"mangga": 2, "alpukat": 1}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/check-orders")
def check_orders(orders: List[OrderIn]):
    """Kembalikan penanda pesanan ganda dan tidak wajar. Hanya peringatan."""
    return analyze([Order(o.id, o.name, o.phone, o.created_at.replace(tzinfo=None), o.items) for o in orders])
