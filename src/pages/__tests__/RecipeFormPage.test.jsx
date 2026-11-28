import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { recipeService } from '../../services/recipeService';
import { tagService } from '../../services/ingredientService';
import useAuthStore from '../../store/useAuthStore';
import RecipeFormPage from '../RecipeFormPage';

vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}));

vi.mock('../../services/recipeService', () => ({
  recipeService: {
    create: vi.fn(),
    update: vi.fn(),
    getById: vi.fn(),
    uploadImage: vi.fn(),
    uploadStepImage: vi.fn(),
  },
}));

vi.mock('../../services/ingredientService', () => ({
  tagService: {
    getAll: vi.fn().mockResolvedValue({ data: [] }),
  },
  ingredientService: {
    search: vi.fn().mockResolvedValue({ data: { content: [] } }),
  },
}));

vi.mock('../../components/ui/IngredientAutocomplete', () => ({
  default: ({ onSelect }) => (
    <div>
      <button
        type="button"
        onClick={() => onSelect({ id: 20, name: 'Cà chua', baseUnit: 'g' })}
      >
        Chọn Cà chua
      </button>
      <button
        type="button"
        onClick={() => onSelect({ name: 'Nước sốt bí truyền' })}
      >
        Nhập nguyên liệu mới
      </button>
    </div>
  ),
}));

function DetailStub() {
  const { id } = useParams();
  return <div>Chi tiết món #{id}</div>;
}

function renderFormPage() {
  return render(
    <MemoryRouter initialEntries={['/recipes/new']}>
      <Routes>
        <Route path="/recipes/new" element={<RecipeFormPage />} />
        <Route path="/recipes/:id" element={<DetailStub />} />
        <Route path="/recipes" element={<div>Danh sách công thức</div>} />
      </Routes>
    </MemoryRouter>
  );
}

async function fillAndSubmitWizard() {
  // Bước 1: Tên công thức
  await userEvent.type(
    screen.getByPlaceholderText(/Ví dụ: Phở Bò Truyền Thống/i),
    'Canh cà chua trứng'
  );
  await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

  // Bước 2: Thêm 1 nguyên liệu
  await userEvent.click(screen.getByRole('button', { name: /Chọn Cà chua/i }));
  await userEvent.type(screen.getByPlaceholderText('1'), '200');
  await userEvent.click(screen.getByRole('button', { name: /Thêm vào danh sách/i }));
  await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

  // Bước 3: Nhập hướng dẫn nấu
  await userEvent.type(
    screen.getByPlaceholderText(/Ví dụ: Cho dầu vào chảo/i),
    'Đun sôi nước rồi cho cà chua vào.'
  );
  await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

  // Bước 4: Bấm Đăng công thức (mặc định là Công khai - PUBLIC)
  await userEvent.click(screen.getByRole('button', { name: /Đăng công thức/i }));
}

describe('RecipeFormPage - Thông báo trạng thái khi đăng công thức', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();
    tagService.getAll.mockResolvedValue({ data: [] });
  });

  it('hiển thị thông báo chờ Admin phê duyệt khi Backend trả về status PENDING_REVIEW', async () => {
    recipeService.create.mockResolvedValue({
      id: 501,
      title: 'Canh cà chua trứng',
      status: 'PENDING_REVIEW',
    });

    renderFormPage();
    await fillAndSubmitWizard();

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        expect.stringMatching(/Admin sẽ xem xét và phê duyệt/i)
      );
      expect(screen.getByText('Chi tiết món #501')).toBeInTheDocument();
    });
  });

  it('tải ảnh bìa và ảnh từng bước song song rồi mới báo thành công và chuyển sang trang chi tiết', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:mock-preview');
    recipeService.create.mockResolvedValue({
      id: 501,
      title: 'Phở bò demo',
      status: 'PENDING_REVIEW',
    });

    let resolveCover;
    let resolveStep;
    recipeService.uploadImage.mockImplementation(
      () => new Promise((r) => { resolveCover = r; })
    );
    recipeService.uploadStepImage.mockImplementation(
      () => new Promise((r) => { resolveStep = r; })
    );

    const { container } = renderFormPage();

    // Bước 1: Tên + ảnh bìa
    await userEvent.type(
      screen.getByPlaceholderText(/Ví dụ: Phở Bò Truyền Thống/i),
      'Phở bò demo'
    );
    const coverInput = container.querySelector('input[type="file"]');
    const coverFile = new File(['cover'], 'cover.png', { type: 'image/png' });
    await userEvent.upload(coverInput, coverFile);
    await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Bước 2: Nguyên liệu
    await userEvent.click(screen.getByRole('button', { name: /Chọn Cà chua/i }));
    await userEvent.type(screen.getByPlaceholderText('1'), '200');
    await userEvent.click(screen.getByRole('button', { name: /Thêm vào danh sách/i }));
    await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Bước 3: Hướng dẫn + ảnh bước 1
    await userEvent.type(
      screen.getByPlaceholderText(/Ví dụ: Cho dầu vào chảo/i),
      'Ninh xương bò.'
    );
    const stepInput = container.querySelector('input[type="file"]');
    const stepFile = new File(['step1'], 'step1.png', { type: 'image/png' });
    await userEvent.upload(stepInput, stepFile);
    await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Bước 4: Đăng công thức
    await userEvent.click(screen.getByRole('button', { name: /Đăng công thức/i }));

    // Cả upload ảnh bìa và ảnh bước phải được gọi đồng thời, và chưa báo toast xong trước khi upload xong
    await waitFor(() => {
      expect(recipeService.uploadImage).toHaveBeenCalledWith(501, coverFile);
      expect(recipeService.uploadStepImage).toHaveBeenCalledWith(501, 1, stepFile);
    });
    expect(toast.success).not.toHaveBeenCalled();

    resolveCover({});
    resolveStep({});

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalled();
      expect(screen.getByText('Chi tiết món #501')).toBeInTheDocument();
    });
  });

  it('đếm đúng cả nguyên liệu tự nhập tên mới (chưa có ingredientId) ở khung Tóm tắt bước 4', async () => {
    renderFormPage();

    // Bước 1
    await userEvent.type(
      screen.getByPlaceholderText(/Ví dụ: Phở Bò Truyền Thống/i),
      'Mì trộn sốt bí truyền'
    );
    await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Bước 2: Thêm 1 nguyên liệu có sẵn ID và 1 nguyên liệu tự nhập tên mới (không có ingredientId)
    await userEvent.click(screen.getByRole('button', { name: /Chọn Cà chua/i }));
    await userEvent.type(screen.getByPlaceholderText('1'), '150');
    await userEvent.click(screen.getByRole('button', { name: /Thêm vào danh sách/i }));

    await userEvent.click(screen.getByRole('button', { name: /Nhập nguyên liệu mới/i }));
    await userEvent.type(screen.getByPlaceholderText('1'), '50');
    await userEvent.click(screen.getByRole('button', { name: /Thêm vào danh sách/i }));

    await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Bước 3
    await userEvent.type(
      screen.getByPlaceholderText(/Ví dụ: Cho dầu vào chảo/i),
      'Trộn đều mì với nước sốt.'
    );
    await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Bước 4: Khung Tóm tắt phải hiển thị "2 mục" thay vì "1 mục"
    expect(screen.getByText('2 mục')).toBeInTheDocument();
  });

  it('ẩn nút Sửa và Xóa thẻ phân loại (Tag) đối với người dùng thường (USER)', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: { id: 10, username: 'member', role: 'USER' },
    });
    tagService.getAll.mockResolvedValue({
      data: [{ id: 1, name: 'Món canh' }],
    });

    renderFormPage();

    // Bước 1 -> Bước 2 -> Bước 3 -> Bước 4
    await userEvent.type(
      screen.getByPlaceholderText(/Ví dụ: Phở Bò Truyền Thống/i),
      'Canh rau ngót'
    );
    await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    await userEvent.click(screen.getByRole('button', { name: /Chọn Cà chua/i }));
    await userEvent.type(screen.getByPlaceholderText('1'), '100');
    await userEvent.click(screen.getByRole('button', { name: /Thêm vào danh sách/i }));
    await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    await userEvent.type(
      screen.getByPlaceholderText(/Ví dụ: Cho dầu vào chảo/i),
      'Nấu sôi nước.'
    );
    await userEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    expect(screen.getByText('Món canh')).toBeInTheDocument();
    expect(screen.queryByTitle('Sửa')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Xóa')).not.toBeInTheDocument();
  });
});
