import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { aiService } from '../../services/aiService';
import { pantryService } from '../../services/pantryService';
import AiSuggestionPage from '../AiSuggestionPage';

vi.mock('../../services/aiService', () => ({
  aiService: {
    getRemaining: vi.fn(),
    suggestFromInput: vi.fn(),
    suggestFromPantry: vi.fn(),
    getHistory: vi.fn(),
    saveAiRecipe: vi.fn(),
  },
}));
vi.mock('../../services/pantryService', () => ({
  pantryService: { getExpiringSoon: vi.fn().mockResolvedValue({ data: [] }) },
}));

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter><AiSuggestionPage /></MemoryRouter>
    </QueryClientProvider>
  );
}

describe('AiSuggestionPage input nguyên liệu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pantryService.getExpiringSoon.mockResolvedValue({ data: [] });
    aiService.getRemaining.mockResolvedValue({ data: { remaining: 10, dailyLimit: 10 } });
    aiService.suggestFromInput.mockResolvedValue({ data: { title: 'Món gợi ý', ingredients: [], steps: [] } });
  });

  it('giữ tên nhiều từ thành một nguyên liệu', async () => {
    renderPage();
    await userEvent.type(screen.getByRole('textbox'), 'thịt bò{enter}');

    await waitFor(() => expect(aiService.suggestFromInput).toHaveBeenCalledWith(['thịt bò']));
  });

  it('tách bằng dấu phẩy và loại nguyên liệu trùng', async () => {
    renderPage();
    await userEvent.type(screen.getByRole('textbox'), 'thịt bò, cà chua, Thịt Bò{enter}');

    await waitFor(() => expect(aiService.suggestFromInput).toHaveBeenCalledWith(['thịt bò', 'cà chua']));
  });

  it('báo đang xử lý khi một yêu cầu AI khác của cùng người dùng còn chạy', async () => {
    aiService.suggestFromInput.mockRejectedValue({
      response: { status: 409, data: { message: 'Một gợi ý AI của bạn đang xử lý.' } },
    });
    renderPage();
    await userEvent.type(screen.getByRole('textbox'), 'thịt bò{enter}');

    expect(await screen.findByText('Đang xử lý gợi ý')).toBeInTheDocument();
    expect(screen.getByText('Một gợi ý AI của bạn đang xử lý.')).toBeInTheDocument();
  });

  it('hiển thị đúng tên nguyên liệu sắp hết hạn từ cấu trúc PantryResponse (item.ingredient.name)', async () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    pantryService.getExpiringSoon.mockResolvedValue({
      data: [
        {
          id: 101,
          ingredient: { id: 10, name: 'Cải ngọt', baseUnit: 'g' },
          expiryDate: tomorrow,
        },
      ],
    });
    aiService.suggestFromPantry.mockResolvedValue({
      data: { logId: 88, title: 'Canh cải ngọt thịt bằm', ingredients: [], steps: [] },
    });

    renderPage();

    expect(await screen.findByText(/Cải ngọt – Còn/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Magic Suggest/i }));

    expect(await screen.findByText(/Cải ngọt\.\.\./i)).toBeInTheDocument();
  });
});
