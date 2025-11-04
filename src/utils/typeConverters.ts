import { APIPatient } from '../types/api';
import { Patient } from '../types';

// Helper types for type conversions
export type ConvertAPIPatientToPatient = (apiPatient: APIPatient) => Patient;

// Example conversion function
export const convertAPIPatientToPatient: ConvertAPIPatientToPatient = (apiPatient) => ({
  _id: apiPatient._id || apiPatient.id || '',
  user: apiPatient.user || apiPatient.userId || '',
  personalInfo: apiPatient.personalInfo,
  medicalHistory: apiPatient.medicalHistory,
  emergencyContact: apiPatient.emergencyContact
});