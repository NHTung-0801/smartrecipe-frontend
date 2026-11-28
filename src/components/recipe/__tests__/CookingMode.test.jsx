import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CookingMode from '../CookingMode';

vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

describe('CookingMode mini timer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.alert = vi.fn();
  });

  it('mở bộ hẹn giờ đếm ngược mini thay vì gọi alert() khi bấm nút đồng hồ', async () => {
    const queryClient = new QueryClient();
    const recipe = {
      id: 1,
      title: 'Cá hồi áp chảo',
      cookTime: 12,
      steps: [{ stepNumber: 1, title: 'Áp chảo', instruction: 'Áp chảo mặt da 4 phút.' }],
    };

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CookingMode recipe={recipe} onClose={vi.fn()} isPractice={true} />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: /Hẹn giờ nấu ăn/i }));

    expect(window.alert).not.toHaveBeenCalled();
    expect(screen.getByText('Hẹn giờ nấu ăn')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '3 phút' }));
    expect(screen.getAllByText('03:00').length).toBeGreaterThanOrEqual(1);
  });
});
