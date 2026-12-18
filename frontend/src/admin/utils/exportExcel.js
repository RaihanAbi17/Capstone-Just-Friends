// Ekspor rekap pesanan ke Excel dengan format yang ramah Excel Indonesia.
import { sumBottles } from '@/lib/format';

function buildReport(rows, menu) {
  const productColumns = menu.map(p => p.name);
  const head = ['ID Pesanan', 'Nama Pelanggan', 'Nomor WhatsApp', 'Tanggal Masuk', 'Tanggal Pesanan', 'Keperluan', 'Lokasi Pengantaran', ...productColumns, 'Jumlah Botol', 'Total (Rp)', 'Status', 'Catatan'];
  const dateOnly = value => {
    if (!value) return '';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? String(value) : new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(d);
  };
  const body = rows.map(o => [
    o.id, o.name, String(o.phone ?? ''), dateOnly(o.createdAt), dateOnly(o.date), o.purpose, o.location,
    ...menu.map(p => Number(o.items?.[p.id] || 0)),
    sumBottles(o.items), Number(o.total || 0), o.status, o.note || ''
  ]);
  return { head, body };
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportOrdersExcel(rows, menu) {
  const { head, body } = buildReport(rows, menu);
  const escapeHtml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const phoneIndex = 2;
  const moneyIndex = head.length - 3;
  const renderCell = (value, index, isHeader = false) => {
    const style = isHeader
      ? 'background:#237f43;color:#ffffff;font-weight:bold;text-align:center;'
      : `background:#ffffff;color:#24352a;${index === moneyIndex ? 'mso-number-format:"\\Rp" #,##0; text-align:right;' : ''}${index === phoneIndex ? 'mso-number-format:"\\@";' : ''}`;
    return `<td style="${style}"${!isHeader && index === phoneIndex ? ' x:str' : ''}><span>${escapeHtml(value)}</span></td>`;
  };
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{font-family:Calibri,Arial,sans-serif;color:#24352a}h2{color:#176b38;margin-bottom:4px}p{color:#65756b;font-size:10pt}
    table{border-collapse:collapse;border:1px solid #b8c9bd;font-size:10pt}td{border:1px solid #cbd8ce;padding:7px 9px;vertical-align:middle;white-space:nowrap}
    tr:nth-child(even) td{background:#f1f7f2} .note{font-size:9pt;color:#65756b}
  </style></head><body><h2>REKAP PESANAN JUST FRIENDS</h2><p>Dicetak: ${escapeHtml(new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date()))} · Total pesanan: ${rows.length}</p>
  <table><thead><tr>${head.map((v, i) => renderCell(v, i, true)).join('')}</tr></thead><tbody>${body.map(row => `<tr>${row.map((v, i) => renderCell(v, i)).join('')}</tr>`).join('')}</tbody></table>
  <p class="note">Nomor WhatsApp disimpan sebagai teks agar tidak berubah menjadi notasi ilmiah.</p></body></html>`;
  downloadBlob(new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8;' }), 'Rekap-Pesanan-Just-Friends.xls');
}
