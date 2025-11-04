// api.ts - Complete API Service
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      data: error.response?.data
    });
    
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    return Promise.reject({
      success: false,
      message: error.response?.data?.message || 'Network error occurred',
      status: error.response?.status,
      data: error.response?.data
    });
  }
);

// Type definitions
interface User {
  id: string;
  email: string;
  name: string;
  role: 'patient' | 'doctor';
}

interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'pending';
  symptoms: string;
  notes?: string;
  appointmentType: string;
}

interface MedicalRecord {
  id: string;
  patientId: string;
  title: string;
  description: string;
  fileType: string;
  fileSize: number;
  ipfsUrl: string;
  ipfsHash: string;
  uploadedAt: string;
  sharedWith: string[];
}

interface Patient {
  id: string;
  personalInfo: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
  };
  medicalHistory: {
    bloodGroup?: string;
    allergies: string[];
    currentMedications: string[];
  };
  emergencyContact: {
    name?: string;
    phone?: string;
    relationship?: string;
  };
}

interface Doctor {
  id: string;
  professionalInfo: {
    firstName: string;
    lastName: string;
    specialization: string;
    licenseNumber: string;
  };
  hospitalInfo: {
    name: string;
    address: string;
  };
  availability: {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    isAvailable: boolean;
  }[];
  consultationFee: number;
  rating: {
    average: number;
    totalReviews: number;
  };
}

interface DashboardStats {
  totalAppointments: number;
  upcomingAppointments: number;
  totalPatients: number;
  todayAppointments: number;
  completedAppointments: number;
  revenue: number;
}

// Health check and utility functions
export const healthAPI = {
  check: () => api.get<{ success: boolean; message: string; timestamp: string }>('/health'),
  getStats: () => api.get<{ success: boolean; data: any }>('/stats'),
};

export const authAPI = {
  login: (email: string, password: string) =>
    api.post<{ success: boolean; data: { user: User; token: string } }>('/auth/login', { email, password }),
  
  register: (data: any) => 
    api.post<{ success: boolean; data: { user: User; token: string } }>('/auth/register', data),
  
  verify: () => 
    api.get<{ success: boolean; data: { user: User } }>('/auth/verify'),
  
  logout: () => 
    api.post<{ success: boolean; message: string }>('/auth/logout'),
  
  forgotPassword: (email: string) =>
    api.post<{ success: boolean; message: string }>('/auth/forgot-password', { email }),
  
  resetPassword: (token: string, password: string) =>
    api.post<{ success: boolean; message: string }>('/auth/reset-password', { token, password }),
};

export const patientAPI = {
  // ✅ Profile creation method
  createProfile: (data: any) => 
    api.post<{ success: boolean; data: { patient: Patient } }>('/patients/profile', data),
  
  // Profile management
  getProfile: () => 
    api.get<{ success: boolean; data: { patient: Patient } }>('/patients/profile'),
  
  updateProfile: (data: any) => 
    api.put<{ success: boolean; data: { patient: Patient } }>('/patients/profile', data),
  
  // Medical records
  getMedicalRecords: () => 
    // Backend exposes patient records at /medical-records/patient/records
    api.get<{ success: boolean; data: { medicalRecords: MedicalRecord[] } }>(
      '/medical-records/patient/records'
    ),
  
  // Appointments
  getAppointments: () => 
    api.get<{ success: boolean; data: { appointments: Appointment[] } }>('/patients/appointments'),
  
  // Activity logs
  getActivityLogs: () => 
    api.get<{ success: boolean; data: { logs: any[] } }>('/patients/activity-logs'),
  
  // Emergency access
  requestEmergencyAccess: (doctorId: string) => 
    api.post<{ success: boolean; data: any }>(`/patients/emergency-access/${doctorId}`),
  
  // Shared records
  getSharedRecords: () => 
    api.get<{ success: boolean; data: { records: MedicalRecord[] } }>('/patients/shared-records'),
  
  // Dashboard stats for patients
  getDashboardStats: () => 
    api.get<{ success: boolean; data: { stats: any } }>('/patients/dashboard/stats'),
  
  // Update medical history
  updateMedicalHistory: (data: any) =>
    api.put<{ success: boolean; data: { patient: Patient } }>('/patients/medical-history', data),
};

export const doctorAPI = {
  // ✅ Profile creation method
  createProfile: (data: any) => 
    api.post<{ success: boolean; data: { doctor: Doctor } }>('/doctors/profile', data),
  
  // Profile management
  getProfile: () => 
    api.get<{ success: boolean; data: { doctor: Doctor } }>('/doctors/profile'),
  
  updateProfile: (data: any) => 
    api.put<{ success: boolean; data: { doctor: Doctor } }>('/doctors/profile', data),
  
  updateAvailability: (data: any) => 
    api.put<{ success: boolean; data: any }>('/doctors/availability', data),
  
  updateConsultationFee: (data: { fee: number }) => 
    api.put<{ success: boolean; data: { doctor: Doctor } }>('/doctors/consultation-fee', data),

  // Appointments
  getAppointments: (params?: { date?: string; status?: string }) => 
    api.get<{ success: boolean; data: { appointments: Appointment[] } }>('/doctors/appointments', { params }),
  
  updateAppointment: (id: string, data: any) => 
    api.put<{ success: boolean; data: { appointment: Appointment } }>(`/doctors/appointments/${id}`, data),

  // Patients & Medical Records
  getPatients: () => 
    api.get<{ success: boolean; data: { patients: Patient[] } }>('/doctors/patients'),
  
  getPatientRecords: (patientId: string) => 
    api.get<{ success: boolean; data: { records: MedicalRecord[] } }>(`/doctors/patients/${patientId}/records`),
  
  addMedicalRecord: (patientId: string, data: any) => 
    api.post<{ success: boolean; data: { record: MedicalRecord } }>(`/doctors/patients/${patientId}/records`, data),

  // Dashboard & Stats
  getDashboardStats: () => 
    api.get<{ success: boolean; data: DashboardStats }>('/doctors/dashboard/stats'),

  // Emergency access
  emergencyAccess: (patientId: string, data?: any) => 
    api.post<{ success: boolean; data: any }>(`/doctors/emergency-access/${patientId}`, data),

  // Search and discovery
  getAvailableDoctors: (params?: { specialization?: string; hospital?: string; city?: string; date?: string; time?: string }) => 
    api.get<{ success: boolean; data: { doctors: Doctor[] } }>('/doctors/available', { params }),
  
  getHospitals: () => 
    api.get<{ success: boolean; data: { hospitals: any[] } }>('/doctors/hospitals'),
  
  getSpecializations: () => 
    api.get<{ success: boolean; data: { specializations: any[] } }>('/doctors/specializations'),
  
  getSchedule: (date: string) => 
    api.get<{ success: boolean; data: { schedule: any } }>(`/doctors/schedule/${date}`),

  // Additional endpoints
  getDoctorById: (id: string) => 
    api.get<{ success: boolean; data: { doctor: Doctor } }>(`/doctors/${id}`),
  
  // Reviews and ratings
  getReviews: () => 
    api.get<{ success: boolean; data: { reviews: any[] } }>('/doctors/reviews'),
};

export const appointmentAPI = {
  // Patient appointment booking
  create: (data: any) => 
    api.post<{ success: boolean; data: { appointment: Appointment } }>('/appointments', data),
  
  getAvailableSlots: (doctorId: string, date: string) => 
    api.get<{ success: boolean; data: { slots: string[] } }>(`/appointments/available-slots/${doctorId}/${date}`),
  
  // Patient appointments
  getPatientAppointments: (patientId: string) => 
    api.get<{ success: boolean; data: { appointments: Appointment[] } }>(`/appointments/patient/${patientId}`),
  
  // Doctor appointments management
  getDoctorAppointments: (params?: any) => 
    api.get<{ success: boolean; data: { appointments: Appointment[] } }>('/appointments/doctor/appointments', { params }),
  
  updateAppointmentStatus: (id: string, data: any) => 
    api.put<{ success: boolean; data: { appointment: Appointment } }>(`/appointments/${id}/status`, data),
  
  updateAppointment: (id: string, data: any) => 
    api.put<{ success: boolean; data: { appointment: Appointment } }>(`/appointments/${id}`, data),
  
  // Appointment cancellation
  cancelAppointment: (id: string, data?: any) => 
    api.put<{ success: boolean; data: { appointment: Appointment } }>(`/appointments/${id}/cancel`, data),
  
  cancel: (id: string) => 
    api.put<{ success: boolean; data: { appointment: Appointment } }>(`/appointments/${id}/cancel`),
  
  // Doctor statistics
  getDoctorStats: () => 
    api.get<{ success: boolean; data: any }>('/appointments/doctor/stats'),
  
  // Doctor search
  getDoctors: (params?: any) => 
    api.get<{ success: boolean; data: { doctors: Doctor[] } }>('/appointments/doctors', { params }),
  
  // Additional endpoints
  rescheduleAppointment: (id: string, data: { newDate: string; newTime: string }) =>
    api.put<{ success: boolean; data: { appointment: Appointment } }>(`/appointments/${id}/reschedule`, data),
  
  getAppointmentById: (id: string) => 
    api.get<{ success: boolean; data: { appointment: Appointment } }>(`/appointments/${id}`),
  
  // Appointment notes
  addAppointmentNotes: (id: string, notes: string) =>
    api.put<{ success: boolean; data: { appointment: Appointment } }>(`/appointments/${id}/notes`, { notes }),
};

export const medicalRecordAPI = {
  // Upload and basic operations
  upload: (data: FormData) => 
    api.post<{ success: boolean; data: { record: MedicalRecord } }>('/medical-records/upload', data),
  
  getPatientRecords: () => 
    api.get<{ success: boolean; data: { records: MedicalRecord[] } }>('/medical-records/patient/records'),
  
  deleteRecord: (recordId: string) => 
    api.delete<{ success: boolean; data: any }>(`/medical-records/${recordId}`),
  
  updateRecord: (recordId: string, data: any) => 
    api.put<{ success: boolean; data: { record: MedicalRecord } }>(`/medical-records/${recordId}`, data),
  
  // Sharing and access control
  share: (recordId: string, doctorId: string, permission?: string) =>
    api.post<{ success: boolean; data: any }>(`/medical-records/${recordId}/share`, { doctorId, permission }),
  
  revokeAccess: (recordId: string, doctorId: string) =>
    api.delete<{ success: boolean; data: any }>(`/medical-records/${recordId}/share/${doctorId}`),
  
  getSharedWith: (recordId: string) =>
    api.get<{ success: boolean; data: { doctors: any[] } }>(`/medical-records/${recordId}/shared-with`),
  
  // Access and logs
  accessRecord: (recordId: string) =>
    api.get<{ success: boolean; data: { record: MedicalRecord } }>(`/medical-records/${recordId}/access`),
  
  getAccessLogs: (recordId: string) =>
    api.get<{ success: boolean; data: { logs: any[] } }>(`/medical-records/${recordId}/access-logs`),
  
  // Emergency access
  emergencyAccess: (patientId: string) => 
    api.post<{ success: boolean; data: any }>(`/medical-records/emergency-access/${patientId}`),
  
  // Doctor-specific endpoints
  getSharedRecords: () => 
    api.get<{ success: boolean; data: { medicalRecords: MedicalRecord[] } }>('/medical-records/doctor/shared-records'),
  
  getPatientMedicalRecords: (patientId: string) => 
    api.get<{ success: boolean; data: { medicalRecords: MedicalRecord[] } }>(`/medical-records/patient/${patientId}/records`),
  
  getAllRecords: () => 
    api.get<{ success: boolean; data: { medicalRecords: MedicalRecord[] } }>('/medical-records'),

  // Download and utilities
  downloadRecord: (recordId: string) =>
    api.get<{ success: boolean; data: { url: string } }>(`/medical-records/${recordId}/download`),
  
  getStats: () => 
    api.get<{ success: boolean; data: any }>('/medical-records/stats/overview'),
  
  testPinata: () => 
    api.get<{ success: boolean; data: any }>('/medical-records/test-pinata'),
  
  // Record categories
  getRecordCategories: () =>
    api.get<{ success: boolean; data: { categories: string[] } }>('/medical-records/categories'),
};

// Notification API
export const notificationAPI = {
  getNotifications: () =>
    api.get<{ success: boolean; data: { notifications: any[] } }>('/notifications'),
  
  markAsRead: (notificationId: string) =>
    api.put<{ success: boolean; data: any }>(`/notifications/${notificationId}/read`),
  
  markAllAsRead: () =>
    api.put<{ success: boolean; data: any }>('/notifications/mark-all-read'),
  
  getUnreadCount: () =>
    api.get<{ success: boolean; data: { count: number } }>('/notifications/unread-count'),
};

// Analytics API
export const analyticsAPI = {
  getPatientAnalytics: () =>
    api.get<{ success: boolean; data: any }>('/analytics/patient'),
  
  getDoctorAnalytics: () =>
    api.get<{ success: boolean; data: any }>('/analytics/doctor'),
  
  getAdminAnalytics: () =>
    api.get<{ success: boolean; data: any }>('/analytics/admin'),
};

// Helper function to check authentication status
export const checkAuth = async (): Promise<{ isAuthenticated: boolean; user: User | null }> => {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      return { isAuthenticated: false, user: null };
    }

    const response = await authAPI.verify();
    return { 
      isAuthenticated: true, 
      user: response.data.data.user 
    };
  } catch (error) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return { isAuthenticated: false, user: null };
  }
};

// Test API connection
export const testAPIConnection = async () => {
  try {
    const response = await healthAPI.check();
    console.log('✅ API Connection Successful:', response.data);
    return { success: true, data: response.data };
  } catch (error) {
    console.error('❌ API Connection Failed:', error);
    return { 
      success: false, 
      error: 'Backend server not reachable. Make sure it\'s running on http://localhost:5000' 
    };
  }
};

// Utility functions
export const setupAxiosDefaults = () => {
  // Set default headers
  // Do not set Content-Type globally - allow axios/browser to set it (important for multipart/form-data uploads)
  api.defaults.headers.common['Accept'] = 'application/json';
};

// Initialize axios defaults
setupAxiosDefaults();

export default api;