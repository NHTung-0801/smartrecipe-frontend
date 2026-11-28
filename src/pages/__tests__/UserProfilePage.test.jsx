import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import UserProfilePage from '../UserProfilePage';
import useAuthStore from '../../store/useAuthStore';
import { userService } from '../../services/userService';
import { recipeService } from '../../services/recipeService';

vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('../../services/userService', () => ({
  userService: {
    getPublicProfile: vi.fn(),
    getFollowers: vi.fn().mockResolvedValue({ data: { content: [] } }),
    getFollowing: vi.fn().mockResolvedValue({ data: { content: [] } }),
  },
}));

vi.mock('../../services/recipeService', () => ({
  recipeService: {
    getMyRecipes: vi.fn(),
    getUserPublicRecipes: vi.fn(),
    getLikedRecipeIds: vi.fn(),
    like: vi.fn().mockResolvedValue({}),
    unlike: vi.fn().mockResolvedValue({}),
    getById: vi.fn(),
  },
}));

function renderProfile(userId = '60002') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/users/${userId}`]}>
        <Routes>
          <Route path="/users/:id" element={<UserProfilePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('UserProfilePage - Cập nhật ngay số lượt thích trên thẻ công thức', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    useAuthStore.setState({
      isAuthenticated: true,
      user: { id: 60002, username: 'giabach_chef', displayName: 'Lâm Gia Bách' },
    });
    userService.getPublicProfile.mockResolvedValue({
      data: {
        id: 60002,
        username: 'giabach_chef',
        displayName: 'Lâm Gia Bách',
        recipeCount: 1,
        followerCount: 5,
        followingCount: 4,
        totalLikes: 24,
      },
    });
    recipeService.getMyRecipes.mockResolvedValue({
      content: [
        {
          id: 901,
          title: 'Ba rọi heo nướng giòn da mật ong',
          status: 'PUBLIC',
          likeCount: 4,
          prepTime: 25,
          cookTime: 35,
          difficulty: 'HARD',
          tags: [{ id: 1, name: 'Món nhậu' }],
        },
      ],
    });
    let serverLikedIds = [];
    recipeService.getLikedRecipeIds.mockImplementation(async () => [...serverLikedIds]);
    recipeService.like.mockImplementation(async (rid) => {
      serverLikedIds = [...serverLikedIds.filter((x) => x !== Number(rid)), Number(rid)];
      return {};
    });
    recipeService.unlike.mockImplementation(async (rid) => {
      serverLikedIds = serverLikedIds.filter((x) => x !== Number(rid));
      return {};
    });
  });

  it('tăng/giảm ngay số lượt tim trên thẻ công thức và tổng Lượt thích khi bấm nút tim', async () => {
    renderProfile('60002');

    expect(await screen.findByText('Ba rọi heo nướng giòn da mật ong')).toBeInTheDocument();
    const likeBtn = screen.getByRole('button', { name: /Thích công thức/i });
    expect(likeBtn).toHaveTextContent('4');
    expect(screen.getByText('24')).toBeInTheDocument();

    await userEvent.click(likeBtn);

    const unlikeBtn = await screen.findByRole('button', { name: /Bỏ thích công thức/i });
    expect(unlikeBtn).toHaveTextContent('5');
    expect(screen.getByText('25')).toBeInTheDocument();

    await userEvent.click(unlikeBtn);

    expect(await screen.findByRole('button', { name: /Thích công thức/i })).toHaveTextContent('4');
    expect(screen.getByText('24')).toBeInTheDocument();
  });

  it('hiển thị đúng nhãn tiếng Việt cho các trạng thái PRIVATE, DRAFT, PENDING_REVIEW, REJECTED trên thẻ món', async () => {
    recipeService.getMyRecipes.mockResolvedValue({
      content: [
        { id: 1, title: 'Món riêng tư', status: 'PRIVATE', likeCount: 0, tags: [] },
        { id: 2, title: 'Món nháp', status: 'DRAFT', likeCount: 0, tags: [] },
        { id: 3, title: 'Món chờ duyệt', status: 'PENDING_REVIEW', likeCount: 0, tags: [] },
        { id: 4, title: 'Món bị từ chối', status: 'REJECTED', likeCount: 0, tags: [] },
      ],
    });

    renderProfile('60002');

    expect(await screen.findByText('Món riêng tư')).toBeInTheDocument();
    expect(screen.getByText('Riêng tư')).toBeInTheDocument();
    expect(screen.getByText('Bản nháp')).toBeInTheDocument();
    expect(screen.getByText('Chờ duyệt')).toBeInTheDocument();
    expect(screen.getByText('Từ chối')).toBeInTheDocument();
    expect(screen.queryByText('PRIVATE')).not.toBeInTheDocument();
    expect(screen.queryByText('REJECTED')).not.toBeInTheDocument();
  });
});
