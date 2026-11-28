import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import RecipeDetailPage from '../RecipeDetailPage';
import useAuthStore from '../../store/useAuthStore';
import { recipeService } from '../../services/recipeService';
import { pantryService } from '../../services/pantryService';
import { groceryService } from '../../services/groceryService';

vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('../../services/recipeService', () => ({
  recipeService: {
    getById: vi.fn(),
    getPublicRecipes: vi.fn(),
    getLikedRecipeIds: vi.fn().mockResolvedValue([]),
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

vi.mock('../../services/userService', () => ({
  userService: {
    getPublicProfile: vi.fn().mockResolvedValue({ data: { isFollowing: false } }),
  },
}));

vi.mock('../../components/comment/CommentSection', () => ({
  default: () => <div data-testid="comment-section" />,
}));

vi.mock('../../components/FollowButton', () => ({
  default: () => null,
}));

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/recipes/20']}>
        <Routes>
          <Route path="/recipes/:id" element={<RecipeDetailPage />} />
          <Route path="/grocery" element={<div>Grocery Page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('RecipeDetailPage - Chọn khẩu phần & xử lý đơn vị bỏ qua khi đi chợ', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      isAuthenticated: true,
      user: { id: 7, username: 'chef', role: 'USER' },
    });
    recipeService.getById.mockResolvedValue({
      id: 20,
      title: 'Bò xào lúc lắc',
      baseServings: 2,
      prepTime: 10,
      cookTime: 15,
      difficulty: 'EASY',
      status: 'PUBLIC',
      author: { id: 1, username: 'author1', displayName: 'Đầu bếp A' },
      ingredients: [
        {
          ingredientId: 3,
          ingredientName: 'Thịt bò',
          amount: 200,
          unit: 'g',
          amountInBaseUnit: 200,
          baseUnit: 'g',
        },
      ],
      steps: [{ stepNumber: 1, instruction: 'Xào nhanh tay.' }],
      tags: [],
    });
    recipeService.getPublicRecipes.mockResolvedValue({ content: [] });
    pantryService.getPantry.mockResolvedValue({
      data: {
        'Thịt': [
          {
            id: 1,
            ingredient: { id: 3, name: 'Thịt bò', baseUnit: 'g' },
            quantityAvailable: 300,
            status: 'FRESH',
          },
        ],
      },
    });
  });

  it('cho phép tăng giảm khẩu phần, cập nhật định lượng hiển thị và gửi đúng khẩu phần khi tạo danh sách đi chợ', async () => {
    groceryService.generateFromRecipe.mockResolvedValue({ id: 99, skippedIngredients: [] });

    renderPage();

    expect(await screen.findByText('Bò xào lúc lắc')).toBeInTheDocument();
    expect(screen.getByText('200 g')).toBeInTheDocument();
    expect(screen.getByLabelText('Số khẩu phần hiện tại')).toHaveTextContent('2');

    // Tăng khẩu phần từ 2 -> 4 (x2 định lượng: 200g -> 400g; tủ chỉ có 300g nên chuyển thành thiếu)
    const increaseBtn = screen.getByRole('button', { name: /Tăng khẩu phần/i });
    await userEvent.click(increaseBtn);
    await userEvent.click(increaseBtn);

    expect(screen.getByLabelText('Số khẩu phần hiện tại')).toHaveTextContent('4');
    expect(screen.getByText('400 g')).toBeInTheDocument();
    expect(screen.getByText('Chỉ có 300 g')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Thêm vào danh sách mua sắm/i }));

    await waitFor(() => {
      expect(groceryService.generateFromRecipe).toHaveBeenCalledWith('20', 4);
    });
  });

  it('cảnh báo nếu có nguyên liệu đơn vị lạ bị bỏ qua khi tạo danh sách đi chợ', async () => {
    groceryService.generateFromRecipe.mockResolvedValue({
      id: 99,
      skippedIngredients: ['Hành lá (2 nhánh)'],
    });

    renderPage();

    expect(await screen.findByText('Bò xào lúc lắc')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Thêm vào danh sách mua sắm/i }));

    await waitFor(() => {
      expect(toast.warning).toHaveBeenCalledWith(expect.stringContaining('Hành lá (2 nhánh)'));
    });
  });

  it('hiển thị đúng trạng thái Chờ duyệt cho tác giả khi công thức có status PENDING_REVIEW', async () => {
    recipeService.getById.mockResolvedValue({
      id: 20,
      title: 'Phở bò chờ duyệt',
      baseServings: 2,
      prepTime: 10,
      cookTime: 15,
      difficulty: 'EASY',
      status: 'PENDING_REVIEW',
      author: { id: 7, username: 'chef', displayName: 'Đầu bếp Test' },
      ingredients: [],
      steps: [],
      tags: [],
    });

    renderPage();

    expect(await screen.findByText('Phở bò chờ duyệt')).toBeInTheDocument();
    expect(screen.getByText('Chờ duyệt')).toBeInTheDocument();
    expect(screen.queryByText('Riêng tư')).not.toBeInTheDocument();
  });

  it('ưu tiên gợi ý Món ngon tương tự có cùng thẻ tag (ví dụ Ăn sáng) và giới hạn tối đa 3 món', async () => {
    recipeService.getById.mockResolvedValue({
      id: 20,
      title: 'Phở bò truyền thống',
      baseServings: 4,
      prepTime: 15,
      cookTime: 30,
      difficulty: 'MEDIUM',
      status: 'PUBLIC',
      author: { id: 1, username: 'chef', displayName: 'Minh Khoa' },
      ingredients: [],
      steps: [],
      tags: [{ id: 10, name: 'Ăn sáng' }],
    });

    recipeService.getPublicRecipes.mockResolvedValue({
      content: [
        { id: 60017, title: 'Sinh tố xoài cốt dừa', likeCount: 5, tags: [{ id: 2, name: 'Tráng miệng' }], author: { displayName: 'Trang' } },
        { id: 60016, title: 'Sữa chua Hy Lạp dâu tây', likeCount: 3, tags: [{ id: 2, name: 'Tráng miệng' }, { id: 10, name: 'Ăn sáng' }], author: { displayName: 'Trang' } },
        { id: 60015, title: 'Bánh flan trứng gà', likeCount: 4, tags: [{ id: 2, name: 'Tráng miệng' }], author: { displayName: 'Trang' } },
        { id: 60002, title: 'Trứng chần bơ nghiền bánh mì', likeCount: 3, tags: [{ id: 10, name: 'Ăn sáng' }], author: { displayName: 'Hải Đăng' } },
        { id: 104, title: 'Yến mạch ngâm qua đêm', likeCount: 6, tags: [{ id: 10, name: 'Ăn sáng' }], author: { displayName: 'Hải Đăng' } },
      ],
    });

    renderPage();

    expect(await screen.findByText('Phở bò truyền thống')).toBeInTheDocument();
    expect(screen.getByText('Yến mạch ngâm qua đêm')).toBeInTheDocument();
    expect(screen.getByText('Trứng chần bơ nghiền bánh mì')).toBeInTheDocument();
    expect(screen.getByText('Sữa chua Hy Lạp dâu tây')).toBeInTheDocument();
    expect(screen.queryByText('Sinh tố xoài cốt dừa')).not.toBeInTheDocument();
    expect(screen.queryByText('Bánh flan trứng gà')).not.toBeInTheDocument();
  });
});
