// Nilai awal state aplikasi dan status pesanan.

export const STATUSES = ['Baru', 'Diproses', 'Selesai', 'Dibatalkan'];

export const DEFAULT_BOOTH = { open: false, name: '', address: '', lat: null, lng: null, mapsUrl: '', openTime: '', closeTime: '', note: '', updatedAt: null };
export const DEFAULT_INFO = { bulkMin: 'Minimal 20 botol', area: '', schedule: '' };
