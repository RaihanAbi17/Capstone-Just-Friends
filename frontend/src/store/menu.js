// Menu database (API) dengan fallback katalog statis saat API belum dapat diakses.
import { PRODUCTS } from '@/data/products';
import { useStore } from './store';
export function useMenu() {
  const { overrides, apiProducts } = useStore();
  const base = apiProducts?.length ? apiProducts : PRODUCTS;
  return base.map(p => ({ ...p, ...(overrides[p.id] || {}) }));
}
