/**
 * Tổng hợp số lượng nguyên liệu từ dữ liệu trả về của pantryService.getPantry().
 * Chỉ tính các lô CÒN HẠN vào availableMap; các lô ĐÃ HẾT HẠN được tách riêng vào expiredMap
 * để giao diện cảnh báo người dùng thay vì tính nhầm là nguyên liệu sẵn sàng nấu.
 */
export function buildPantryAvailability(pantryData) {
  const availableMap = {};
  const unitMap = {};
  const expiredMap = {};

  if (!pantryData || typeof pantryData !== 'object') {
    return { availableMap, unitMap, expiredMap };
  }

  Object.values(pantryData)
    .flat()
    .forEach((pi) => {
      if (!pi || !pi.ingredient || !pi.ingredient.id) return;
      const ingredientId = pi.ingredient.id;
      const qty = Number(pi.quantityAvailable || 0);
      unitMap[ingredientId] = pi.ingredient.baseUnit || '';

      const isExpired =
        pi.status === 'EXPIRED' ||
        (pi.daysUntilExpiry != null && Number(pi.daysUntilExpiry) < 0);

      if (isExpired) {
        expiredMap[ingredientId] = (expiredMap[ingredientId] || 0) + qty;
      } else {
        availableMap[ingredientId] = (availableMap[ingredientId] || 0) + qty;
      }
    });

  return { availableMap, unitMap, expiredMap };
}
