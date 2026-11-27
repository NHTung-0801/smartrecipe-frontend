import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminGuard from '../AdminGuard';
import useAuthStore from '../../../store/useAuthStore';

function renderGuard(path = '/admin/dashboard') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/dashboard" element={<AdminGuard><div>admin content</div></AdminGuard>} />
        <Route path="/admin/login" element={<div>admin login</div>} />
        <Route path="/" element={<div>home</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('AdminGuard session validity', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: { id: 1, username: 'admin', role: 'ADMIN' },
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  });

  it('redirects an authenticated-looking user with no token pair to admin login', () => {
    useAuthStore.setState({
      user: { id: 1, username: 'admin', role: 'ADMIN' },
      isAuthenticated: true,
    });

    renderGuard();

    expect(screen.queryByText('admin content')).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
    expect(screen.getByText('admin login')).toBeInTheDocument();
  });

  it('allows an admin with both tokens to access the admin route', () => {
    localStorage.setItem('accessToken', 'access');
    localStorage.setItem('refreshToken', 'refresh');
    useAuthStore.setState({ isAuthenticated: true });

    renderGuard();

    expect(screen.getByText('admin content')).toBeInTheDocument();
  });
});
