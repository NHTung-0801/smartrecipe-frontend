import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '../LoginPage';
import RegisterPage from '../RegisterPage';

vi.mock('../../components/effects', () => ({
  AuroraBackground: () => null,
  FloatingParticles: () => null,
  BlobBackground: () => null,
}));

vi.mock('../../components/auth/ForgotPasswordModal', () => ({
  default: () => null,
}));

describe('Auth pages navigation & credential security', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('Logo và tiêu đề trên LoginPage dẫn về trang chủ "/" khi chưa đăng nhập', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    const homeLinks = screen.getAllByRole('link', { name: /về trang chủ smart recipe/i });
    expect(homeLinks.length).toBeGreaterThanOrEqual(2);
    homeLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', '/');
    });
  });

  it('Logo và tiêu đề trên RegisterPage dẫn về trang chủ "/" khi chưa đăng nhập', () => {
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    const homeLinks = screen.getAllByRole('link', { name: /về trang chủ smart recipe/i });
    expect(homeLinks.length).toBeGreaterThanOrEqual(2);
    homeLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', '/');
    });
  });

  it('Form đăng nhập luôn trống ban đầu và khóa tự điền cho đến khi người dùng nhấn vào ô nhập', () => {
    localStorage.setItem('sr_remember_me', 'false');
    localStorage.setItem('sr_saved_username', 'Hoàng Tùng');

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    const usernameInput = screen.getByLabelText(/tên đăng nhập/i);
    const passwordInput = document.getElementById('login-password');

    expect(usernameInput).toHaveValue('');
    expect(passwordInput).toHaveValue('');
    expect(usernameInput).toHaveAttribute('readonly');
    expect(passwordInput).toHaveAttribute('readonly');

    fireEvent.focus(usernameInput);

    expect(usernameInput).not.toHaveAttribute('readonly');
    expect(passwordInput).not.toHaveAttribute('readonly');
    expect(usernameInput).toHaveValue('');
  });

  it('Chỉ điền tên đã ghi nhớ khi người dùng bật ghi nhớ trước đó và nhấn vào ô tài khoản', () => {
    localStorage.setItem('sr_remember_me', 'true');
    localStorage.setItem('sr_saved_username', 'Hoàng Tùng');

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    const usernameInput = screen.getByLabelText(/tên đăng nhập/i);
    expect(usernameInput).toHaveValue('');

    fireEvent.focus(usernameInput);
    expect(usernameInput).toHaveValue('Hoàng Tùng');
  });
});
