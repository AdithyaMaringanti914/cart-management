import { api } from './api';
import type { User, AuthResponse } from '../types';

export const authService = {
  /**
   * Customer / Admin Login
   */
  async login(credentials: { email: string; password: string }): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/api/auth/login', credentials);
    const data = response.data;
    localStorage.setItem('freshcart_token', data.accessToken);
    localStorage.setItem('freshcart_user', JSON.stringify(data.user));
    return data;
  },

  /**
   * Customer Registration
   */
  async register(details: { fullName: string; email: string; password: string }): Promise<User> {
    const response = await api.post<User>('/api/auth/register', details);
    return response.data;
  },

  /**
   * Get profile of current user
   */
  async getCurrentUser(): Promise<User> {
    const response = await api.get<User>('/api/users/me');
    return response.data;
  },

  /**
   * Logout user
   */
  logout() {
    localStorage.removeItem('freshcart_token');
    localStorage.removeItem('freshcart_user');
  }
};
