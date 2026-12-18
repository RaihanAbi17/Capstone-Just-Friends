async function getDuplicateGroups() {
  const db = require('../db');
  const result = await db.query(`
    SELECT
      o.phone,
      COUNT(DISTINCT o.id)::int AS order_count,
      COALESCE(SUM(o.total_amount), 0)::int AS total_amount,
      MAX(o.created_at) AS last_order,
      json_agg(
        json_build_object(
          'id', o.code,
          'name', o.customer_name,
          'phone', o.phone,
          'total', o.total_amount,
          'status', o.status,
          'createdAt', o.created_at,
          'items', COALESCE(items.item_map, '{}'::json)
        ) ORDER BY o.created_at DESC
      ) AS orders
    FROM orders o
    LEFT JOIN LATERAL (
      SELECT json_object_agg(oi.product_id, oi.quantity) AS item_map
      FROM order_items oi WHERE oi.order_id = o.id
    ) items ON TRUE
    WHERE o.status <> 'Dibatalkan'
      AND o.flag_dismissed = FALSE
    GROUP BY o.phone
    HAVING COUNT(DISTINCT o.id) >= 2
    ORDER BY MAX(o.created_at) DESC
  `);
  return result.rows;
}

module.exports = { getDuplicateGroups };
