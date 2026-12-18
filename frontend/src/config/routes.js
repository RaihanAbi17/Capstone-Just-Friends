// Daftar rute (hash routing). Pakai konstanta ini, jangan tulis string rute manual.
export const ROUTES = {
  home: '/',
  menu: '/menu',
  bulk: '/bulk',
  booth: '/stan',
  order: '/order',
  confirm: '/konfirmasi',
  admin: '/admin'
};

// Tab dashboard admin: #/admin/<id>
export const ADMIN_TABS = ['ringkasan', 'pesanan', 'ganda', 'bulanan', 'stan', 'menu'];
export const ADMIN_DEFAULT_TAB = 'ringkasan';
export const adminPath = tab => `${ROUTES.admin}/${tab}`;
