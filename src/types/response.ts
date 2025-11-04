import { Doctor } from './index';

// Generic API response type
export interface APIResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

// Response types for specific API calls
export interface DashboardStatsResponse {
  stats: {
    upcomingAppointments?: number;
    upcoming?: number;
    medicalRecords?: number;
    totalRecords?: number;
    totalMedicalRecords?: number;
    completedAppointments?: number;
    completedVisits?: number;
  };
}

export interface TimeSlot {
  time: string;
  available: boolean;
  formattedTime: string;
}

export interface AvailabilitySlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export interface Hospital {
  name: string;
  city: string;
  doctorCount: number;
}

export interface Specialization {
  name: string;
  doctorCount: number;
}

export interface AppointmentResponse {
  timeSlots?: TimeSlot[];
  slots?: TimeSlot[];
  availability?: AvailabilitySlot[];
}

export interface DoctorResponse {
  doctors?: Doctor[];
  hospitals?: Hospital[];
  specializations?: Specialization[];
}

export interface APIResponse<T> {
  success: boolean;
  data: T;
}

export interface AppointmentResponseWrapper extends APIResponse<AppointmentResponse> {}
export interface DoctorResponseWrapper extends APIResponse<DoctorResponse> {}

export interface PatientProfileResponse {
  patient: {
    _id: string;
    user: string;
    personalInfo: {
      firstName: string;
      lastName: string;
      dateOfBirth: string;
      gender: 'Male' | 'Female' | 'Other';
      phone: string;
      address: {
        street: string;
        city: string;
        state: string;
        zipCode: string;
      };
    };
    medicalHistory: {
      bloodGroup: string;
      allergies: string[];
      currentMedications: string[];
      pastConditions: string[];
      surgeries: string[];
    };
    emergencyContact: {
      name: string;
      relationship: string;
      phone: string;
    };
  };
}