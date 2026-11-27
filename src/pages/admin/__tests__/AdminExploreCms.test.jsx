import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdminExploreCms from '../AdminExploreCms';
import { exploreCmsService } from '../../../services/exploreCmsService';
import { adminService } from '../../../services/adminService';

vi.mock('../../../services/exploreCmsService', () => ({
  exploreCmsService: {
    getAdminExploreCms: vi.fn(),
    updateSiteConfig: vi.fn(),
    updateSpotlight: vi.fn(),
    createStory: vi.fn(),
    updateStory: vi.fn(),
    activateStory: vi.fn(),
    deleteStory: vi.fn(),
    uploadImage: vi.fn(),
  },
}));

vi.mock('../../../services/adminService', () => ({
  adminService: {
    getAdminRecipes: vi.fn(),
  },
}));

function renderCms() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminExploreCms />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('AdminExploreCms', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    exploreCmsService.getAdminExploreCms.mockResolvedValue({
      heroConfig: {
        badgeText: 'Khám phá ẩm thực mỗi ngày',
        title: 'Thắp sáng niềm đam mê vào bếp',
        subtitle: 'Mô tả ban đầu',
        aiCardTitle: 'Tủ lạnh đang có gì?',
        aiCardDescription: 'AI Chef mô tả',
        guestCardTitle: 'Ghi lại nhật ký nấu nướng',
        guestCardDescription: 'Khách vãng lai mô tả',
      },
      layoutFlags: {
        showSpotlight: true,
        showTopics: true,
        showEditorial: true,
        showLatest: true,
      },
      spotlightConfig: {
        mode: 'AUTO',
        badgeLabel: '👑 #1 Tâm điểm tuần này',
        pinnedRecipeIds: [],
        pinnedRecipes: [],
      },
      stories: [
        {
          id: 7,
          categoryLabel: 'Góc Bếp Trưởng',
          title: 'Bí quyết nấu phở bò',
          authorName: 'Chef Nam',
          readMinutes: 4,
          content: 'Đoạn 1',
          isActive: false,
        },
      ],
    });
    adminService.getAdminRecipes.mockResolvedValue({
      data: {
        content: [
          { id: 101, title: 'Bún chả Hà Nội', likeCount: 25, author: { displayName: 'Chef Minh' } },
        ],
      },
    });
    exploreCmsService.updateSiteConfig.mockResolvedValue({});
    exploreCmsService.updateSpotlight.mockResolvedValue({});
    exploreCmsService.activateStory.mockResolvedValue({});
  });

  it('lưu cấu hình Hero & Bố cục qua API admin/explore-cms/site-config', async () => {
    renderCms();

    // Đợi dữ liệu từ getAdminExploreCms load xong trước khi chỉnh sửa input
    await screen.findByDisplayValue('Mô tả ban đầu');
    const titleInput = screen.getByLabelText(/Tiêu đề chính/i);
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, 'Mâm cơm gia đình cuối tuần');

    await userEvent.click(screen.getByRole('button', { name: /Lưu cấu hình/i }));

    await waitFor(() => {
      expect(exploreCmsService.updateSiteConfig).toHaveBeenCalledWith(
        expect.objectContaining({
          heroConfig: expect.objectContaining({
            title: 'Mâm cơm gia đình cuối tuần',
          }),
        })
      );
    });
  });

  it('cho phép chuyển sang MANUAL, ghim công thức PUBLIC và lưu Spotlight', async () => {
    renderCms();

    await userEvent.click(await screen.findByRole('tab', { name: /Món Tâm điểm/i }));
    await userEvent.click(screen.getByText(/Admin ghim thủ công/i));

    const pinBtn = await screen.findByRole('button', { name: /\+ Ghim/i });
    await userEvent.click(pinBtn);
    await userEvent.click(screen.getByRole('button', { name: /Lưu Tâm điểm/i }));

    await waitFor(() => {
      expect(exploreCmsService.updateSpotlight).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: 'MANUAL',
          pinnedRecipeIds: [101],
        })
      );
    });
  });

  it('cho phép kích hoạt bài viết Góc Bếp Trưởng hiển thị ngoài trang chủ', async () => {
    renderCms();

    await userEvent.click(await screen.findByRole('tab', { name: /Góc Bếp Trưởng/i }));
    expect(await screen.findByText('Bí quyết nấu phở bò')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^Hiển thị$/i }));

    await waitFor(() => {
      expect(exploreCmsService.activateStory).toHaveBeenCalledWith(7);
    });
  });

  it('cho phép chọn file ảnh bìa từ máy tính trong modal bài viết', async () => {
    exploreCmsService.uploadImage.mockResolvedValue({
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/cover.jpg',
    });

    renderCms();

    await userEvent.click(await screen.findByRole('tab', { name: /Góc Bếp Trưởng/i }));
    await userEvent.click(screen.getByRole('button', { name: /Tạo bài viết mới/i }));

    const fileInput = screen.getByLabelText(/Ảnh bìa bài viết/i);
    const file = new File(['dummy'], 'banner.png', { type: 'image/png' });
    await userEvent.upload(fileInput, file);

    await waitFor(() => {
      expect(exploreCmsService.uploadImage).toHaveBeenCalledWith(file);
      expect(screen.getByAltText('Xem trước ảnh bìa')).toHaveAttribute(
        'src',
        'https://res.cloudinary.com/demo/image/upload/cover.jpg'
      );
    });
  });
});
