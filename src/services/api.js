// REST API Client for Smart Student Tracker Microservice
const API_BASE_URL = 'http://localhost:5000/api';

// Helper to retrieve auth header
const getAuthHeaders = () => {
  const token = localStorage.getItem('sst_token');
  const demoRole = localStorage.getItem('sst_role') || 'student';
  const headers = {
    'Content-Type': 'application/json'
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Demo fallback identifier header
  const demoIdentifierMap = {
    admin: 'ADM-01',
    teacher: 'FAC-ISE-101',
    student: '1MS21IS001'
  };
  headers['x-demo-user-identifier'] = demoIdentifierMap[demoRole] || '1MS21IS001';

  return headers;
};

// Safe fetch wrapper with fallback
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
      throw new Error(json.message || `Request failed with status ${res.status}`);
    }
    return json;
  } catch (err) {
    console.warn(`[API Notice] ${options.method || 'GET'} ${endpoint} using local reactive fallback:`, err.message);
    throw err;
  }
}

export const api = {
  // Auth & Profile
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  getMe: () => request('/auth/me'),
  updateProfile: (data) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
  sendTestGmail: () => request('/auth/test-gmail', { method: 'POST' }),

  // Classrooms & Materials
  getClassrooms: () => request('/classrooms'),
  getClassroomById: (id) => request(`/classrooms/${id}`),
  createClassroom: (data) => request('/classrooms', { method: 'POST', body: JSON.stringify(data) }),
  joinClassroom: (classCode) => request('/classrooms/join', { method: 'POST', body: JSON.stringify({ classCode }) }),
  createMaterial: (classroomId, data) => request(`/classrooms/${classroomId}/materials`, { method: 'POST', body: JSON.stringify(data) }),
  addComment: (materialId, content) => request(`/classrooms/materials/${materialId}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),

  // Reminders & Notifications
  getReminders: () => request('/reminders'),
  sendReminder: (data) => request('/reminders/send', { method: 'POST', body: JSON.stringify(data) }),
  triggerShortageAlerts: () => request('/reminders/trigger-shortage-alerts', { method: 'POST' }),
  scanSubjectShortages: () => request('/reminders/scan-subject-shortages', { method: 'POST' }),
  markReminderRead: (id) => request(`/reminders/${id}/read`, { method: 'PUT' }),
  clearReminders: () => request('/reminders', { method: 'DELETE' }),

  // Attendance
  markAttendance: (data) => request('/attendance/mark', { method: 'POST', body: JSON.stringify(data) }),
  getStudentAttendance: (studentId) => request(studentId ? `/attendance/student/${studentId}` : '/attendance/student'),

  // Marks & Grading
  updateMarks: (data) => request('/marks/update', { method: 'PUT', body: JSON.stringify(data) }),
  getStudentMarks: (studentId) => request(studentId ? `/marks/student/${studentId}` : '/marks/student'),

  // Calculators
  predictAttendance: (data) => request('/calculators/attendance-predict', { method: 'POST', body: JSON.stringify(data) }),
  calculateSgpaCgpa: (data) => request('/calculators/sgpa-cgpa', { method: 'POST', body: JSON.stringify(data) }),

  // AI Academic Engine
  chatWithAi: (data) => request('/ai/chat', { method: 'POST', body: JSON.stringify(data) }),
  analyzeClassroomPdf: (data) => {
    if (typeof FormData !== 'undefined' && data instanceof FormData) {
      const headers = getAuthHeaders();
      delete headers['Content-Type'];
      return fetch('http://localhost:5000/api/ai/analyze-classroom-pdf', {
        method: 'POST',
        headers,
        body: data
      }).then(r => r.json());
    }
    return request('/ai/analyze-classroom-pdf', { method: 'POST', body: JSON.stringify(data) });
  },
  autoNotifyShortageAndMarks: (data = {}) => request('/ai/auto-notify-shortage-and-marks', { method: 'POST', body: JSON.stringify(data) }),
  summarizeNote: (data) => request('/ai/summarize-note', { method: 'POST', body: JSON.stringify(data) }),
  generateQuiz: (data) => request('/ai/generate-quiz', { method: 'POST', body: JSON.stringify(data) }),
  getRiskAnalysis: () => request('/ai/risk-analysis'),
  sendRecoveryPlan: (data) => request('/ai/send-recovery-plan', { method: 'POST', body: JSON.stringify(data) })
};
