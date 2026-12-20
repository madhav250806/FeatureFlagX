import axiosClient from './axiosClient';
import { USE_MOCK } from '../config';
import { clone, delay, mockUsers } from '../mock/mockData';

/**
 * Authenticates a user with email and password.
 * Returns { token, user }.
 */
export async function login(credentials) {
  if (USE_MOCK) {
    await delay();
    const email = (credentials.email || '').trim().toLowerCase();
    const password = credentials.password || '';
    const found = mockUsers.find(
      (u) => u.email.toLowerCase() === email && u.password === password
    );

    if (!found) {
      const error = new Error('Invalid email or password. Try admin@featureflagx.io / password123.');
      error.status = 401;
      throw error;
    }

    const { password: _, ...safeUser } = found;
    return {
      token: `mock-jwt-${safeUser.id}-${Date.now()}`,
      user: clone(safeUser),
    };
  }

  const { data } = await axiosClient.post('/auth/login', credentials);
  return data;
}

/**
 * Registers a new user account and returns { token, user }.
 */
export async function register(payload) {
  if (USE_MOCK) {
    await delay();
    const email = (payload.email || '').trim().toLowerCase();
    const exists = mockUsers.some((u) => u.email.toLowerCase() === email);
    if (exists) {
      const error = new Error('An account with this email already exists.');
      error.status = 409;
      throw error;
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      name: payload.name.trim(),
      email,
      password: payload.password,
      role: payload.role || 'DEVELOPER',
    };
    mockUsers.push(newUser);

    const { password: _, ...safeUser } = newUser;
    return {
      token: `mock-jwt-${safeUser.id}-${Date.now()}`,
      user: clone(safeUser),
    };
  }

  const { data } = await axiosClient.post('/auth/register', payload);
  return data;
}
