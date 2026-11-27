import { beforeEach, describe, expect, it, vi } from 'vitest';
import useAuthStore from '../../store/useAuthStore';

const mocks = vi.hoisted(() => ({
  refreshPost: vi.fn(),
  retryRequest: vi.fn(),
  responseRejected: null,
}));

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => {
      const client = (...args) => mocks.retryRequest(...args);
      client.interceptors = {
        request: { use: vi.fn() },
        response: {
          use: vi.fn((_fulfilled, rejected) => {
            mocks.responseRejected = rejected;
          }),
        },
      };
      return client;
    }),
    post: mocks.refreshPost,
  },
}));

let rejectInterceptor;

const loadApi = async () => {
  if (!rejectInterceptor) {
    await import('../api');
    rejectInterceptor = mocks.responseRejected;
  }
  return rejectInterceptor;
};

const authError = (url = '/recipes') => ({
  config: { url, headers: {} },
  response: { status: 401 },
});

describe('api authentication interceptor', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: { id: 7, username: 'chef', role: 'USER' },
      accessToken: 'old-access',
      refreshToken: 'old-refresh',
      isAuthenticated: true,
    });
    localStorage.setItem('accessToken', 'old-access');
    localStorage.setItem('refreshToken', 'old-refresh');
    mocks.refreshPost.mockReset();
    mocks.retryRequest.mockReset();
    mocks.responseRejected = null;
  });

  it('logs out Zustand when refresh fails even on a public page', async () => {
    window.history.pushState({}, '', '/');
    mocks.refreshPost.mockRejectedValue(new Error('expired refresh token'));
    const rejected = await loadApi();

    await expect(rejected(authError())).rejects.toThrow('expired refresh token');
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
  });

  it('clears an in-memory authenticated session when its access token is missing', async () => {
    window.history.pushState({}, '', '/');
    localStorage.removeItem('accessToken');
    const rejected = await loadApi();

    await expect(rejected(authError())).rejects.toEqual(expect.objectContaining({
      response: { status: 401 },
    }));
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('rotates and persists both tokens before retrying the request', async () => {
    window.history.pushState({}, '', '/pantry');
    mocks.refreshPost.mockResolvedValue({
      data: {
        data: {
          id: 7,
          username: 'chef',
          role: 'USER',
          accessToken: 'new-access',
          refreshToken: 'new-refresh',
        },
      },
    });
    mocks.retryRequest.mockResolvedValue({ data: 'retried' });
    const rejected = await loadApi();

    await expect(rejected(authError())).resolves.toEqual({ data: 'retried' });
    expect(mocks.refreshPost).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('accessToken')).toBe('new-access');
    expect(localStorage.getItem('refreshToken')).toBe('new-refresh');
    expect(useAuthStore.getState()).toMatchObject({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
      isAuthenticated: true,
    });
    expect(mocks.retryRequest).toHaveBeenCalledWith(expect.objectContaining({
      headers: { Authorization: 'Bearer new-access' },
    }));
  });

  it('shares one refresh request between concurrent expired API calls', async () => {
    window.history.pushState({}, '', '/pantry');
    let resolveRefresh;
    mocks.refreshPost.mockImplementation(() => new Promise((resolve) => {
      resolveRefresh = resolve;
    }));
    mocks.retryRequest.mockResolvedValue({ data: 'retried' });
    const rejected = await loadApi();

    const first = rejected(authError('/pantry'));
    const second = rejected(authError('/grocery'));
    await Promise.resolve();
    expect(mocks.refreshPost).toHaveBeenCalledTimes(1);

    resolveRefresh({
      data: {
        data: {
          id: 7,
          username: 'chef',
          role: 'USER',
          accessToken: 'queued-access',
          refreshToken: 'queued-refresh',
        },
      },
    });

    await expect(Promise.all([first, second])).resolves.toEqual([
      { data: 'retried' },
      { data: 'retried' },
    ]);
    expect(mocks.refreshPost).toHaveBeenCalledTimes(1);
    expect(mocks.retryRequest).toHaveBeenCalledTimes(2);
  });
});
