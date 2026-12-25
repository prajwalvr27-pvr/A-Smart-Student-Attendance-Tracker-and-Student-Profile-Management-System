// REST API Client for Smart Student Tracker Microservice (same-origin /api via Vite proxy & Express unified server)
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Helper to retrieve auth header
const getAuthHeaders = () => {
  const token = localStorage.getItem('sst_token');
  const effectiveRole = localStorage.getItem('sst_auth_role') || localStorage.getItem('sst_role') || 'student';
  const activeEmail = localStorage.getItem('sst_active_student_email');
  const activeUsn = localStorage.getItem('sst_active_student_usn');
  const activeTeacher = localStorage.getItem('sst_active_teacher_id') || 'FAC-ISE-101';

  const headers = {
    'Content-Type': 'application/json'
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Fallback identifier header matching authenticated user (Admin keeps Admin@123 even when inspecting views)
  const demoIdentifierMap = {
    admin: 'Admin@123',
    teacher: activeTeacher,
    student: activeEmail || activeUsn || '4SU24IS001'
  };
  headers['x-demo-user-identifier'] = demoIdentifierMap[effectiveRole] || activeUsn || '4SU24IS001';

  return headers;
};

// Safe fetch wrapper with error status propagation
async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    ...getAuthHeaders(),
    ...(options.headers || {})
  };

  try {
    const res = await fetch(url, { ...options, headers });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(json.message || `Request failed with status ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return json;
  } catch (err) {
    if (!err.status) {
      console.warn(`[API Notice] ${options.method || 'GET'} ${endpoint} network unavailable:`, err.message);
    }
    throw err;
  }
}

export const api = {
  // Auth & Profile & Admin DB Governance
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  googleLogin: (payload) => request('/auth/google', { method: 'POST', body: JSON.stringify(payload) }),
  getOtpStatus: () => request('/auth/otp/status'),
  sendOtp: (payload) => request('/auth/otp/send', { method: 'POST', body: JSON.stringify(payload) }),
  verifyOtp: (payload) => request('/auth/otp/verify', { method: 'POST', body: JSON.stringify(payload) }),
  signup: (payload) => request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me'),
  getStudentDashboard: (studentId) => request(studentId ? `/auth/student-dashboard?usn=${encodeURIComponent(studentId)}` : '/auth/student-dashboard'),
  getAllStudents: () => request('/auth/students'),
  createStudent: (data) => request('/auth/students', { method: 'POST', body: JSON.stringify(data) }),
  updateStudent: (identifier, data) => request(`/auth/students/${encodeURIComponent(identifier)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteStudent: (identifier) => request(`/auth/students/${encodeURIComponent(identifier)}`, { method: 'DELETE' }),
  getTeachers: () => request('/auth/teachers'),
  createTeacher: (data) => request('/auth/teachers', { method: 'POST', body: JSON.stringify(data) }),
  updateTeacher: (id, data) => request(`/auth/teachers/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTeacher: (id) => request(`/auth/teachers/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getAllUsers: () => request('/auth/users'),
  createUserByAdmin: (data) => request('/auth/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUserByAdmin: (id, data) => request(`/auth/users/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUserByAdmin: (id) => request(`/auth/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  resetUserPassword: (id, password) => request(`/auth/users/${encodeURIComponent(id)}/password`, { method: 'PUT', body: JSON.stringify({ password }) }),
  updateProfile: (data) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
  sendTestGmail: () => request('/auth/test-gmail', { method: 'POST' }),

  // Classrooms & Materials
  getClassrooms: () => request('/classrooms'),
  getClassroomById: (id) => request(`/classrooms/${encodeURIComponent(id)}`),
  createClassroom: (data) => request('/classrooms', { method: 'POST', body: JSON.stringify(data) }),
  updateClassroom: (id, data) => request(`/classrooms/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteClassroom: (id) => request(`/classrooms/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  joinClassroom: (classCode) => request('/classrooms/join', { method: 'POST', body: JSON.stringify({ classCode }) }),
  createMaterial: async (classroomId, data) => {
    if (typeof FormData !== 'undefined' && data instanceof FormData) {
      const headers = getAuthHeaders();
      delete headers['Content-Type'];
      const res = await fetch(`${API_BASE_URL}/classrooms/${encodeURIComponent(classroomId)}/materials`, {
        method: 'POST',
        headers,
        body: data
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || `Upload failed (${res.status})`);
      return json;
    }
    return request(`/classrooms/${encodeURIComponent(classroomId)}/materials`, { method: 'POST', body: JSON.stringify(data) });
  },
  updateMaterial: (materialId, data) => request(`/classrooms/materials/${encodeURIComponent(materialId)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMaterial: (materialId) => request(`/classrooms/materials/${encodeURIComponent(materialId)}`, { method: 'DELETE' }),
  addComment: (materialId, content) => request(`/classrooms/materials/${materialId}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),
  updateComment: (commentId, content) => request(`/classrooms/comments/${encodeURIComponent(commentId)}`, { method: 'PUT', body: JSON.stringify({ content }) }),
  deleteComment: (commentId) => request(`/classrooms/comments/${encodeURIComponent(commentId)}`, { method: 'DELETE' }),

  // Reminders & Notifications
  getReminders: (scope) => request(scope ? `/reminders?scope=${encodeURIComponent(scope)}` : '/reminders'),
  sendReminder: (data) => request('/reminders/send', { method: 'POST', body: JSON.stringify(data) }),
  triggerShortageAlerts: () => request('/reminders/trigger-shortage-alerts', { method: 'POST' }),
  scanSubjectShortages: () => request('/reminders/scan-subject-shortages', { method: 'POST' }),
  markReminderRead: (id) => request(`/reminders/${id}/read`, { method: 'PUT' }),
  updateReminder: (id, data) => request(`/reminders/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteReminder: (id) => request(`/reminders/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clearReminders: (scope) => request(scope ? `/reminders?scope=${encodeURIComponent(scope)}` : '/reminders', { method: 'DELETE' }),

  // Attendance
  markAttendance: (data) => request('/attendance/mark', { method: 'POST', body: JSON.stringify(data) }),
  markSingleAttendance: (data) => request('/attendance/mark-single', { method: 'POST', body: JSON.stringify(data) }),
  createAttendanceRecord: (data) => request('/attendance/record', { method: 'POST', body: JSON.stringify(data) }),
  updateAttendanceRecord: (id, data) => request(`/attendance/record/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAttendanceRecord: (id) => request(`/attendance/record/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getStudentAttendance: (studentId) => request(studentId ? `/attendance/student/${studentId}` : '/attendance/student'),

  // Marks & Grading
  updateMarks: (data) => request('/marks/update', { method: 'PUT', body: JSON.stringify(data) }),
  bulkUpdateMarks: (data) => request('/marks/bulk-update', { method: 'PUT', body: JSON.stringify(data) }),
  notifyIneligibleMarks: (data) => request('/marks/notify-ineligible', { method: 'POST', body: JSON.stringify(data) }),
  deleteMarkRecord: (usn, subjectCode) => request(`/marks/${encodeURIComponent(usn)}/${encodeURIComponent(subjectCode)}`, { method: 'DELETE' }),
  getStudentMarks: (studentId) => request(studentId ? `/marks/student/${studentId}` : '/marks/student'),

  // Calculators
  predictAttendance: (data) => request('/calculators/attendance-predict', { method: 'POST', body: JSON.stringify(data) }),
  calculateSgpaCgpa: (data) => request('/calculators/sgpa-cgpa', { method: 'POST', body: JSON.stringify(data) }),

  // AI Academic Engine
  getAiStatus: () => request('/ai/status'),
  chatWithAi: (data) => request('/ai/chat', { method: 'POST', body: JSON.stringify(data) }),
  analyzeClassroomPdf: async (data) => {
    if (typeof FormData !== 'undefined' && data instanceof FormData) {
      const headers = getAuthHeaders();
      delete headers['Content-Type'];
      const res = await fetch(`${API_BASE_URL}/ai/analyze-classroom-pdf`, {
        method: 'POST',
        headers,
        body: data
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || `Analysis failed (${res.status})`);
      return json;
    }
    return request('/ai/analyze-classroom-pdf', { method: 'POST', body: JSON.stringify(data) });
  },
  autoNotifyShortageAndMarks: (data = {}) => request('/ai/auto-notify-shortage-and-marks', { method: 'POST', body: JSON.stringify(data) }),
  summarizeNote: (data) => request('/ai/summarize-note', { method: 'POST', body: JSON.stringify(data) }),
  generateQuiz: (data) => request('/ai/generate-quiz', { method: 'POST', body: JSON.stringify(data) }),
  getRiskAnalysis: () => request('/ai/risk-analysis'),
  sendRecoveryPlan: (data) => request('/ai/send-recovery-plan', { method: 'POST', body: JSON.stringify(data) })
};
