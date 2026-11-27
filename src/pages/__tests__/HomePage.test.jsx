import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { recipeService } from '../../services/recipeService';
import { exploreCmsService } from '../../services/exploreCmsService';
import HomePage from '../HomePage';

vi.mock('../../services/recipeService', () => ({
  recipeService: {
    getPublicRecipes: vi.fn(),
    search: vi.fn(),
    getLikedRecipeIds: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../../services/exploreCmsService', () => ({
  exploreCmsService: {
    getPublicExploreCms: vi.fn().mockResolvedValue(null),
  },
}));

vi.mock('../../services/journalService', () => ({
  journalService: {
    getAll: vi.fn().mockResolvedValue({ totalElements: 0, content: [] }),
  },
}));

const MOCK_PUBLIC_RECIPES = Array.from({ length: 8 }, (_, idx) => ({
  id: idx + 1,
  title: `Món Công Khai Số ${idx + 1}`,
  description: `Mô tả món ${idx + 1}`,
  status: 'PUBLIC',
  prepTime: 10,
  cookTime: 15,
  difficulty: 'EASY',
  likeCount: idx,
  createdAt: `2026-09-${String(10 + idx).padStart(2, '0')}T10:00:00`,
  author: {
    id: (idx % 3) + 1,
    username: `chef_${(idx % 3) + 1}`,
    displayName: `Đầu bếp ${(idx % 3) + 1}`,
  },
  tags: [],
}));

function renderHomePage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('HomePage - Xem tất cả công thức', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    recipeService.getPublicRecipes.mockImplementation((page = 0, size = 10) => {
      const start = page * size;
      const slice = MOCK_PUBLIC_RECIPES.slice(start, start + size);
      return Promise.resolve({
        content: slice,
        totalElements: MOCK_PUBLIC_RECIPES.length,
        totalPages: Math.ceil(MOCK_PUBLIC_RECIPES.length / size),
      });
    });
  });

  it('hiển thị toàn bộ công thức công khai khi nhấn nút Xem tất cả công thức', async () => {
    renderHomePage();

    const viewAllBtn = await screen.findByRole('button', {
      name: /Xem tất cả công thức \(8 món\)/i,
    });
    expect(viewAllBtn).toBeInTheDocument();

    // Trước khi nhấn: khu vực Món ăn mới nhất chỉ hiển thị 6 món đầu
    const recentSection = document.getElementById('recent-recipes-section');
    expect(within(recentSection).getByText('Món Công Khai Số 1')).toBeInTheDocument();
    expect(within(recentSection).getByText('Món Công Khai Số 6')).toBeInTheDocument();
    expect(within(recentSection).queryByText('Món Công Khai Số 7')).not.toBeInTheDocument();
    expect(within(recentSection).queryByText('Món Công Khai Số 8')).not.toBeInTheDocument();

    // Nhấn nút "Xem tất cả công thức (8 món)"
    await userEvent.click(viewAllBtn);

    // Sau khi nhấn: phải hiển thị đầy đủ cả 8 món công khai từ số 1 đến số 8 (không bị mất 6 món đầu)
    for (let i = 1; i <= 8; i++) {
      expect(await within(recentSection).findByText(`Món Công Khai Số ${i}`)).toBeInTheDocument();
    }
  });

  it('hiển thị đầy đủ toàn bộ món công khai trong thanh trượt chủ đề Tất cả món thay vì cắt cụt ở 10 món', async () => {
    const fifteenRecipes = Array.from({ length: 15 }, (_, idx) => ({
      id: idx + 1,
      title: `Món Chủ Đề Số ${idx + 1}`,
      description: `Mô tả món ${idx + 1}`,
      status: 'PUBLIC',
      prepTime: 10,
      cookTime: 15,
      difficulty: 'EASY',
      likeCount: 15 - idx,
      createdAt: `2026-09-${String(10 + idx).padStart(2, '0')}T10:00:00`,
      author: { id: 1, username: 'chef_1', displayName: 'Đầu bếp 1' },
      tags: [],
    }));

    recipeService.getPublicRecipes.mockImplementation((page = 0, size = 10) => {
      const start = page * size;
      const slice = fifteenRecipes.slice(start, start + size);
      return Promise.resolve({
        content: slice,
        totalElements: fifteenRecipes.length,
        totalPages: Math.ceil(fifteenRecipes.length / size),
      });
    });

    renderHomePage();

    // Món thứ 15 phải xuất hiện trong thanh trượt chủ đề "Tất cả món" (không bị giới hạn 10 món)
    expect(await screen.findByText('Món Chủ Đề Số 15')).toBeInTheDocument();
  });

  it('hiển thị tiêu đề Hero, món Tâm điểm ghim và bài viết Góc Bếp Trưởng từ CMS', async () => {
    exploreCmsService.getPublicExploreCms.mockResolvedValueOnce({
      heroConfig: {
        badgeText: 'Tuần lễ Món Việt',
        title: 'Khám phá hương vị quê hương',
        subtitle: 'Tuyển chọn từ Bếp trưởng Smart Recipe',
      },
      layoutFlags: {
        showSpotlight: true,
        showTopics: true,
        showEditorial: true,
        showLatest: true,
      },
      spotlightConfig: {
        mode: 'MANUAL',
        badgeLabel: '⭐ Admin đề xuất',
        pinnedRecipes: [
          {
            id: 99,
            title: 'Bún Bò Huế Đặc Biệt',
            description: 'Đậm đà chuẩn vị cố đô',
            likeCount: 120,
            prepTime: 20,
            cookTime: 40,
            author: { id: 1, displayName: 'Chef Admin' },
          },
        ],
      },
      activeStory: {
        id: 3,
        categoryLabel: 'Bí quyết nước dùng',
        title: 'Mẹo ninh xương trong vắt không bị đục',
        excerpt: 'Chần sơ xương và giữ lửa liu riu...',
        content: 'Đoạn hướng dẫn chi tiết.',
        authorName: 'Chef Lan',
        readMinutes: 5,
      },
    });

    renderHomePage();

    expect(await screen.findByText('Khám phá hương vị quê hương')).toBeInTheDocument();
    expect(screen.getByText('Bún Bò Huế Đặc Biệt')).toBeInTheDocument();
    expect(screen.getByText('⭐ Admin đề xuất')).toBeInTheDocument();
    expect(screen.getByText('Mẹo ninh xương trong vắt không bị đục')).toBeInTheDocument();
  });
});
