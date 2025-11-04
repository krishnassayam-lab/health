import React, { useState } from 'react';
import { Patient } from '../../types';
import { patientAPI } from '../../services/api';

interface Props {
  patient: Patient | null;
  onUpdate: () => void;
}

const Profile: React.FC<Props> = ({ patient, onUpdate }) => {
  const [formData, setFormData] = useState({
    personalInfo: patient?.personalInfo || {
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      gender: 'Male' as const,
      phone: '',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: ''
      }
    },
    medicalHistory: patient?.medicalHistory || {
      bloodGroup: '',
      allergies: [''],
      currentMedications: [''],
      pastConditions: [''],
      surgeries: ['']
    },
    emergencyContact: patient?.emergencyContact || {
      name: '',
      relationship: '',
      phone: ''
    }
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name.startsWith('personalInfo.')) {
      const field = name.replace('personalInfo.', '');
      setFormData(prev => ({
        ...prev,
        personalInfo: {
          ...prev.personalInfo,
          [field]: value
        }
      }));
    } else if (name.startsWith('address.')) {
      const field = name.replace('address.', '');
      setFormData(prev => ({
        ...prev,
        personalInfo: {
          ...prev.personalInfo,
          address: {
            ...prev.personalInfo.address,
            [field]: value
          }
        }
      }));
    } else if (name.startsWith('medicalHistory.')) {
      const field = name.replace('medicalHistory.', '');
      setFormData(prev => ({
        ...prev,
        medicalHistory: {
          ...prev.medicalHistory,
          [field]: value
        }
      }));
    } else if (name.startsWith('emergencyContact.')) {
      const field = name.replace('emergencyContact.', '');
      setFormData(prev => ({
        ...prev,
        emergencyContact: {
          ...prev.emergencyContact,
          [field]: value
        }
      }));
    }
  };

  const handleArrayChange = (section: string, field: string, index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section as keyof typeof prev],
        [field]: (prev[section as keyof typeof prev] as any)[field].map((item: string, i: number) => 
          i === index ? value : item
        )
      }
    }));
  };

  const addArrayItem = (section: string, field: string) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section as keyof typeof prev],
        [field]: [...(prev[section as keyof typeof prev] as any)[field], '']
      }
    }));
  };

  const removeArrayItem = (section: string, field: string, index: number) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section as keyof typeof prev],
        [field]: (prev[section as keyof typeof prev] as any)[field].filter((_: string, i: number) => i !== index)
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // log outgoing payload for debugging
      console.debug('Sending update payload:', formData);

      let res;
      if (!patient) {
        // No patient profile exists yet -> create
        res = await patientAPI.createProfile(formData);
      } else {
        // Update existing profile
        res = await patientAPI.updateProfile(formData);
      }

      console.debug('Update/create response:', res);
      onUpdate();
      // prefer a top-level message when available
  const msg = (res as any)?.data?.message || 'Profile saved successfully!';
  alert(msg);
    } catch (err: any) {
      // The api interceptor returns a structured error object when available
      console.error('Error updating profile (caught):', err);

  const message = err?.message || err?.data?.message || err?.response?.data?.message || 'Error saving profile';
      const details = err?.data || err?.response?.data || null;

      // show a helpful alert to user and log details
      alert(message + (details ? `\nDetails: ${JSON.stringify(details)}` : ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile">
      <div className="section-header">
        <h2>Patient Profile</h2>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Personal Information */}
        <div className="record-card" style={{ marginBottom: '2rem' }}>
          <h3>Personal Information</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>First Name</label>
              <input
                type="text"
                name="personalInfo.firstName"
                value={formData.personalInfo.firstName}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Last Name</label>
              <input
                type="text"
                name="personalInfo.lastName"
                value={formData.personalInfo.lastName}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Date of Birth</label>
              <input
                type="date"
                name="personalInfo.dateOfBirth"
                value={formData.personalInfo.dateOfBirth}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>Gender</label>
              <select
                name="personalInfo.gender"
                value={formData.personalInfo.gender}
                onChange={handleChange}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input
                type="tel"
                name="personalInfo.phone"
                value={formData.personalInfo.phone}
                onChange={handleChange}
              />
            </div>
          </div>
          
          <h4 style={{ marginTop: '1.5rem', marginBottom: '1rem' }}>Address</h4>
          <div className="form-group">
            <label>Street</label>
            <input
              type="text"
              name="address.street"
              value={formData.personalInfo.address.street}
              onChange={handleChange}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>City</label>
              <input
                type="text"
                name="address.city"
                value={formData.personalInfo.address.city}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>State</label>
              <input
                type="text"
                name="address.state"
                value={formData.personalInfo.address.state}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>ZIP Code</label>
              <input
                type="text"
                name="address.zipCode"
                value={formData.personalInfo.address.zipCode}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Medical History */}
        <div className="record-card" style={{ marginBottom: '2rem' }}>
          <h3>Medical History</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Blood Group</label>
              <input
                type="text"
                name="medicalHistory.bloodGroup"
                value={formData.medicalHistory.bloodGroup}
                onChange={handleChange}
                placeholder="e.g., O+"
              />
            </div>
          </div>

          <h4>Allergies</h4>
          {formData.medicalHistory.allergies.map((allergy, index) => (
            <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <input
                type="text"
                value={allergy}
                onChange={(e) => handleArrayChange('medicalHistory', 'allergies', index, e.target.value)}
                placeholder="Allergy"
                style={{ flex: 1 }}
              />
              <button
                type="button"
                onClick={() => removeArrayItem('medicalHistory', 'allergies', index)}
                className="btn-danger"
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addArrayItem('medicalHistory', 'allergies')}
            className="btn-outline"
          >
            Add Allergy
          </button>

          <h4 style={{ marginTop: '1.5rem' }}>Current Medications</h4>
          {formData.medicalHistory.currentMedications.map((med, index) => (
            <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <input
                type="text"
                value={med}
                onChange={(e) => handleArrayChange('medicalHistory', 'currentMedications', index, e.target.value)}
                placeholder="Medication"
                style={{ flex: 1 }}
              />
              <button
                type="button"
                onClick={() => removeArrayItem('medicalHistory', 'currentMedications', index)}
                className="btn-danger"
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addArrayItem('medicalHistory', 'currentMedications')}
            className="btn-outline"
          >
            Add Medication
          </button>
        </div>

        {/* Emergency Contact */}
        <div className="record-card" style={{ marginBottom: '2rem' }}>
          <h3>Emergency Contact</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                name="emergencyContact.name"
                value={formData.emergencyContact.name}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>Relationship</label>
              <input
                type="text"
                name="emergencyContact.relationship"
                value={formData.emergencyContact.relationship}
                onChange={handleChange}
                placeholder="e.g., Spouse, Parent"
              />
            </div>
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input
              type="tel"
              name="emergencyContact.phone"
              value={formData.emergencyContact.phone}
              onChange={handleChange}
            />
          </div>
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Updating...' : 'Update Profile'}
        </button>
      </form>
    </div>
  );
};

export default Profile;