// Ringkasan keranjang mengambang di bawah layar.
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { money } from '@/lib/format';
import { navigate } from '@/router/router';
import { useCart } from '@/store';

export function CartBar({ path }) {
  const { count, total } = useCart();
  if (!count || path === ROUTES.order || path === ROUTES.confirm) return null;
  return (
    <>
      <div className="cartBarSpace" aria-hidden="true" />
      <button className="cartBar" onClick={() => navigate(ROUTES.order)} aria-label={`Lanjut ke formulir pesanan: ${count} botol, ${money(total)}`}>
        <ShoppingBag size={18} /> <b>{count} botol</b> · {money(total)} <ArrowRight size={16} />
      </button>
    </>
  );
}
