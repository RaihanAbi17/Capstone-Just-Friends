"""
Penjelasan Paket Bulk Order - Just Friends (A26-CS235)
- Keputusan paket (varian, jumlah, harga) tetap dari aturan di bulk_recommender.py.
- LLM HANYA menulis kalimat penjelasan, tidak menentukan varian, jumlah, atau harga.
- Data ke LLM dibatasi: jumlah tamu, jenis acara, budget, tag rasa yang dikenal, isi paket.
  Nama, nomor WhatsApp, dan teks bebas pelanggan TIDAK dikirim.
- Jika LLM tidak tersedia/error/gagal validasi, otomatis memakai penjelasan template.
"""
import json
import logging
import re

from bulk_recommender import MENU, rp

MODEL_DEFAULT = "gemini-3.5-flash-lite"  # ganti sesuai model yang tersedia di akunmu
TAG_RASA_DIKENAL = {t for d in MENU.values() for t in d["rasa"]}


# 1) Payload aman untuk LLM
def bangun_payload(hasil):
    i = hasil["input"]
    prefs = [p for p in i["preferensi"] if p in TAG_RASA_DIKENAL]  # saring teks bebas
    return {
        "jumlah_tamu": i["jumlah_tamu"],
        "jenis_acara": i["jenis_acara"],
        "budget_teks": rp(i["budget"]),
        "preferensi_rasa": prefs,
        "paket": [{"varian": p["varian"], "jumlah": p["jumlah"], "subtotal_teks": rp(p["subtotal"])} for p in hasil["paket"]],
        "total_botol": hasil["total_botol"],
        "total_harga_teks": rp(hasil["total_harga"]),
        "sisa_budget_teks": rp(hasil["sisa_budget"]) if hasil["dalam_budget"] else None,
        "dalam_budget": hasil["dalam_budget"],
    }


def bangun_prompt(hasil):
    payload = bangun_payload(hasil)
    return (
        'Kamu adalah asisten UMKM jus buah "Just Friends". Tulis penjelasan singkat '
        "(2 sampai 3 kalimat, bahasa Indonesia yang ramah dan sopan) untuk calon pelanggan "
        "tentang paket rekomendasi berikut.\n"
        "Aturan:\n"
        "- Hanya gunakan varian dan angka yang ada pada data. Jangan menambah varian, harga, diskon, bonus, atau janji.\n"
        "- Salin nominal rupiah persis seperti pada kolom berakhiran _teks. Jangan menulis persen atau singkatan seperti 'rb'.\n"
        "- Jika dalam_budget bernilai false, jelaskan dengan sopan bahwa budget belum cukup dan sebutkan total_harga_teks sebagai perkiraan minimal.\n"
        "- Jangan menyapa dengan nama dan jangan meminta data pribadi.\n\n"
        "Data (JSON):\n" + json.dumps(payload, ensure_ascii=False)
    )


# 2) Penjelasan template (fallback, selalu tersedia)
def penjelasan_template(hasil):
    i = hasil["input"]
    daftar = ", ".join(f"{p['varian']} {p['jumlah']} botol" for p in hasil["paket"])
    teks = (
        f"Untuk {i['jumlah_tamu']} tamu pada acara {i['jenis_acara']}, kami sarankan {hasil['total_botol']} botol "
        f"dengan komposisi {daftar}."
    )
    if i["preferensi"]:
        teks += f" Komposisi ini mempertimbangkan preferensi rasa {', '.join(i['preferensi'])}."
    if hasil["dalam_budget"]:
        teks += f" Total {rp(hasil['total_harga'])}, masih dalam budget {rp(i['budget'])} (sisa {rp(hasil['sisa_budget'])})."
    else:
        teks += (
            f" Budget {rp(i['budget'])} belum cukup untuk 1 botol per tamu; perkiraan minimal sekitar "
            f"{rp(hasil['total_harga'])}."
        )
    return teks


# 3) Validasi jawaban LLM (cegah angka atau varian karangan)
def _angka_diizinkan(hasil):
    i = hasil["input"]
    ok = {1, i["jumlah_tamu"], int(i["budget"]), hasil["total_botol"], hasil["total_harga"], hasil["sisa_budget"]}
    for p in hasil["paket"]:
        ok.update({p["jumlah"], p["harga_satuan"], p["subtotal"]})
    return ok


def validasi_penjelasan(teks, hasil, maks_karakter=700):
    if not teks or not teks.strip():
        return False, "jawaban LLM kosong"
    if len(teks) > maks_karakter:
        return False, "jawaban LLM terlalu panjang"
    diizinkan = _angka_diizinkan(hasil)
    for token in re.findall(r"\d[\d.,]*", teks):
        digit = re.sub(r"[.,]", "", token)
        if digit and int(digit) not in diizinkan:
            return False, f"ada angka yang tidak ada di data: {token}"
    if "%" in teks:
        return False, "jawaban memuat persen"
    dipilih = {p["varian"].lower() for p in hasil["paket"]}
    for v in MENU:
        if v.lower() in teks.lower() and v.lower() not in dipilih:
            return False, f"menyebut varian yang tidak ada di paket: {v}"
    return True, ""


# 4) Fungsi utama + penyedia LLM (Gemini)
def llm_gemini(api_key, model=MODEL_DEFAULT):
    """Kembalikan fungsi prompt -> teks memakai Gemini API (paket: google-genai)."""
    from google import genai
    client = genai.Client(api_key=api_key)

    def _call(prompt):
        resp = client.models.generate_content(model=model, contents=prompt)
        return (resp.text or "").strip()

    return _call


def jelaskan_paket(hasil, llm_fn=None):
    """llm_fn: fungsi prompt -> teks. Jika None, langsung pakai template.
    Selalu mengembalikan {"teks", "sumber", "alasan_fallback"}; tidak pernah membuat alur pemesanan gagal."""
    fallback = penjelasan_template(hasil)
    if llm_fn is None:
        return {"teks": fallback, "sumber": "template", "alasan_fallback": "LLM tidak diaktifkan"}
    try:
        teks = llm_fn(bangun_prompt(hasil))
    except Exception as e:  # layanan down, kuota habis, API key salah, dll.
        kode = getattr(e, "code", None) or getattr(e, "status_code", None)
        status = getattr(e, "status", None)
        # Detail lengkap hanya ke log server (terminal uvicorn), bukan ke response publik.
        logging.getLogger("uvicorn.error").warning("LLM gagal: %r", e)
        rinci = " ".join(str(x) for x in (kode, status) if x)
        return {"teks": fallback, "sumber": "template",
                "alasan_fallback": f"error layanan LLM ({type(e).__name__}{' ' + rinci if rinci else ''})"}
    ok, alasan = validasi_penjelasan(teks, hasil)
    if not ok:
        return {"teks": fallback, "sumber": "template", "alasan_fallback": alasan}
    return {"teks": teks.strip(), "sumber": "llm", "alasan_fallback": None}