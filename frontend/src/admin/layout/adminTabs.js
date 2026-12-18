// Menu samping dashboard admin. id = segmen rute (#/admin/<id>), harus ada di ADMIN_TABS.
import { LayoutDashboard, ClipboardList, Copy, BarChart3, MapPin, Settings2 } from 'lucide-react';

export const TABS = [
  { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'pesanan', label: 'Rekap Pesanan', icon: ClipboardList },
  { id: 'ganda', label: 'Pesanan Ganda', icon: Copy },
  { id: 'bulanan', label: 'Rekap Bulanan', icon: BarChart3 },
  { id: 'stan', label: 'Lokasi Stan', icon: MapPin },
  { id: 'menu', label: 'Menu & Info', icon: Settings2 }
];
