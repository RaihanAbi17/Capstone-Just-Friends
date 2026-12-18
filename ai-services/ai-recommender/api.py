"""Contoh endpoint (FastAPI). Sesuaikan dengan stack backend Raihan/Chiquita.

Env (set di terminal, file .env, atau pengaturan hosting; JANGAN ditulis di kode):
  GEMINI_API_KEY        kunci Gemini (aktifkan LLM). Tanpa ini sistem otomatis memakai aturan saja.
  JF_USE_LLM=0          matikan LLM
  JF_LLM_PROVIDER       "gemini" (default) atau "anthropic"
  JF_LLM_TIMEOUT        batas tunggu LLM dalam detik (default 8)
  JF_CORS_ORIGINS       alamat website yang boleh memanggil API, pisahkan dengan koma
"""
import os

try:  # opsional: baca file .env kalau python-dotenv terpasang (pip install python-dotenv)
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from typing import Literal, Optional
import secrets
from fastapi import FastAPI, Header, HTTPException, Depends
from fastapi.security.api_key import APIKeyHeader
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from recommender import recommend
from llm_extractor import get_extractor

app = FastAPI(title="Just Friends - Rekomendasi Varian")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("JF_CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",") if o.strip()],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)
EXTRACTOR = get_extractor()
API_KEY_HEADER = APIKeyHeader(name="X-API-Key", auto_error=False)

def verify_internal_key(x_api_key: str | None = Depends(API_KEY_HEADER)):
    expected = os.getenv("INTERNAL_API_KEY", "").strip()
    if expected and (not x_api_key or not secrets.compare_digest(x_api_key, expected)):
        raise HTTPException(status_code=401, detail="Kunci internal tidak valid")

class RecoRequest(BaseModel):
    jumlah_orang: int = Field(gt=0, le=1000)
    jenis_acara: str = ""
    preferensi_rasa: str = ""   # JANGAN kirim nama/nomor pelanggan ke sini
    kadar_gula: Optional[Literal["normal", "kurang_manis", "tanpa_gula_tambahan"]] = None

@app.post("/api/recommend-variant")
def recommend_variant(req: RecoRequest, _auth=Depends(verify_internal_key)):
    return recommend(req.jumlah_orang, req.jenis_acara, req.preferensi_rasa,
                     kadar_gula=req.kadar_gula, tag_extractor=EXTRACTOR)


# ---------- Pemeriksaan pesanan ganda / tidak wajar (lokal, tanpa layanan AI) ----------
# Bagian ini opsional: kalau order_checker.py tidak ada, endpoint rekomendasi varian tetap jalan.
try:
    from datetime import datetime
    from typing import List
    from order_checker import Order, analyze

    class OrderIn(BaseModel):
        id: str
        name: str
        phone: str
        created_at: datetime
        items: dict  # {"mangga": 2, "alpukat": 1}

    @app.post("/api/check-orders")
    def check_orders(orders: List[OrderIn]):
        """Kembalikan penanda pesanan ganda & tidak wajar. Hanya peringatan, tidak ada pesanan yang dihapus."""
        return analyze([Order(o.id, o.name, o.phone, o.created_at.replace(tzinfo=None), o.items) for o in orders])
except ImportError:  # order_checker.py belum ada di folder
    pass
