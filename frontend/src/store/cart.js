// Keranjang belanja pelanggan.
import { setState, useStore } from './store';
import { useMenu } from './menu';

export function useCart() {
  const { cart } = useStore();
  const menu = useMenu();
  const lines = menu.filter(p => p.available && cart[p.id] > 0).map(p => ({ p, n: cart[p.id], sub: p.price * cart[p.id] }));
  return {
    cart, lines,
    count: lines.reduce((a, l) => a + l.n, 0),
    total: lines.reduce((a, l) => a + l.sub, 0)
  };
}

export const setQty = (id, n) => setState(s => ({ cart: { ...s.cart, [id]: Math.max(0, Math.min(999, n)) } }));
export const addQty = (id, d) => setState(s => ({ cart: { ...s.cart, [id]: Math.max(0, Math.min(999, (s.cart[id] || 0) + d)) } }));
export const setCart = cart => setState({ cart });
