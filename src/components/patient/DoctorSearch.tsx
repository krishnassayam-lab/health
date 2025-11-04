import React, { useState, useEffect } from 'react';
import { Doctor, AvailabilitySlot } from '../../types';
import { Hospital, Specialization } from '../../types/response';
import { doctorAPI } from '../../services/api';

interface Props {
  onDoctorSelect: (doctor: Doctor) => void;
}

interface Filters {
  specialization: string;
  hospital: string;
  city: string;
  date: string;
  time: string;
}

const DoctorSearch: React.FC<Props> = ({ onDoctorSelect }) => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [filters, setFilters] = useState<Filters>({
    specialization: '',
    hospital: '',
    city: '',
    date: '',
    time: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchHospitals();
    fetchSpecializations();
    fetchDoctors();
  }, []);

  useEffect(() => {
    fetchDoctors();
  }, [filters]);

  const fetchDoctors = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await doctorAPI.getAvailableDoctors(filters);
      
      // Handle response
      const doctorsDataRaw: any[] = response.data?.data?.doctors || [];
      const doctorsData: Doctor[] = doctorsDataRaw.map((d: any) => ({
        _id: d._id || d.id || '',
        user: d.user || d.userId || '',
        professionalInfo: d.professionalInfo || { firstName: '', lastName: '', specialization: '', qualifications: [], experience: 0, licenseNumber: '' },
        contactInfo: d.contactInfo || { phone: '', address: '', city: '', state: '' },
        availability: d.availability || [],
        consultationFee: d.consultationFee || 0,
        bio: d.bio || ''
      }));
      setDoctors(doctorsData);
    } catch (error: any) {
      console.error('Error fetching doctors:', error);
      setError(error.response?.data?.message || 'Failed to fetch doctors');
      setDoctors([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchHospitals = async () => {
    try {
      const response = await doctorAPI.getHospitals();
      
  // Handle response
  const hospitalsData = response.data?.data?.hospitals || [];
  setHospitals(hospitalsData);
    } catch (error: any) {
      console.error('Error fetching hospitals:', error);
      setHospitals([]);
    }
  };

  const fetchSpecializations = async () => {
    try {
      const response = await doctorAPI.getSpecializations();
      
      // Handle different response structures
      let specializationsData: Specialization[] = [];
      
      if (response.data?.data?.specializations) {
        specializationsData = response.data.data.specializations;
      } else if (Array.isArray(response.data)) {
        specializationsData = response.data;
      } else if (Array.isArray(response.data?.data)) {
        specializationsData = response.data.data;
      }
      
      setSpecializations(specializationsData);
    } catch (error: any) {
      console.error('Error fetching specializations:', error);
      setSpecializations([]);
    }
  };

  const handleFilterChange = (key: keyof Filters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      specialization: '',
      hospital: '',
      city: '',
      date: '',
      time: ''
    });
  };

  const getAvailabilityText = (doctor: Doctor) => {
    const today = new Date().getDay();
    const todayAvailability = doctor.availability?.filter(
      (slot: AvailabilitySlot) => slot.dayOfWeek === today && slot.isAvailable
    );
    
    if (!todayAvailability || todayAvailability.length === 0) {
      return 'Not available today';
    }
    
    return `Available: ${todayAvailability.map(slot => 
      `${slot.startTime}-${slot.endTime}`
    ).join(', ')}`;
  };

  // Safe access to doctor properties
  const getDoctorName = (doctor: Doctor) => {
    return `Dr. ${doctor.professionalInfo?.firstName || ''} ${doctor.professionalInfo?.lastName || ''}`.trim() || 'Dr. Unknown';
  };

  const getSpecialization = (doctor: Doctor) => {
    return doctor.professionalInfo?.specialization || 'General Practitioner';
  };

  const getHospitalInfo = (doctor: Doctor) => {
    if (!doctor.hospitalInfo) return 'Hospital not specified';
    return `${doctor.hospitalInfo.name || 'Unknown Hospital'} - ${doctor.hospitalInfo.city || 'Unknown City'}`;
  };

  const getExperience = (doctor: Doctor) => {
    return `${doctor.professionalInfo?.experience || 0} years experience`;
  };

  const getRating = (doctor: Doctor) => {
    const average = doctor.rating?.average || 0;
    const totalReviews = doctor.rating?.totalReviews || 0;
    return `⭐ ${average} (${totalReviews} reviews)`;
  };

  const getConsultationFee = (doctor: Doctor) => {
    return `Consultation: $${doctor.consultationFee || 0}`;
  };

  return (
    <div style={{ padding: '1rem' }}>
      <div style={{
        background: 'white',
        padding: '1.5rem',
        borderRadius: '0.5rem',
        border: '1px solid #e2e8f0',
        marginBottom: '1.5rem'
      }}>
        <h3 style={{ margin: '0 0 1rem 0', color: '#1e293b' }}>Find Doctors</h3>
        
        {error && (
          <div style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#dc2626',
            padding: '0.75rem',
            borderRadius: '0.375rem',
            marginBottom: '1rem',
            fontSize: '0.875rem'
          }}>
            ⚠️ {error}
          </div>
        )}
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '1rem'
        }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ marginBottom: '0.5rem', fontWeight: '500', color: '#374151' }}>Specialization</label>
            <select
              value={filters.specialization}
              onChange={(e) => handleFilterChange('specialization', e.target.value)}
              style={{
                padding: '0.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                background: 'white'
              }}
            >
              <option value="">All Specializations</option>
              {specializations.map((spec, index) => (
                <option key={spec.name || `spec-${index}`} value={spec.name}>
                  {spec.name} ({spec.doctorCount || 0})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ marginBottom: '0.5rem', fontWeight: '500', color: '#374151' }}>Hospital</label>
            <select
              value={filters.hospital}
              onChange={(e) => handleFilterChange('hospital', e.target.value)}
              style={{
                padding: '0.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                background: 'white'
              }}
            >
              <option value="">All Hospitals</option>
              {hospitals.map((hospital, index) => (
                <option key={hospital.name || `hospital-${index}`} value={hospital.name}>
                  {hospital.name} ({hospital.doctorCount || 0})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ marginBottom: '0.5rem', fontWeight: '500', color: '#374151' }}>City</label>
            <input
              type="text"
              value={filters.city}
              onChange={(e) => handleFilterChange('city', e.target.value)}
              placeholder="Enter city"
              style={{
                padding: '0.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem'
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ marginBottom: '0.5rem', fontWeight: '500', color: '#374151' }}>Date</label>
            <input
              type="date"
              value={filters.date}
              onChange={(e) => handleFilterChange('date', e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              style={{
                padding: '0.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem'
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ marginBottom: '0.5rem', fontWeight: '500', color: '#374151' }}>Time</label>
            <input
              type="time"
              value={filters.time}
              onChange={(e) => handleFilterChange('time', e.target.value)}
              style={{
                padding: '0.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem'
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ color: '#64748b', fontSize: '0.875rem' }}>
            Found {doctors.length} doctors
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              onClick={fetchDoctors}
              style={{
                padding: '0.5rem 1rem',
                border: '1px solid #d1d5db',
                background: '#f8fafc',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                fontSize: '0.875rem'
              }}
            >
              Refresh
            </button>
            <button 
              onClick={clearFilters}
              style={{
                padding: '0.5rem 1rem',
                border: '1px solid #d1d5db',
                background: 'white',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                fontSize: '0.875rem'
              }}
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '1rem' }}>
        {loading ? (
          <div style={{
            textAlign: 'center',
            padding: '3rem',
            color: '#64748b',
            background: 'white',
            borderRadius: '0.5rem',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⏳</div>
            <h4 style={{ margin: '0 0 0.5rem 0' }}>Loading Doctors</h4>
            <p style={{ margin: 0 }}>Please wait while we fetch available doctors...</p>
          </div>
        ) : doctors.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '3rem',
            color: '#64748b',
            background: 'white',
            borderRadius: '0.5rem',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👨‍⚕️</div>
            <h4 style={{ margin: '0 0 1rem 0', color: '#475569' }}>No Doctors Found</h4>
            <p style={{ margin: '0 0 1.5rem 0' }}>
              No doctors found matching your search criteria. Try adjusting your filters.
            </p>
            <button 
              onClick={clearFilters}
              style={{
                padding: '0.75rem 1.5rem',
                background: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: '500'
              }}
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          doctors.map(doctor => (
            <div 
              key={doctor._id} 
              style={{
                background: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '0.5rem',
                padding: '1.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                transition: 'all 0.2s ease',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div style={{ display: 'flex', gap: '2rem', flex: 1 }}>
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#1e293b', fontSize: '1.1rem' }}>
                    {getDoctorName(doctor)}
                  </h4>
                  <p style={{ color: '#22c55e', fontWeight: '600', margin: '0 0 0.5rem 0', fontSize: '0.95rem' }}>
                    {getSpecialization(doctor)}
                  </p>
                  <p style={{ color: '#64748b', margin: '0.25rem 0', fontSize: '0.875rem' }}>
                    {getHospitalInfo(doctor)}
                  </p>
                  <p style={{ color: '#64748b', margin: '0.25rem 0', fontSize: '0.875rem' }}>
                    {getExperience(doctor)}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem', minWidth: '200px' }}>
                  <div style={{ color: '#f59e0b', fontWeight: '500' }}>
                    {getRating(doctor)}
                  </div>
                  <div style={{ color: '#059669', fontWeight: '600' }}>
                    {getConsultationFee(doctor)}
                  </div>
                  <div style={{ 
                    color: getAvailabilityText(doctor).includes('Not available') ? '#dc2626' : '#059669',
                    fontWeight: '500',
                    fontSize: '0.8rem'
                  }}>
                    {getAvailabilityText(doctor)}
                  </div>
                </div>
              </div>

              <div>
                <button
                  onClick={() => onDoctorSelect(doctor)}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                    fontWeight: '500',
                    fontSize: '0.875rem',
                    transition: 'all 0.2s ease',
                    minWidth: '140px'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#2563eb';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#3b82f6';
                  }}
                >
                  Book Appointment
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default DoctorSearch;