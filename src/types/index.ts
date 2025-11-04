import { APIDoctor, APIMedicalRecord, APIPatient, APIUser } from './api';

export interface User extends Omit<APIUser, '_id'> {
  profileCompleted?: boolean;
}

export interface Patient extends Omit<APIPatient, '_id' | 'user'> {
  _id: string;
  user: string;
}

export interface Doctor extends Omit<APIDoctor, '_id' | 'user' | 'availability'> {
  _id: string;
  user: string;
  availability: AvailabilitySlot[];
}

export interface AvailabilitySlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export interface Appointment {
  _id: string;
  patient: Patient;
  doctor: Doctor;
  appointmentDate: string;
  timeSlot: {
    start: string;
    end: string;
  };
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  reason: string;
  diagnosis?: string;
  prescription?: string;
  notes?: string;
}

export interface MedicalRecord extends Omit<APIMedicalRecord, '_id' | 'patient' | 'sharedWith' | 'accessLogs'> {
  _id: string;
  patient: string;
  sharedWith: SharedAccess[];
  accessLogs: AccessLog[];
}

export interface SharedAccess {
  doctor: string;
  sharedAt: string;
  permission: 'view' | 'download';
}

export interface AccessLog {
  doctor: Doctor;
  accessedAt: string;
  accessType: 'normal' | 'emergency';
  purpose: string;
}

export interface Notification {
  id: string;
  type: string;
  message: string;
  timestamp: Date;
  read: boolean;
}