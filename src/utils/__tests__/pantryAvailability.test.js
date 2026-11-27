import { describe, expect, it } from 'vitest';
import { buildPantryAvailability } from '../pantryAvailability';

const item = (ingredientId, quantityAvailable, extra = {}) => ({
  ingredient: { id: ingredientId, baseUnit: 'g' },
  quantityAvailable,
  status: 'FRESH',
  ...extra,
});

describe('buildPantryAvailability', () => {
  it('chỉ cộng số lượng nguyên liệu còn hạn vào availableMap', () => {
    const { availableMap } = buildPantryAvailability({
      'Thịt': [
        item(5, 300),
        item(5, 200, { status: 'EXPIRING_SOON', daysUntilExpiry: 2 }),
      ],
    });

    expect(availableMap[5]).toBe(500);
  });

  it('không tính nguyên liệu đã hết hạn vào availableMap mà ghi riêng vào expiredMap', () => {
    const { availableMap, expiredMap } = buildPantryAvailability({
      'Thịt': [
        item(5, 150, { status: 'EXPIRED', daysUntilExpiry: -2 }),
        item(6, 100),
      ],
    });

    expect(availableMap[5]).toBeUndefined();
    expect(expiredMap[5]).toBe(150);
    expect(availableMap[6]).toBe(100);
    expect(expiredMap[6]).toBeUndefined();
  });

  it('coi daysUntilExpiry âm là hết hạn dù thiếu trường status', () => {
    const { availableMap, expiredMap } = buildPantryAvailability({
      'Rau': [{ ingredient: { id: 9, baseUnit: 'g' }, quantityAvailable: 80, daysUntilExpiry: -1 }],
    });

    expect(availableMap[9]).toBeUndefined();
    expect(expiredMap[9]).toBe(80);
  });

  it('trả về map rỗng khi tủ trống hoặc chưa có dữ liệu', () => {
    expect(buildPantryAvailability(null)).toEqual({ availableMap: {}, unitMap: {}, expiredMap: {} });
    expect(buildPantryAvailability({})).toEqual({ availableMap: {}, unitMap: {}, expiredMap: {} });
  });

  it('ghi nhận đơn vị gốc của nguyên liệu vào unitMap', () => {
    const { unitMap } = buildPantryAvailability({
      'Gia vị': [{ ingredient: { id: 3, baseUnit: 'ml' }, quantityAvailable: 50, status: 'FRESH' }],
    });

    expect(unitMap[3]).toBe('ml');
  });
});
