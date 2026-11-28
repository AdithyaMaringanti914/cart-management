import { api } from './api';
import type { User } from '../types';

export const userService = {
  /**
   * Fetch current authenticated user profile
   */
  async getProfile(): Promise<User> {
    const response = await api.get<User>('/api/users/me');
    return response.data;
  },

  /**
   * Update authenticated user's profile (Full name)
   */
  async updateProfile(fullName: string): Promise<User> {
    const response = await api.put<User>('/api/users/me', { fullName });
    // Update cached user in localStorage if exists
    const stored = localStorage.getItem('freshcart_user');
    if (stored) {
      try {
        const u = JSON.parse(stored);
        u.fullName = response.data.fullName;
        localStorage.setItem('freshcart_user', JSON.stringify(u));
      } catch {
        // ignore JSON parse error
      }
    }
    return response.data;
  },
};
