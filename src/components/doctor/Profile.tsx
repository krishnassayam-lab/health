import React, { useState, useEffect } from 'react';
import { Doctor } from '../../types';
import { doctorAPI } from '../../services/api';
import AvailabilityManager from './AvailabilityManager';
import './Profile.css';

interface Props {
  doctor: Doctor | null;
  onUpdate: () => void;
}

interface FormData {
  professionalInfo: {
    firstName: string;
    lastName: string;
    specialization: string;
    qualifications: string[];
    experience: number;
    licenseNumber: string;
  };
  contactInfo: {
    phone: string;
    address: string;
    city: string;
    state: string;
  };
  hospitalInfo: {
    name: string;
    address: string;
    city: string;
    state: string;
    phone: string;
    email: string;
  };
  consultationFee: number;
  bio: string;
}

const Profile: React.FC<Props> = ({ doctor, onUpdate }) => {
  const [activeTab, setActiveTab] = useState('profile');
  const [isCreatingProfile, setIsCreatingProfile] = useState(!doctor);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState<FormData>({
    professionalInfo: {
      firstName: '',
      lastName: '',
      specialization: '',
      qualifications: [''],
      experience: 0,
      licenseNumber: ''
    },
    contactInfo: {
      phone: '',
      address: '',
      city: '',
      state: ''
    },
    hospitalInfo: {
      name: '',
      address: '',
      city: '',
      state: '',
      phone: '',
      email: ''
    },
    consultationFee: 0,
    bio: ''
  });

  // Initialize form data when doctor prop changes
  useEffect(() => {
    if (doctor) {
      setIsCreatingProfile(false);
      setFormData({
        professionalInfo: doctor.professionalInfo || {
          firstName: '',
          lastName: '',
          specialization: '',
          qualifications: [''],
          experience: 0,
          licenseNumber: ''
        },
        contactInfo: doctor.contactInfo || {
          phone: '',
          address: '',
          city: '',
          state: ''
        },
        hospitalInfo: (doctor as any).hospitalInfo || {
          name: '',
          address: '',
          city: '',
          state: '',
          phone: '',
          email: ''
        },
        consultationFee: doctor.consultationFee || 0,
        bio: doctor.bio || ''
      });
    } else {
      setIsCreatingProfile(true);
    }
  }, [doctor]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name.startsWith('professionalInfo.')) {
      const field = name.replace('professionalInfo.', '');
      setFormData(prev => ({
        ...prev,
        professionalInfo: {
          ...prev.professionalInfo,
          [field]: field === 'experience' ? Number(value) : value
        }
      }));
    } else if (name.startsWith('hospitalInfo.')) {
      const field = name.replace('hospitalInfo.', '');
      setFormData(prev => ({
        ...prev,
        hospitalInfo: {
          ...prev.hospitalInfo,
          [field]: value
        }
      }));
    } else if (name.startsWith('contactInfo.')) {
      const field = name.replace('contactInfo.', '');
      setFormData(prev => ({
        ...prev,
        contactInfo: {
          ...prev.contactInfo,
          [field]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: name === 'consultationFee' ? Number(value) : value
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isCreatingProfile) {
        // Create new profile
        const response = await doctorAPI.createProfile(formData);
        console.log('Profile creation response:', response.data);
        alert('Profile created successfully!');
        setIsCreatingProfile(false);
      } else {
        // Update existing profile
        const response = await doctorAPI.updateProfile(formData);
        console.log('Profile update response:', response.data);
        alert('Profile updated successfully!');
      }
      onUpdate();
    } catch (error: any) {
      console.error('Error saving profile:', error);
      const errorMessage = error.response?.data?.message || error.message || `Error ${isCreatingProfile ? 'creating' : 'updating'} profile`;
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'profile', name: 'Profile Information' },
    { id: 'availability', name: 'Availability' },
    { id: 'hospital', name: 'Hospital Information' }
  ];

  // Specializations list for dropdown
  const specializations = [
    'Cardiology',
    'Neurology',
    'Pediatrics',
    'Orthopedics',
    'Dermatology',
    'Psychiatry',
    'General Medicine',
    'Surgery',
    'Dentistry',
    'Ophthalmology',
    'Gynecology',
    'Urology'
  ];

  if (isCreatingProfile) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          padding: '3rem',
          borderRadius: '20px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
          maxWidth: '600px',
          width: '100%'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>👨‍⚕️</div>
            <h2 style={{ 
              margin: '0 0 1rem 0',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Complete Your Doctor Profile
            </h2>
            <p style={{ color: '#666', margin: 0 }}>
              Please set up your professional profile to start using the doctor dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ marginBottom: '1rem', color: '#2d3748' }}>Professional Information</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    First Name *
                  </label>
                  <input
                    type="text"
                    name="professionalInfo.firstName"
                    value={formData.professionalInfo.firstName}
                    onChange={handleChange}
                    required
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.5rem',
                      fontSize: '1rem'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    Last Name *
                  </label>
                  <input
                    type="text"
                    name="professionalInfo.lastName"
                    value={formData.professionalInfo.lastName}
                    onChange={handleChange}
                    required
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.5rem',
                      fontSize: '1rem'
                    }}
                  />
                </div>
              </div>
              
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Specialization *
                </label>
                <select
                  name="professionalInfo.specialization"
                  value={formData.professionalInfo.specialization}
                  onChange={handleChange}
                  required
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.5rem',
                    fontSize: '1rem'
                  }}
                >
                  <option value="">Select Specialization</option>
                  {specializations.map(spec => (
                    <option key={spec} value={spec}>{spec}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    License Number *
                  </label>
                  <input
                    type="text"
                    name="professionalInfo.licenseNumber"
                    value={formData.professionalInfo.licenseNumber}
                    onChange={handleChange}
                    required
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.5rem',
                      fontSize: '1rem'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    Consultation Fee ($)
                  </label>
                  <input
                    type="number"
                    name="consultationFee"
                    value={formData.consultationFee}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.5rem',
                      fontSize: '1rem'
                    }}
                  />
                </div>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              style={{
                width: '100%',
                padding: '1rem',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '50px',
                cursor: 'pointer',
                fontSize: '1.1rem',
                fontWeight: '600'
              }}
            >
              {loading ? 'Creating Profile...' : 'Create Profile & Get Started'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Existing profile editing UI
  return (
    <div className="doctor-profile">
      <div className="section-header">
        <h2>Doctor Profile</h2>
        <div style={{ 
          background: '#10b981', 
          color: 'white', 
          padding: '0.5rem 1rem', 
          borderRadius: '20px',
          fontSize: '0.9rem'
        }}>
          ✅ Profile Complete
        </div>
      </div>

      <div className="tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.name}
          </button>
        ))}
      </div>

      <div className="tab-content">
        {activeTab === 'profile' && (
          <form onSubmit={handleSubmit}>
            <div className="form-section">
              <h3>Professional Information</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label>First Name *</label>
                  <input
                    type="text"
                    name="professionalInfo.firstName"
                    value={formData.professionalInfo.firstName}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Last Name *</label>
                  <input
                    type="text"
                    name="professionalInfo.lastName"
                    value={formData.professionalInfo.lastName}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Specialization *</label>
                  <select
                    name="professionalInfo.specialization"
                    value={formData.professionalInfo.specialization}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Specialization</option>
                    {specializations.map(spec => (
                      <option key={spec} value={spec}>{spec}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Years of Experience</label>
                  <input
                    type="number"
                    name="professionalInfo.experience"
                    value={formData.professionalInfo.experience}
                    onChange={handleChange}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label>License Number</label>
                  <input
                    type="text"
                    name="professionalInfo.licenseNumber"
                    value={formData.professionalInfo.licenseNumber}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Consultation Fee ($)</label>
                  <input
                    type="number"
                    name="consultationFee"
                    value={formData.consultationFee}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
            </div>

            <div className="form-section">
              <h3>Contact Information</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    type="tel"
                    name="contactInfo.phone"
                    value={formData.contactInfo.phone}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Address</label>
                  <input
                    type="text"
                    name="contactInfo.address"
                    value={formData.contactInfo.address}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>City</label>
                  <input
                    type="text"
                    name="contactInfo.city"
                    value={formData.contactInfo.city}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input
                    type="text"
                    name="contactInfo.state"
                    value={formData.contactInfo.state}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <div className="form-section">
              <h3>Professional Bio</h3>
              <div className="form-group">
                <textarea
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Tell patients about your experience, expertise, and approach to healthcare..."
                />
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Updating...' : 'Update Profile'}
            </button>
          </form>
        )}

        {activeTab === 'availability' && (
          <AvailabilityManager doctor={doctor} onUpdate={onUpdate} />
        )}

        {activeTab === 'hospital' && (
          <form onSubmit={handleSubmit}>
            <div className="form-section">
              <h3>Hospital Information</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label>Hospital Name *</label>
                  <input
                    type="text"
                    name="hospitalInfo.name"
                    value={formData.hospitalInfo.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Hospital Address</label>
                  <input
                    type="text"
                    name="hospitalInfo.address"
                    value={formData.hospitalInfo.address}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>City</label>
                  <input
                    type="text"
                    name="hospitalInfo.city"
                    value={formData.hospitalInfo.city}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input
                    type="text"
                    name="hospitalInfo.state"
                    value={formData.hospitalInfo.state}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Hospital Phone</label>
                  <input
                    type="tel"
                    name="hospitalInfo.phone"
                    value={formData.hospitalInfo.phone}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Hospital Email</label>
                  <input
                    type="email"
                    name="hospitalInfo.email"
                    value={formData.hospitalInfo.email}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Updating...' : 'Update Hospital Info'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Profile;