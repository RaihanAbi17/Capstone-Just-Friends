// Katalog menu dan pilihan yang dipakai formulir.

export const TASTES = ['Creamy', 'Manis', 'Segar', 'Asam', 'Ringan'];
export const EVENTS = ['Arisan', 'Rapat kantor', 'Ulang tahun', 'Acara kampus', 'Lainnya'];
export const PURPOSES = ['Konsumsi pribadi', 'Ulang tahun', 'Arisan', 'Rapat kantor', 'Acara kampus', 'Lainnya'];

export const PRODUCTS = [
  { id: 'mangga', name: 'Jus Mangga', price: 11000, img: '/assets/mangga.webp', tags: ['Manis', 'Segar'], best: true, available: true,
    desc: 'Manis legit dan wangi. Favorit pelanggan Just Friends.', badge: 'Terfavorit', accent: '#ffb21d' },
  { id: 'pinky-mango', name: 'Pinky Mango', price: 15000, img: '/assets/pinky-mango.webp', tags: ['Manis', 'Creamy', 'Segar'], available: true,
    desc: 'Rasanya melayang kayak di awan! Manisnya mangga ditambah susu strawberry, bikin hati meluluh, sweet, dan melting.', badge: 'Baru', accent: '#f48fb1' },
  { id: 'alpukat', name: 'Jus Alpukat', price: 13000, img: '/assets/alpukat.webp', tags: ['Creamy', 'Ringan'], available: true,
    desc: 'Lembut, creamy, dan mengenyangkan.', accent: '#8bc34a' },
  { id: 'avocado-choco-melt', name: 'Avocado Choco Melt', price: 15000, img: '/assets/avocado-choco-melt.webp', tags: ['Creamy', 'Manis'], available: true,
    desc: 'Perpaduan sweet chocolate dengan avocado creamy yang rasanya bener-bener bisa melt di mulut. Disajikan dingin dan pastinya fresh banget!',
    badge: 'Baru', accent: '#8a5a3c', art: ['#9cc24f', '#5a3825'] },
  { id: 'jambu', name: 'Jus Jambu', price: 11000, img: '/assets/jambu.webp', tags: ['Segar', 'Asam', 'Manis'], available: true,
    desc: 'Segar, manis-asam, dan kaya vitamin C.', accent: '#f06292' },
  { id: 'buah-naga', name: 'Jus Buah Naga', price: 11000, img: '/assets/buah-naga.webp', tags: ['Manis', 'Segar'], available: true,
    desc: 'Manis lembut, cocok untuk penyegar.', accent: '#cf3f86' },
  { id: 'melon', name: 'Jus Melon', price: 11000, img: '/assets/melon.webp', tags: ['Ringan', 'Segar'], available: true,
    desc: 'Ringan dan adem untuk siang hari.', accent: '#a9d37c' },
  { id: 'mix', name: 'Jus Mix', price: 15000, img: '/assets/mix.webp', tags: ['Manis', 'Segar', 'Creamy'], available: true,
    desc: 'Racikan beberapa buah, penuh variasi.', accent: '#6ab0d8' }
];
