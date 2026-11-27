import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import PantryPage from '../PantryPage';
import { pantryService } from '../../services/pantryService';

vi.mock('../../services/pantryService', () => ({
  pantryService: {
    getPantry: vi.fn(),
    getSummary: vi.fn(),
    addOrUpdateItem: vi.fn(),
    updateItem: vi.fn(),
    removeItem: vi.fn(),
    deleteAllExpired: vi.fn(),
  },
}));

vi.mock('../../services/groceryService', () => ({
  groceryService: {
    generateFromPantry: vi.fn(),
  },
}));

describe('PantryPage - Header action buttons', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pantryService.getPantry.mockResolvedValue({ data: {} });
    pantryService.getSummary.mockResolvedValue({
      data: { totalItems: 0, expiringSoonCount: 0, expiredCount: 0, lowStockCount: 0 },
    });
  });

  it('hiển thị nút Lên danh sách đi chợ và Thêm nguyên liệu với nhãn truy cập đầy đủ và class thu gọn', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <PantryPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    const generateBtn = await screen.findByRole('button', { name: /Lên danh sách đi chợ/i });
    const addBtn = screen.getByRole('button', { name: /Thêm nguyên liệu/i });

    expect(generateBtn.className).toContain('expandableBtn');
    expect(addBtn.className).toContain('expandableBtn');
  });

  it('CSS của PantryPage giữ .expandableBtn thu gọn 44px, tiêu đề 1 dòng cố định và ẩn 2 nút còn lại khi hover', () => {
    const cssPath = path.resolve(process.cwd(), 'src/styles/pages/PantryPage.module.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    expect(css).not.toContain('max-width: none !important');
    expect(css).toMatch(/\.expandableBtn\s*\{[^}]*max-width:\s*44px/);
    expect(css).toMatch(/\.gradientTitle\s*\{[^}]*white-space:\s*nowrap/);
    expect(css).toContain('.headerActions:has(.expandableBtn:hover, .expandableBtn:focus-visible) button:not(:hover):not(:focus-visible)');
  });
});
