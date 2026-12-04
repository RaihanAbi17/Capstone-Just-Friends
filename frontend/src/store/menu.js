// Menu yang sudah digabung dengan pengaturan admin (harga & ketersediaan).
import { PRODUCTS } from '@/data/products';
import { useStore } from './store';

export function useMenu() {
  const { overrides } = useStore();
  return PRODUCTS.map(p => ({ ...p, ...(overrides[p.id] || {}) }));
}
