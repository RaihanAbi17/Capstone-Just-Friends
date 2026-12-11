const { ok } = require('../middleware');
const { getDuplicateGroups } = require('../services/duplicate.service');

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

module.exports = { listDuplicates };
