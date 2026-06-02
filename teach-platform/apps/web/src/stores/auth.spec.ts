import { setActivePinia, createPinia } from 'pinia';
import { useAuthStore } from './auth';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { api } from '../api';

vi.mock('../api', () => ({
  api: {
    post: vi.fn(),
  },
}));

describe('Auth Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('initializes with null user', () => {
    const store = useAuthStore();
    expect(store.user).toBeNull();
    expect(store.isAuthenticated).toBe(false);
  });

  it('logs in successfully', async () => {
    const store = useAuthStore();
    
    // Mock the API response
    const mockUser = { id: '1', name: 'Test User', email: 'test@example.com', role: 'STUDENT', avatarInitials: 'TU' };
    vi.mocked(api.post).mockResolvedValueOnce({ data: { access_token: 'test-token', user: mockUser } });

    await store.login({ email: 'test@example.com', password: 'password123' });

    expect(api.post).toHaveBeenCalledWith('/auth/login', { email: 'test@example.com', password: 'password123' });
    expect(store.user).toEqual(mockUser);
    expect(store.isAuthenticated).toBe(true);
  });

  it('logs out successfully', async () => {
    const store = useAuthStore();
    
    // Set up initial state
    store.user = { id: '1', name: 'Test User', email: 'test@example.com', role: 'student', avatarInitials: 'TU' };
    expect(store.isAuthenticated).toBe(true);

    store.logout();

    expect(store.user).toBeNull();
    expect(store.isAuthenticated).toBe(false);
  });
});
