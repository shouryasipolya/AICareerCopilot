const API_BASE = '/api/v1';

// Token helpers
export const getToken = () => localStorage.getItem('career_copilot_token');
export const setToken = (token) => localStorage.setItem('career_copilot_token', token);
export const removeToken = () => localStorage.removeItem('career_copilot_token');

function extractErrorMessage(data, fallbackStatusText) {
  if (!data) return fallbackStatusText || 'An unexpected error occurred.';
  if (typeof data === 'string') return data;
  if (Array.isArray(data.detail)) {
    return data.detail.map((item) => item.msg || JSON.stringify(item)).join('; ');
  }
  return data.detail || data.message || fallbackStatusText || 'An unexpected error occurred.';
}

// Reusable fetch wrapper
async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    ...options.headers,
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    if (!endpoint.includes('/auth/login') && !endpoint.includes('/auth/register')) {
      removeToken();
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const err = new Error(extractErrorMessage(data, response.statusText));
    err.status = response.status;
    err.errorCode = typeof data === 'object' ? data?.error_code : undefined;
    throw err;
  }

  return data;
}

export const aiApi = {
  getStatus: () => request('/ai/status', { method: 'GET' }),
};

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me', { method: 'GET' }),
};

export const dashboardApi = {
  getOverview: () => request('/dashboard/overview', { method: 'GET' }),
};

export const profileApi = {
  getProfile: () => request('/profile/me', { method: 'GET' }),
  updateProfile: (payload) => request('/profile/me', { method: 'PUT', body: JSON.stringify(payload) }),
};

export const resumeApi = {
  uploadResume: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/resume/upload', {
      method: 'POST',
      body: formData,
    });
  },
  getHistory: () => request('/resume/history', { method: 'GET' }),
  getDetail: (id) => request(`/resume/${id}`, { method: 'GET' }),
  deleteResume: (id) => request(`/resume/${id}`, { method: 'DELETE' }),
};

export const careerApi = {
  analyzeCareer: (payload = {}) => request('/career/', { method: 'POST', body: JSON.stringify(payload) }),
  getHistory: () => request('/career/history', { method: 'GET' }),
};

export const roadmapApi = {
  generateRoadmap: (payload) => request('/roadmap/generate', { method: 'POST', body: JSON.stringify(payload) }),
  getCurrent: () => request('/roadmap/current', { method: 'GET' }),
  getHistory: () => request('/roadmap/history', { method: 'GET' }),
  getById: (id) => request(`/roadmap/${id}`, { method: 'GET' }),
  deleteRoadmap: (id) => request(`/roadmap/${id}`, { method: 'DELETE' }),
  toggleTask: (taskId, completed, roadmapId = null) =>
    request('/roadmap/toggle-task', {
      method: 'POST',
      body: JSON.stringify({ task_id: taskId, completed, roadmap_id: roadmapId }),
    }),
};

export const interviewApi = {
  startSession: (payload) => request('/interview/start', { method: 'POST', body: JSON.stringify(payload) }),
  evaluateAnswer: (payload) => request('/interview/evaluate', { method: 'POST', body: JSON.stringify(payload) }),
  getHistory: () => request('/interview/history', { method: 'GET' }),
  getDetail: (id) => request(`/interview/${id}`, { method: 'GET' }),
  deleteSession: (id) => request(`/interview/${id}`, { method: 'DELETE' }),
};

export const chatApi = {
  getHistory: () => request('/chat/history', { method: 'GET' }),
  sendMessage: (message) =>
    request('/chat/message', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  clearHistory: () => request('/chat/history', { method: 'DELETE' }),
};

export const jobsApi = {
  getJobs: (query = 'software engineer', limit = 12) =>
    request(`/jobs/?query=${encodeURIComponent(query)}&limit=${limit}`, { method: 'GET' }),
};
