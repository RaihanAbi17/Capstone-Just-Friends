// Normalisasi dan validasi nomor WhatsApp Indonesia.

export const normPhone = s => String(s).replace(/\D/g, '').replace(/^62/, '0');
export const validPhone = s => /^08\d{8,12}$/.test(normPhone(s));
