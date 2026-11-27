import { beforeEach, describe, expect, it } from 'vitest';
import useAuthStore from '../useAuthStore';

describe('useAuthStore session lifecycle', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  });

  it('updates both token storage and Zustand state when tokens rotate', () => {
    useAuthStore.getState().login(
      { id: 7, username: 'chef', role: 'USER' },
      'old-access',
      'old-refresh'
    );

    useAuthStore.getState().updateTokens(
      { id: 7, username: 'chef', role: 'USER' },
      'new-access',
      'new-refresh'
    );

    expect(localStorage.getItem('accessToken')).toBe('new-access');
    expect(localStorage.getItem('refreshToken')).toBe('new-refresh');
    expect(useAuthStore.getState()).toMatchObject({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
      isAuthenticated: true,
      user: { username: 'chef', role: 'USER' },
    });
  });

  it('clears persisted session state when logging out', () => {
    useAuthStore.getState().login({ id: 7, username: 'chef' }, 'access', 'refresh');

    useAuthStore.getState().logout();

    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(JSON.parse(localStorage.getItem('auth-storage'))).toMatchObject({
      state: { isAuthenticated: false, user: null },
    });
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
