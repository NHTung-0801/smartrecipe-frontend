import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { toast } from 'react-toastify';
import NotificationDropdown from '../layout/NotificationDropdown';
import ShareRecipeModal from '../recipe/ShareRecipeModal';
import GenerateListModal from '../grocery/GenerateListModal';
import useAuthStore from '../../store/useAuthStore';
import { notificationService } from '../../services/notificationService';
import { recipeService } from '../../services/recipeService';
import { pantryService } from '../../services/pantryService';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('../../services/notificationService', () => ({
  notificationService: {
    getUnreadCount: vi.fn(),
    getNotifications: vi.fn(),
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  },
}));

vi.mock('../../services/recipeService', () => ({
  recipeService: {
    changeStatus: vi.fn(),
    exportToWord: vi.fn(),
    getMyRecipes: vi.fn(),
    getById: vi.fn(),
  },
}));

vi.mock('../../services/pantryService', () => ({
  pantryService: {
    getPantry: vi.fn(),
  },
}));

vi.mock('../../services/groceryService', () => ({
  groceryService: {
    generateFromRecipe: vi.fn(),
  },
}));

describe('Polish Fixes: NotificationDropdown, ShareRecipeModal, GenerateListModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      isAuthenticated: true,
      user: { id: 1, username: 'admin123', role: 'ADMIN' },
    });
  });

  it('NotificationDropdown điều hướng tới trang cá nhân người theo dõi khi bấm thông báo NEW_FOLLOWER', async () => {
    notificationService.getUnreadCount.mockResolvedValue(1);
    notificationService.getNotifications.mockResolvedValue([
      {
        id: 101,
        type: 'NEW_FOLLOWER',
        message: 'Chef Minh đã bắt đầu theo dõi bạn',
        isRead: false,
        recipeId: null,
        actor: { id: 42, username: 'chefminh', displayName: 'Chef Minh' },
        createdAt: new Date().toISOString(),
      },
    ]);
    notificationService.markAsRead.mockResolvedValue({});

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <NotificationDropdown />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: /Thông báo/i }));
    const notifItem = await screen.findByText(/Chef Minh đã bắt đầu theo dõi bạn/i);
    expect(screen.getByText('Vừa xong')).toBeInTheDocument();
    expect(screen.queryByText(/7 giờ trước/i)).not.toBeInTheDocument();
    await userEvent.click(notifItem);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/users/42');
    });
  });

  it('ShareRecipeModal hiển thị thông báo đã đăng công khai ngay khi Backend trả về status PUBLIC (tài khoản ADMIN)', async () => {
    recipeService.changeStatus.mockResolvedValue({
      id: 88,
      title: 'Bò Lúc Lắc',
      status: 'PUBLIC',
    });

    render(
      <ShareRecipeModal
        isOpen={true}
        onClose={vi.fn()}
        recipe={{ id: 88, title: 'Bò Lúc Lắc', status: 'PRIVATE' }}
        onStatusChanged={vi.fn()}
      />
    );

    await userEvent.click(screen.getByText(/Đăng lên cộng đồng/i));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        expect.not.stringMatching(/chờ Admin kiểm duyệt/i)
      );
    });
  });

  it('GenerateListModal so sánh theo amountInBaseUnit thay vì amount gốc khi đối chiếu với tủ nguyên liệu', async () => {
    // Công thức cần 1 kg Thịt bò (= 1000 g ở baseUnit), trong tủ chỉ có 500 g -> phải báo Thiếu 1 món
    recipeService.getMyRecipes.mockResolvedValue({
      content: [{ id: 10, title: 'Phở bò' }],
    });
    recipeService.getById.mockResolvedValue({
      id: 10,
      title: 'Phở bò',
      baseServings: 4,
      difficulty: 'MEDIUM',
      ingredients: [
        {
          ingredientId: 5,
          ingredientName: 'Thịt bò',
          amount: 1,
          unit: 'kg',
          amountInBaseUnit: 1000,
          baseUnit: 'g',
        },
      ],
    });
    pantryService.getPantry.mockResolvedValue({
      data: {
        'Thịt & Gia cầm': [
          {
            id: 99,
            ingredient: { id: 5, name: 'Thịt bò', baseUnit: 'g' },
            quantityAvailable: 500,
            status: 'FRESH',
          },
        ],
      },
    });

    render(<GenerateListModal isOpen={true} onClose={vi.fn()} onSuccess={vi.fn()} />);

    expect(await screen.findByText(/Thiếu 1 món/i)).toBeInTheDocument();
  });

  it('GenerateListModal coi nguyên liệu có amountInBaseUnit = null (đơn vị lạ) là thiếu thay vì so nhầm với amount gốc', async () => {
    recipeService.getMyRecipes.mockResolvedValue({
      content: [{ id: 11, title: 'Canh rau' }],
    });
    recipeService.getById.mockResolvedValue({
      id: 11,
      title: 'Canh rau',
      baseServings: 2,
      difficulty: 'EASY',
      ingredients: [
        {
          ingredientId: 6,
          ingredientName: 'Hành lá',
          amount: 1,
          unit: 'nhánh',
          amountInBaseUnit: null,
          baseUnit: 'g',
        },
      ],
    });
    pantryService.getPantry.mockResolvedValue({
      data: {
        'Rau củ': [
          {
            id: 100,
            ingredient: { id: 6, name: 'Hành lá', baseUnit: 'g' },
            quantityAvailable: 50,
            status: 'FRESH',
          },
        ],
      },
    });

    render(<GenerateListModal isOpen={true} onClose={vi.fn()} onSuccess={vi.fn()} />);

    expect(await screen.findByText(/Thiếu 1 món/i)).toBeInTheDocument();
  });
});
