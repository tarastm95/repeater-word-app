import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Базовий URL API
// Для емулятора Android: 'http://10.0.2.2:8000/api/v1'
// Для емулятора iOS: 'http://localhost:8000/api/v1'
// Для реального пристрою: 'http://YOUR_COMPUTER_IP:8000/api/v1'
// Приклад: 'http://192.168.1.100:8000/api/v1' (замініть на IP вашого комп'ютера)

// Отримуємо IP адресу з змінних середовища або використовуємо за замовчуванням
const getApiBaseUrl = () => {
  // Можна встановити через змінну середовища: EXPO_PUBLIC_API_URL
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  
  // Для веб-версії використовуємо localhost
  if (typeof window !== 'undefined') {
    return 'http://localhost:8000/api/v1';
  }
  
  // Для мобільних пристроїв - потрібно встановити IP адресу вашого комп'ютера
  // Змініть цю адресу на IP вашого комп'ютера в локальній мережі
  // Щоб дізнатися IP: на Linux/Mac - `ip addr` або `ifconfig`, на Windows - `ipconfig`
  // Поточна IP адреса (може змінитися): 192.168.0.109
  return __DEV__ 
    ? 'http://192.168.0.109:8000/api/v1'  // Development - ЗМІНІТЬ НА ВАШ IP ЯКЩО ПОТРІБНО!
    : 'https://your-production-server.com/api/v1'; // Production
};

const API_BASE_URL = getApiBaseUrl();

// Створюємо axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Для session authentication
});

// Функція для отримання CSRF токену
const getCsrfToken = async () => {
  if (typeof document !== 'undefined') {
    // Для веб-версії - отримуємо з cookies браузера
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
      const [name, value] = cookie.trim().split('=');
      if (name === 'csrftoken') {
        return decodeURIComponent(value);
      }
    }
  } else if (typeof AsyncStorage !== 'undefined') {
    // Для мобільної версії - зберігаємо в AsyncStorage
    try {
      const csrfToken = await AsyncStorage.getItem('csrftoken');
      return csrfToken;
    } catch (e) {
      return null;
    }
  }
  return null;
};

// Request interceptor для додавання cookies та CSRF токену
api.interceptors.request.use(
  async (config) => {
    // Додаємо cookies з AsyncStorage якщо є (для мобільної версії)
    if (typeof AsyncStorage !== 'undefined') {
      const cookies = await AsyncStorage.getItem('cookies');
      if (cookies) {
        config.headers.Cookie = cookies;
      }
    }
    
    // Додаємо CSRF токен для POST/PUT/PATCH/DELETE запитів
    if (['post', 'put', 'patch', 'delete'].includes(config.method?.toLowerCase())) {
      const csrfToken = await getCsrfToken();
      if (csrfToken) {
        config.headers['X-CSRFToken'] = csrfToken;
      } else {
        // Якщо токену немає, спробуємо отримати
        const token = await ensureCsrfToken();
        if (token) {
          config.headers['X-CSRFToken'] = token;
        }
      }
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor для обробки помилок та збереження cookies
api.interceptors.response.use(
  async (response) => {
    // Зберігаємо cookies якщо вони є в відповіді
    const setCookieHeader = response.headers['set-cookie'];
    if (setCookieHeader) {
      if (typeof AsyncStorage !== 'undefined') {
        // Для мобільної версії
        await AsyncStorage.setItem('cookies', setCookieHeader.join('; '));
      }
      
      // Витягуємо CSRF токен з cookies
      for (let cookie of setCookieHeader) {
        const match = cookie.match(/csrftoken=([^;]+)/);
        if (match) {
          const csrfToken = match[1];
          if (typeof document !== 'undefined') {
            // Для веб - вже в cookies браузера
          } else if (typeof AsyncStorage !== 'undefined') {
            await AsyncStorage.setItem('csrftoken', csrfToken);
          }
        }
      }
    }
    return response;
  },
  async (error) => {
    if (error.response?.status === 401) {
      // Очищаємо збережені дані при 401 помилці
      await AsyncStorage.removeItem('cookies');
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('isLoggedIn');
    }
    return Promise.reject(error);
  }
);

// API методи

// Функція для отримання CSRF токену з сервера (через GET запит)
const ensureCsrfToken = async () => {
  // Спочатку перевіряємо, чи є токен
  let token = await getCsrfToken();
  if (!token) {
    // Якщо немає, робимо GET запит для отримання
    try {
      await api.get('/auth/me/');
      token = await getCsrfToken();
    } catch (e) {
      // Якщо не авторизовані, спробуємо отримати токен через інший спосіб
      try {
        await api.get('/words/');
      } catch (e2) {
        // Ігноруємо помилки
      }
      token = await getCsrfToken();
    }
  }
  return token;
};

// Auth
export const authAPI = {
  login: async (username, password) => {
    // Отримуємо CSRF токен перед логіном
    await ensureCsrfToken();
    return api.post('/auth/login/', { username, password });
  },
  logout: () => api.post('/auth/logout/'),
  me: () => api.get('/auth/me/'),
};

// Words
export const wordsAPI = {
  list: (params) => api.get('/words/', { params }),
  create: (data) => api.post('/words/', data),
  get: (id) => api.get(`/words/${id}/`),
  update: (id, data) => api.patch(`/words/${id}/`, data),
  delete: (id) => api.delete(`/words/${id}/`),
  bulkCreate: (words) => api.post('/words/bulk_create/', { words }),
  generateAudio: (id) => api.post(`/words/${id}/generate-audio/`),
  regenerateTranslation: (id) => api.post(`/words/${id}/regenerate_translation/`),
  getAudio: (id) => api.get(`/words/${id}/audio/`),
};

// Playlists
export const playlistsAPI = {
  list: () => api.get('/playlists/'),
  create: (data) => api.post('/playlists/', data),
  get: (id) => api.get(`/playlists/${id}/`),
  update: (id, data) => api.patch(`/playlists/${id}/`, data),
  delete: (id) => api.delete(`/playlists/${id}/`),
  getItems: (id) => api.get(`/playlists/${id}/items/`),
  addItem: (id, wordIds) => {
    // Підтримуємо як один ID, так і масив ID
    const ids = Array.isArray(wordIds) ? wordIds : [wordIds];
    return api.post(`/playlists/${id}/items/`, { word_ids: ids });
  },
  deleteItem: (id, itemId) => api.delete(`/playlists/${id}/items_remove/`, { data: { item_id: itemId } }),
  getQueue: (id, params) => api.get(`/playlists/${id}/queue/`, { params }),
};

// Study
export const studyAPI = {
  startSession: (data) => api.post('/study/sessions/start/', data),
  listSessions: () => api.get('/study/sessions/'),
  getSession: (id) => api.get(`/study/sessions/${id}/`),
  logEvent: (id, data) => api.post(`/study/sessions/${id}/events/`, data),
};

export default api;

