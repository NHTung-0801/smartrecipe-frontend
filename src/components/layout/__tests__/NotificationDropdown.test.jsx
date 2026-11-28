import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import NotificationDropdown from '../NotificationDropdown';
import useAuthStore from '../../../store/useAuthStore';
import { notificationService } from '../../../services/notificationService';

vi.mock('../../../services/notificationService', () => ({
  notificationService: {
    getUnreadCount: vi.fn(),
    getNotifications: vi.fn(),
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  },
}));

describe('NotificationDropdown', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      isAuthenticated: true,
      user: { id: 1, username: 'haidang_fit' },
    });
  });

  it('cấu hình polling nhanh (10-15s) và tự động làm mới danh sách khi unreadCount tăng lên', async () => {
    notificationService.getUnreadCount.mockResolvedValueOnce(1).mockResolvedValueOnce(2);
    notificationService.getNotifications
      .mockResolvedValueOnce([
        {
          id: 10,
          message: 'Thông báo 1',
          isRead: false,
          type: 'RECIPE_LIKE',
          createdAt: new Date().toISOString(),
          actor: { id: 2, username: 'giabach_chef', displayName: 'Lâm Gia Bách' },
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 11,
          message: 'Thông báo mới 2',
          isRead: false,
          type: 'RECIPE_LIKE',
          createdAt: new Date().toISOString(),
          actor: { id: 3, username: 'tranvanba', displayName: 'Trần Văn Ba' },
        },
        {
          id: 10,
          message: 'Thông báo 1',
          isRead: false,
          type: 'RECIPE_LIKE',
          createdAt: new Date().toISOString(),
          actor: { id: 2, username: 'giabach_chef', displayName: 'Lâm Gia Bách' },
        },
      ]);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <NotificationDropdown />
        </MemoryRouter>
      </QueryClientProvider>
    );

    // Chờ badge hiển thị 1 và kiểm tra interval <= 15000ms
    expect(await screen.findByText('1')).toBeInTheDocument();
    const unreadQuery = queryClient.getQueryCache().find({ queryKey: ['notifications-unread-count'] });
    expect(unreadQuery?.options?.refetchInterval).toBeGreaterThanOrEqual(10000);
    expect(unreadQuery?.options?.refetchInterval).toBeLessThanOrEqual(15000);
    expect(unreadQuery?.options?.staleTime).toBe(0);

    // Mở chuông -> tải danh sách lần 1
    await userEvent.click(screen.getByRole('button', { name: /Thông báo/i }));
    expect(await screen.findByText('Thông báo 1')).toBeInTheDocument();
    expect(notificationService.getNotifications).toHaveBeenCalledTimes(1);

    // Giả lập poll/focus lần sau thấy unreadCount tăng từ 1 -> 2: notifications-list phải tự động refresh
    await queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });

    await waitFor(() => {
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('Thông báo mới 2')).toBeInTheDocument();
    });
    expect(notificationService.getNotifications).toHaveBeenCalledTimes(2);
  });
});
