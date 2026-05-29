import { setActivePinia, createPinia } from 'pinia';
import { useCourseStore } from './course';
import { useAuthStore } from './auth';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { api } from '../api';

vi.mock('../api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('Course Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('fetches course and progress', async () => {
    const courseStore = useCourseStore();
    const authStore = useAuthStore();
    
    authStore.user = { id: '1', name: 'Test User', email: 'test@example.com', role: 'student', avatarInitials: 'TU' };
    
    const mockCourse = { id: 'c_1', title: 'Test Course' };
    const mockProgress = { 'p_1': 'completed', 'p_2': 'locked' };
    
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === '/courses/c_1') return Promise.resolve({ data: mockCourse });
      if (url === '/courses/c_1/progress/1') return Promise.resolve({ data: mockProgress });
      return Promise.reject(new Error('not found'));
    });

    await courseStore.fetchCourse('c_1');

    expect(courseStore.courseData).toEqual(mockCourse);
    expect(courseStore.progress).toEqual(mockProgress);
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it('completes part and updates backend', async () => {
    const courseStore = useCourseStore();
    const authStore = useAuthStore();
    
    authStore.user = { id: '1', name: 'Test User', email: 'test@example.com', role: 'student', avatarInitials: 'TU' };
    courseStore.progress = { 'p_1': 'in_progress' };

    await courseStore.completePart('p_1');

    expect(courseStore.progress['p_1']).toBe('completed');
    expect(api.post).toHaveBeenCalledWith('/courses/progress/p_1', {
      userId: '1',
      status: 'COMPLETED'
    });
  });
});
