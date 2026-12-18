"""
API AI Just Friends (A26-CS235)

Endpoint:
  GET  /health                 cek layanan
  POST /rekomendasi-paket      publik, dipanggil dari website (rekomendasi paket bulk order + penjelasan opsional)
  POST /periksa-pesanan        internal, dipanggil backend setelah pesanan tersimpan
  POST /periksa-semua          internal, untuk halaman rekap admin

Modul yang dipakai (dihasilkan dari notebook, letakkan di folder yang sama dengan file ini):
  bulk_recommender.py, penjelasan_paket.py, pendeteksi_pesanan.py

Variabel lingkungan:
  GEMINI_API_KEY        (opsional) jika kosong, penjelasan memakai template
  GEMINI_MODEL          (opsional) nama model Gemini yang tersedia di akun
  LLM_TIMEOUT_DETIK     (opsional, default 8)
  LLM_MAKS_PER_IP       (opsional, default 5)  batas panggilan LLM per IP per menit
  LLM_MAKS_GLOBAL       (opsional, default 12) batas panggilan LLM total per menit (melindungi kuota gratis)
  INTERNAL_API_KEY      kunci untuk endpoint internal (header X-API-Key). WAJIB diisi di produksi.
  CORS_ORIGINS          (opsional) daftar origin website, dipisah koma

Catatan privasi: isi permintaan (nama, nomor WhatsApp) tidak dicatat ke log dan tidak dikirim ke LLM.
"""
import logging
import concurrent.futures
import os
import secrets
import time
from collections import defaultdict, deque
from datetime import datetime
from typing import Annotated, List, Optional, Union

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.security.api_key import APIKeyHeader
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, StringConstraints

from bulk_recommender import recommend_package
from pendeteksi_pesanan import periksa_pesanan_aman, periksa_semua
from penjelasan_paket import jelaskan_paket

log = logging.getLogger("justfriends.api")

app = FastAPI(title="Just Friends AI API", version="0.1.0")

_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
if _origins:
    app.add_middleware(CORSMiddleware, allow_origins=_origins, allow_methods=["GET", "POST"], allow_headers=["Content-Type", "X-API-Key"])


# ---------------------------------------------------------------------
# Pembatas laju untuk panggilan LLM (melindungi kuota tier gratis)
# ---------------------------------------------------------------------
class BatasLaju:
    def __init__(self, maks, jendela_detik=60):
        self.maks, self.jendela = maks, jendela_detik
        self._d = defaultdict(deque)

    def izinkan(self, kunci):
        now = time.monotonic()
        q = self._d[kunci]
        while q and now - q[0] > self.jendela:
            q.popleft()
        if len(q) >= self.maks:
            return False
        q.append(now)
        return True


limiter_ip = BatasLaju(int(os.getenv("LLM_MAKS_PER_IP", "5")))
limiter_global = BatasLaju(int(os.getenv("LLM_MAKS_GLOBAL", "12")))

_llm_fn = None
_llm_executor = concurrent.futures.ThreadPoolExecutor(max_workers=4)


def _ambil_llm_fn():
    """Buat fungsi prompt -> teks untuk Gemini. Kembalikan None jika tidak tersedia."""
    global _llm_fn
    if _llm_fn is not None:
        return _llm_fn
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None
    model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    timeout_s = float(os.getenv("LLM_TIMEOUT_DETIK", "8"))
    try:
        from google import genai
        # Jangan pakai HttpOptions(timeout=...): SDK mengubahnya menjadi header X-Server-Timeout
        # yang bisa ditolak Gemini API dengan 400 INVALID_ARGUMENT. Batas waktu dipasang sendiri di bawah.
        client = genai.Client(api_key=api_key)
    except Exception as e:
        log.warning("LLM tidak dapat diinisialisasi (%s)", type(e).__name__)
        return None

    def _call(prompt):
        fut = _llm_executor.submit(client.models.generate_content, model=model, contents=prompt)
        try:
            resp = fut.result(timeout=timeout_s)
        except concurrent.futures.TimeoutError:
            raise TimeoutError(f"LLM melewati batas {timeout_s:g} detik")
        return (resp.text or "").strip()

    _llm_fn = _call
    return _llm_fn


# ---------------------------------------------------------------------
# Skema data
# ---------------------------------------------------------------------
Teks40 = Annotated[str, StringConstraints(max_length=40)]


class RekomendasiRequest(BaseModel):
    jumlah_tamu: int = Field(gt=0, le=100_000)
    jenis_acara: str = Field(default="lainnya", max_length=50)
    budget: float = Field(gt=0, le=10_000_000_000)
    preferensi: List[Teks40] = Field(default_factory=list, max_length=10)
    dengan_penjelasan: bool = False


class Pesanan(BaseModel):
    id: str = Field(max_length=64)
    nama: str = Field(default="", max_length=100)
    nomor_wa: str = Field(default="", max_length=30)
    varian: Union[str, List[str]] = ""
    jumlah: Union[int, float, None] = None   # jumlah tidak valid sengaja diterima agar bisa ditandai, bukan ditolak
    peruntukan: str = Field(default="", max_length=100)
    catatan: str = Field(default="", max_length=500)
    waktu: Union[datetime, str]


class PeriksaPesananRequest(BaseModel):
    pesanan: Pesanan
    pembanding: List[Pesanan] = Field(default_factory=list, max_length=1000)


class PeriksaSemuaRequest(BaseModel):
    pesanan: List[Pesanan] = Field(max_length=2000)


API_KEY_HEADER = APIKeyHeader(name="X-API-Key", auto_error=False)

def butuh_kunci_internal(x_api_key: Optional[str] = Depends(API_KEY_HEADER)):
    kunci = os.getenv("INTERNAL_API_KEY", "")
    if not kunci:
        return  # mode pengembangan; di produksi INTERNAL_API_KEY wajib diisi
    if not x_api_key or not secrets.compare_digest(x_api_key, kunci):
        raise HTTPException(status_code=401, detail="Kunci internal tidak valid")


def _jumlah_valid(j):
    return isinstance(j, (int, float)) and not isinstance(j, bool) and j > 0


def _waktu_valid(w):
    if isinstance(w, datetime):
        return True
    try:
        datetime.fromisoformat(str(w))
        return True
    except ValueError:
        return False


# ---------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------
@app.get("/health")
def health():
    return {"status": "ok", "llm_dikonfigurasi": bool(os.getenv("GEMINI_API_KEY", "").strip())}


@app.post("/rekomendasi-paket", dependencies=[Depends(butuh_kunci_internal)])
def rekomendasi_paket(req: RekomendasiRequest, request: Request):
    budget = int(req.budget) if float(req.budget).is_integer() else req.budget
    try:
        hasil = recommend_package(req.jumlah_tamu, req.jenis_acara, budget, req.preferensi)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    if req.dengan_penjelasan:
        llm_fn = _ambil_llm_fn()
        alasan_lewati = None
        if llm_fn is not None:
            ip = request.client.host if request.client else "tidak-diketahui"
            if not (limiter_ip.izinkan(ip) and limiter_global.izinkan("global")):
                llm_fn, alasan_lewati = None, "batas pemanggilan LLM tercapai"
        penjelasan = jelaskan_paket(hasil, llm_fn=llm_fn)
        if alasan_lewati:
            penjelasan["alasan_fallback"] = alasan_lewati
        hasil["penjelasan"] = penjelasan
    return hasil


@app.post("/periksa-pesanan", dependencies=[Depends(butuh_kunci_internal)])
def periksa_pesanan_endpoint(req: PeriksaPesananRequest):
    order = req.pesanan.model_dump()
    lama = [p.model_dump() for p in req.pembanding]
    jumlah_lama = [p["jumlah"] for p in lama if _jumlah_valid(p["jumlah"])]
    return periksa_pesanan_aman(order, lama, jumlah_lama)


@app.post("/periksa-semua", dependencies=[Depends(butuh_kunci_internal)])
def periksa_semua_endpoint(req: PeriksaSemuaRequest):
    data = [p.model_dump() for p in req.pesanan]
    baik = [d for d in data if _waktu_valid(d["waktu"])]
    rusak = [d for d in data if not _waktu_valid(d["waktu"])]
    hasil = periksa_semua(baik) if baik else []
    for d in rusak:
        hasil.append({"order_id": d["id"], "perlu_ditinjau": False, "flag": [], "label": [], "alasan": [],
                      "order_terkait": [], "error": "format waktu tidak valid, tidak diperiksa"})
    return {"hasil": hasil, "jumlah_ditandai": sum(1 for h in hasil if h["perlu_ditinjau"])}