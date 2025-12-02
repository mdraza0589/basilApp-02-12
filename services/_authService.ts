// app/services/_authService.ts

import api from './_api';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface RegisterData {
  name: string;
  email: string;
  phone: string;
  password: string;
  password_confirmation?: string;
}

interface LoginData {
  email: string;
  password: string;
}

/**
 * Logout function
 * @param forceLocalOnly - if true, skip calling API (use for invalid user/token)
 */
export const logoutUser = async (forceLocalOnly = false) => {
  try {
    if (!forceLocalOnly) {
      await api.post('/logout'); // Only call API if user/token is valid
    }
  } catch (error) {
    console.warn(
      'Logout API failed (probably unauthenticated), clearing local session anyway.'
    );
  } finally {
    // Always clear local storage
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    console.log('User logged out locally.');
  }
};


/**
 * Auto-logout if server returns invalid user / token
 */
const autoLogoutIfInvalid = async (error: any) => {
  const status = error?.response?.status;
  const message = error?.response?.data?.message?.toLowerCase() || '';

  const shouldLogout =
    status === 401 || // Unauthorized
    status === 403 || // Forbidden
    status === 404 || // User not found
    message.includes('user not found') ||
    message.includes('token invalid') ||
    message.includes('token expired');

  if (shouldLogout) {
    console.log('Auto logout triggered due to invalid user or token.');
    // Force local-only logout to avoid 401 from /logout API
    await logoutUser(true);
  }
};

/**
 * Register User
 */
export const registerUser = async (data: RegisterData) => {
  try {
    const response = await api.post('/register', data);

    // Save token and user locally if registration success
    if (response.data?.token) {
      await AsyncStorage.setItem('token', response.data.token);
    }
    if (response.data?.user) {
      await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
    }

    return response.data;
  } catch (error: any) {
    await autoLogoutIfInvalid(error);
    throw error;
  }
};

/**
 * Login User
 */
export const loginUser = async (data: LoginData) => {
  try {
    const response = await api.post('/login', data);

    // Save token and user locally
    if (response.data?.token) {
      await AsyncStorage.setItem('token', response.data.token);
    }
    if (response.data?.user) {
      await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
    }

    return response.data;
  } catch (error: any) {
    await autoLogoutIfInvalid(error);
    throw error;
  }
};
