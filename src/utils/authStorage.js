import { clearItem, getItem } from './localStore';

export const AUTH_SESSION_KEY = 'auth_session';

export const readAuthSession = () => {
  if (!getItem('auth_token')) return null;
  try {
    let raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) {
      raw = sessionStorage.getItem(AUTH_SESSION_KEY);
      if (raw) {
        localStorage.setItem(AUTH_SESSION_KEY, raw);
        sessionStorage.removeItem(AUTH_SESSION_KEY);
      }
    }
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const persistAuthSession = (sessionUser) => {
  if (sessionUser?.user) {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sessionUser));
  } else {
    localStorage.removeItem(AUTH_SESSION_KEY);
  }
};

export const clearAuthCredentials = () => {
  clearItem('auth_token');
  localStorage.removeItem(AUTH_SESSION_KEY);
  try {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
  } catch {
    /* legacy sessionStorage */
  }
};

export const isAuthGraphQLError = (error) => {
  if (!error) return false;
  const status = error.networkError?.statusCode;
  if (status === 401 || status === 403) return true;
  const messages = [
    ...(error.graphQLErrors || []).map((e) => e.message || ''),
    error.message || '',
  ].join(' ');
  return /unauthorized|invalid token|jwt expired|authentication/i.test(messages);
};