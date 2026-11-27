import { Navigate } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';

/**
 * AdminGuard — bảo vệ toàn bộ route /admin/*
 * Redirect về /admin/login nếu chưa đăng nhập hoặc token pair không còn đủ.
 * Redirect về / nếu đã đăng nhập nhưng không phải ADMIN.
 */
export default function AdminGuard({ children }) {
  const { isAuthenticated, user } = useAuthStore();
  const hasTokenPair = Boolean(
    localStorage.getItem('accessToken') && localStorage.getItem('refreshToken')
  );

  if (!isAuthenticated || !hasTokenPair) {
    return <Navigate to="/admin/login" replace />;
  }

  if (user?.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return children;
}
