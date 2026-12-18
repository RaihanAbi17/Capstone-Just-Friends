const { ok } = require('../middleware');
const { getDuplicateGroups } = require('../services/duplicate.service');
const aiService = require('../services/ai.service');

async function listDuplicates(req, res) {
  const rows = await getDuplicateGroups();
  const groups = rows.map(group => ({
    phone: group.phone,
    orderCount: group.order_count,
    total: group.total_amount,
    bottles: (group.orders || []).reduce((sum, order) => sum + Object.values(order.items || {}).reduce((count, quantity) => count + Number(quantity || 0), 0), 0),
    lastOrder: group.last_order,
    orders: group.orders,
  }));
  return ok(res, { groups, totalGroups: groups.length });
}

async function analyzeOrdersWithAI(req, res) {
  const db = require('../db');
  const result = await db.query(`
    SELECT o.code AS id, o.customer_name AS name, o.phone,
           o.created_at AS created_at,
           COALESCE(json_object_agg(oi.product_id, oi.quantity)
             FILTER (WHERE oi.product_id IS NOT NULL), '{}'::json) AS items
      FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.status <> 'Dibatalkan'
     GROUP BY o.id ORDER BY o.created_at ASC LIMIT 2000`);
  const orders = result.rows.map(o => ({
    id: o.id, name: o.name || '', phone: o.phone || '',
    created_at: new Date(o.created_at).toISOString(),
    items: Object.fromEntries(Object.entries(o.items || {}).map(([id, qty]) => [id, Number(qty)])),
  }));
  const analyzed = await aiService.checkAllOrders(orders);
  return ok(res, { ...analyzed, analyzedOrders: orders.length, engine: 'capstone-ai-order-checker' });
}

module.exports = { listDuplicates, analyzeOrdersWithAI };
