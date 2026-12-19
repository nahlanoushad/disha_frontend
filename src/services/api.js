const API_BASE = '/api';

/**
 * Universal fetch wrapper with error handling and optional auth header
 */
async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const token = options.skipAuth
    ? null
    : (options.token || localStorage.getItem('disha_admin_token'));
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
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
   * Get all categories with optional search, filtering, and pagination
   */
  async getCategories(params = {}) {
    const query = new URLSearchParams();
    if (params.search) query.append('search', params.search);
    if (params.status && params.status !== 'all') query.append('status', params.status);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    
    const queryString = query.toString();
    const endpoint = queryString ? `/categories?${queryString}` : '/categories';
    return request(endpoint);
  },

  /**
   * Get category by ID
   */
  async getCategoryById(id) {
    return request(`/categories/${id}`);
  },

  /**
   * Create category
   */
  async createCategory(data) {
    return request('/categories', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  /**
   * Update category
   */
  async updateCategory(id, data) {
    return request(`/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  /**
   * Delete category
   */
  async deleteCategory(id) {
    return request(`/categories/${id}`, {
      method: 'DELETE'
    });
  },

  /**
   * Get all courses with optional search, filtering, and pagination
   */
  async getCourses(params = {}) {
    const query = new URLSearchParams();
    if (params.search) query.append('search', params.search);
    if (params.status && params.status !== 'all') query.append('status', params.status);
    if (params.category && params.category !== 'all') query.append('category', params.category);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    
    const queryString = query.toString();
    const endpoint = queryString ? `/courses?${queryString}` : '/courses';
    return request(endpoint);
  },

  /**
   * Get course by ID
   */
  async getCourseById(id) {
    return request(`/courses/${id}`);
  },

  /**
   * Create course
   */
  async createCourse(data) {
    return request('/courses', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  /**
   * Update course
   */
  async updateCourse(id, data) {
    return request(`/courses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  /**
   * Delete course
   */
  async deleteCourse(id) {
    return request(`/courses/${id}`, {
      method: 'DELETE'
    });
  },

  /**
   * Get all entrance exams with optional search, filtering, and pagination
   */
  async getEntranceExams(params = {}) {
    const query = new URLSearchParams();
    if (params.search) query.append('search', params.search);
    if (params.status && params.status !== 'all') query.append('status', params.status);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    
    const queryString = query.toString();
    const endpoint = queryString ? `/entrance-exams?${queryString}` : '/entrance-exams';
    return request(endpoint);
  },

  /**
   * Get entrance exam by ID
   */
  async getEntranceExamById(id) {
    return request(`/entrance-exams/${id}`);
  },

  /**
   * Create entrance exam
   */
  async createEntranceExam(data) {
    return request('/entrance-exams', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  /**
   * Update entrance exam
   */
  async updateEntranceExam(id, data) {
    return request(`/entrance-exams/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  /**
   * Delete entrance exam
   */
  async deleteEntranceExam(id) {
    return request(`/entrance-exams/${id}`, {
      method: 'DELETE'
    });
  },

  /**
   * Get all students with optional search, filtering, and pagination
   */
  async getStudents(params = {}) {
    const query = new URLSearchParams();
    if (params.search) query.append('search', params.search);
    if (params.status && params.status !== 'all') query.append('status', params.status);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    
    const queryString = query.toString();
    const endpoint = queryString ? `/admin/students?${queryString}` : '/admin/students';
    return request(endpoint);
  },

  /**
   * Get student by ID
   */
  async getStudentById(id) {
    return request(`/admin/students/${id}`);
  },

  /**
   * Update student status
   */
  async updateStudentStatus(id, status) {
    return request(`/admin/students/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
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
  },

  /**
   * Admin Dashboard Live Summary & Metrics
   */
  async getDashboardSummary() {
    return request('/admin/dashboard/summary');
  },

  /**
   * Admin Support Requests / Inquiries
   */
  async getInquiries(params = {}) {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.search) query.append('search', params.search);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    const qs = query.toString();
    return request(qs ? `/admin/dashboard/inquiries?${qs}` : '/admin/dashboard/inquiries');
  },

  async updateInquiryStatus(id, data) {
    return request(`/admin/dashboard/inquiries/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  /**
   * Live Colleges Management
   */
  async getColleges(params = {}) {
    const query = new URLSearchParams();
    if (params.search) query.append('search', params.search);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.type) query.append('type', params.type);
    if (params.district) query.append('district', params.district);
    const qs = query.toString();
    return request(qs ? `/colleges?${qs}` : '/colleges');
  },

  async getCollegeById(id) {
    return request(`/colleges/${id}`);
  },

  async createCollege(data) {
    return request('/colleges', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async updateCollege(id, data) {
    return request(`/colleges/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  async deleteCollege(id) {
    return request(`/colleges/${id}`, {
      method: 'DELETE'
    });
  },

  /**
   * Sub-Admin Invitation Management
   */
  async createAdminInvitation(data) {
    return request('/admin/invitations', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async getAdminInvitations(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.search) query.append('search', params.search);
    if (params.status && params.status !== 'all') query.append('status', params.status);
    const qs = query.toString();
    return request(qs ? `/admin/invitations?${qs}` : '/admin/invitations');
  },

  async verifyAdminInvitation(token) {
    const qs = new URLSearchParams({ token: token || '' }).toString();
    return request(`/admin/invitations/verify?${qs}`, {
      method: 'GET',
      skipAuth: true
    });
  },

  async acceptAdminInvitation(data) {
    return request('/admin/invitations/accept', {
      method: 'POST',
      body: JSON.stringify(data),
      skipAuth: true
    });
  },

  async resendAdminInvitation(id) {
    return request(`/admin/invitations/${id}/resend`, {
      method: 'POST'
    });
  },

  async revokeAdminInvitation(id) {
    return request(`/admin/invitations/${id}/revoke`, {
      method: 'PATCH'
    });
  },

  /**
   * Sub-Admin Management (Super Admin only)
   */
  async getSubAdmins(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.search) query.append('search', params.search);
    if (params.status && params.status !== 'all') query.append('status', params.status);
    if (params.collegeId && params.collegeId !== 'all') query.append('collegeId', params.collegeId);
    const qs = query.toString();
    return request(qs ? `/admin/sub-admins?${qs}` : '/admin/sub-admins');
  },

  async getSubAdminById(id) {
    return request(`/admin/sub-admins/${id}`);
  },

  async updateSubAdmin(id, data) {
    return request(`/admin/sub-admins/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  async updateSubAdminPermissions(id, permissions) {
    return request(`/admin/sub-admins/${id}/permissions`, {
      method: 'PATCH',
      body: JSON.stringify({ permissions })
    });
  },

  async updateSubAdminStatus(id, status) {
    return request(`/admin/sub-admins/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  },

  async updateSubAdminCollege(id, assignedCollege) {
    return request(`/admin/sub-admins/${id}/college`, {
      method: 'PATCH',
      body: JSON.stringify({ assignedCollege })
    });
  },

  /**
   * Admin-Scoped Colleges & CBAC Stage 2 Assignment APIs
   */
  async getAdminColleges(params = {}) {
    const query = new URLSearchParams();
    if (params.search) query.append('search', params.search);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.type) query.append('type', params.type);
    if (params.district) query.append('district', params.district);
    const qs = query.toString();
    return request(qs ? `/admin/colleges?${qs}` : '/admin/colleges');
  },

  async getAdminCollegeById(id) {
    return request(`/admin/colleges/${id}`);
  },

  async assignStudentCollege(id, affiliatedCollege) {
    return request(`/admin/students/${id}/college`, {
      method: 'PATCH',
      body: JSON.stringify({ affiliatedCollege })
    });
  },

  async assignInquiryCollege(id, collegeId) {
    return request(`/admin/dashboard/inquiries/${id}/college`, {
      method: 'PATCH',
      body: JSON.stringify({ collegeId })
    });
  },

  /**
   * Audit Logs (Super Admin only, read-only)
   */
  async getAuditLogs(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.search && String(params.search).trim()) query.append('search', String(params.search).trim());
    if (params.module && params.module !== 'all') query.append('module', params.module);
    if (params.action && params.action !== 'all') query.append('action', params.action);
    if (params.collegeId && params.collegeId !== 'all') query.append('collegeId', params.collegeId);
    if (params.fromDate) query.append('fromDate', params.fromDate);
    if (params.toDate) query.append('toDate', params.toDate);
    const qs = query.toString();
    return request(qs ? `/admin/audit-logs?${qs}` : '/admin/audit-logs');
  },

  async getAuditLogById(id) {
    return request(`/admin/audit-logs/${id}`);
  }
};

export default api;
