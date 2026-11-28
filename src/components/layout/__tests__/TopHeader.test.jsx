import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TopHeader from '../TopHeader';
import useAuthStore from '../../../store/useAuthStore';

vi.mock('../NotificationDropdown', () => ({
  default: () => null,
}));

function renderHeader(path) {
  useAuthStore.setState({ isAuthenticated: false, user: null });
  return render(
    <MemoryRouter initialEntries={[path]}>
      <TopHeader toggleSidebar={vi.fn()} />
    </MemoryRouter>
  );
}

describe('TopHeader page titles', () => {
  it('hiển thị "Chỉnh sửa công thức" khi ở đường dẫn /recipes/:id/edit', () => {
    renderHeader('/recipes/60019/edit');
    expect(screen.getByRole('heading', { name: 'Chỉnh sửa công thức' })).toBeInTheDocument();
  });

  it('hiển thị "Chi tiết công thức" khi ở đường dẫn /recipes/:id', () => {
    renderHeader('/recipes/60019');
    expect(screen.getByRole('heading', { name: 'Chi tiết công thức' })).toBeInTheDocument();
  });
});
