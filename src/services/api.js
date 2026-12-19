const API_BASE = '/api';

/**
 * Universal fetch wrapper with error handling and optional auth header
 */
async function request(endpoint, options = {}) {
  const { skipAuth = false, userType, token: explicitToken, headers: customHeaders, ...fetchOptions } = options;
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(customHeaders || {})
  };

  if (!skipAuth) {
    const token = explicitToken || (userType === 'student' ? localStorage.getItem('disha_student_token') : localStorage.getItem('disha_admin_token'));
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(url, {
    ...fetchOptions,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.message || `Request failed with status ${response.status}`;
    const err = new Error(errorMsg);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  /**
   * Health check
   */
  async checkHealth() {
    return request('/health');
  },

  /**
   * Admin Login
   */
  async login(email, password) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },

  /**
   * Get Current Admin Profile
   */
  async getMe(token) {
    return request('/auth/me', {
      method: 'GET',
      token
    });
  },

  /**
   * Student Registration
   */
  async studentRegister(name, email, password) {
    return request('/auth/user/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
  },

  /**
   * Student OTP Verification
   */
  async studentVerifyOtp(email, otp, fcmToken = null) {
    const payload = { email, otp };
    if (fcmToken) {
      payload.fcmToken = fcmToken;
    }
    return request('/auth/user/verify-otp', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  /**
   * Student Resend OTP
   */
  async studentResendOtp(email) {
    return request('/auth/user/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  /**
   * Student Login
   */
  async studentLogin(email, password) {
    return request('/auth/user/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },

  /**
   * DISHA AI Chatbot (public endpoint — never attaches admin token)
   */
  async sendChatMessage(message, history = []) {
    return request('/chat', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ message, history })
    });
  },

  /**
   * Admin Career Assessment Management
   */
  async getCareerQuestions(params = {}) {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.append('status', params.status);
    if (params.section && params.section !== 'all') query.append('section', params.section);
    if (params.search) query.append('search', params.search);

    const queryString = query.toString();
    const endpoint = queryString ? `/admin/career-assessment/questions?${queryString}` : '/admin/career-assessment/questions';
    return request(endpoint);
  },

  async createCareerQuestion(data) {
    return request('/admin/career-assessment/questions', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async getCareerQuestionById(id) {
    return request(`/admin/career-assessment/questions/${id}`);
  },

  async updateCareerQuestion(id, data) {
    return request(`/admin/career-assessment/questions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  async deleteCareerQuestion(id) {
    return request(`/admin/career-assessment/questions/${id}`, {
      method: 'DELETE'
    });
  },

  async updateCareerQuestionStatus(id, status) {
    return request(`/admin/career-assessment/questions/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  },

  async publishCareerQuestions(data = {}) {
    return request('/admin/career-assessment/publish', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async previewCareerQuestions(params = {}) {
    const query = new URLSearchParams();
    if (params.includeDrafts) query.append('includeDrafts', 'true');
    const queryString = query.toString();
    const endpoint = queryString ? `/admin/career-assessment/preview?${queryString}` : '/admin/career-assessment/preview';
    return request(endpoint);
  }
};

export default api;
