// Types that match the actual API responses
export interface APIPatient {
  id?: string;
  _id?: string;
  userId?: string;
  user?: string;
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
}

export interface APIDoctor {
  id?: string;
  _id?: string;
  userId?: string;
  user?: string;
  professionalInfo: {
    firstName: string;
    lastName: string;
    specialization: string;
    qualifications: string[];
    experience: number;
    licenseNumber: string;
  };
  hospitalInfo?: {
    name: string;
    address: string;
    city: string;
  };
  contactInfo: {
    phone: string;
    address: string;
    city: string;
    state: string;
  };
  availability: {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    isAvailable: boolean;
  }[];
  rating?: {
    average: number;
    totalReviews: number;
  };
  consultationFee: number;
  bio: string;
}

export interface APIMedicalRecord {
  id?: string;
  _id?: string;
  patientId?: string;
  patient?: string;
  title: string;
  description: string;
  fileType: string;
  fileSize: number;
  ipfsHash: string;
  ipfsUrl: string;
  uploadedAt: string;
  sharedWith: {
    doctor: string;
    sharedAt: string;
    permission: 'view' | 'download';
  }[];
  accessLogs?: {
    doctor: APIDoctor;
    accessedAt: string;
    accessType: 'normal' | 'emergency';
    purpose: string;
  }[];
}

export interface APIUser {
  id: string;
  _id?: string;
  email: string;
  role: 'patient' | 'doctor';
  walletAddress?: string;
  profileCompleted?: boolean;
}