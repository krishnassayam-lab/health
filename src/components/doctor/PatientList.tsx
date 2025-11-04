import React, { useState, useEffect } from 'react';
import { Patient, Doctor } from '../../types';
import { doctorAPI } from '../../services/api';
import './PatientList.css';

interface Props {
  doctor: Doctor | null;
}

const PatientList: React.FC<Props> = ({ doctor }) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    // Filter patients based on search term
    if (searchTerm.trim() === '') {
      setFilteredPatients(patients);
    } else {
      const filtered = patients.filter(patient =>
        patient.personalInfo.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        patient.personalInfo.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (patient.personalInfo as any).email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (patient.personalInfo.phone && patient.personalInfo.phone.includes(searchTerm))
      );
      setFilteredPatients(filtered);
    }
  }, [searchTerm, patients]);

  const fetchPatients = async () => {
    try {
      setFetchLoading(true);
      setError(null);
      console.log('🔄 Fetching patients...');
      
      const response = await doctorAPI.getPatients();
      console.log('✅ Patients response:', response.data);
      
      if (response.data.success) {
        const patientsData = response.data.data.patients || response.data.data || [];
        setPatients(patientsData as any);
        setFilteredPatients(patientsData as any);
      } else {
        throw new Error((response.data as any).message || 'Failed to fetch patients');
      }
    } catch (err: any) {
      console.error('❌ Error fetching patients:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load patients');
      setPatients([]);
      setFilteredPatients([]);
    } finally {
      setFetchLoading(false);
    }
  };

  const handleEmergencyAccess = async () => {
    if (!selectedPatient) return;

    setLoading(true);
    try {
      console.log('🔄 Requesting emergency access for:', selectedPatient._id);
      const response = await doctorAPI.emergencyAccess(selectedPatient._id);
      
      if (response.data.success) {
        setShowEmergencyModal(false);
        setSelectedPatient(null);
        alert('Emergency access granted. Patient has been notified.');
      } else {
        throw new Error((response.data as any).message || 'Failed to grant emergency access');
      }
    } catch (error: any) {
      console.error('❌ Error during emergency access:', error);
      alert(error.response?.data?.message || error.message || 'Error accessing patient records');
    } finally {
      setLoading(false);
    }
  };

  const getAge = (dateOfBirth: string) => {
    try {
      const birthDate = new Date(dateOfBirth);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      
      return age;
    } catch (error) {
      return 'Unknown';
    }
  };

  if (fetchLoading) {
    return (
      <div className="patient-list">
        <div className="section-header">
          <h2>My Patients</h2>
          <p>Patients who have shared their records with you</p>
        </div>
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading patients...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="patient-list">
        <div className="section-header">
          <h2>My Patients</h2>
          <p>Patients who have shared their records with you</p>
        </div>
        <div className="error-state">
          <div className="error-icon">⚠️</div>
          <p>{error}</p>
          <button onClick={fetchPatients} className="btn-primary">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="patient-list">
      <div className="section-header">
        <h2>My Patients</h2>
        <p>Patients who have shared their records with you</p>
      </div>

      {/* Search and Stats */}
      <div className="patient-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search patients by name, email, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="patient-stats">
          <span>Total: {patients.length} patients</span>
          {searchTerm && <span>Found: {filteredPatients.length} patients</span>}
        </div>
      </div>

      {/* Patients Grid */}
      <div className="records-grid">
        {filteredPatients.map(patient => (
          <div key={patient._id} className="record-card">
            <div className="record-header">
              <div className="patient-avatar">
                {patient.personalInfo.firstName?.charAt(0)}{patient.personalInfo.lastName?.charAt(0)}
              </div>
              <div className="patient-info">
                <h3>{patient.personalInfo.firstName} {patient.personalInfo.lastName}</h3>
                <p className="patient-email">{(patient.personalInfo as any).email}</p>
              </div>
              {patient.personalInfo.dateOfBirth && (
                <span className="age-badge">
                  Age: {getAge(patient.personalInfo.dateOfBirth)}
                </span>
              )}
            </div>

            <div className="record-meta">
              <span>Gender: {patient.personalInfo.gender || 'Not specified'}</span>
              {patient.personalInfo.phone && (
                <span>Phone: {patient.personalInfo.phone}</span>
              )}
            </div>

            <div className="medical-info">
              {patient.medicalHistory?.bloodGroup && (
                <div className="info-item">
                  <strong>Blood Group:</strong> 
                  <span className="blood-group">{patient.medicalHistory.bloodGroup}</span>
                </div>
              )}

              {patient.medicalHistory?.allergies && patient.medicalHistory.allergies.length > 0 && (
                <div className="info-item">
                  <strong>Allergies:</strong>
                  <div className="tags-container">
                    {patient.medicalHistory.allergies.map((allergy, index) => (
                      <span key={index} className="tag allergy-tag">
                        {allergy}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {patient.medicalHistory?.currentMedications && patient.medicalHistory.currentMedications.length > 0 && (
                <div className="info-item">
                  <strong>Current Medications:</strong>
                  <div className="tags-container">
                    {patient.medicalHistory.currentMedications.map((med, index) => (
                      <span key={index} className="tag medication-tag">
                        {med}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {patient.emergencyContact?.name && (
              <div className="emergency-contact">
                <strong>Emergency Contact:</strong> 
                {patient.emergencyContact.name} 
                {patient.emergencyContact.relationship && ` (${patient.emergencyContact.relationship})`}
                {patient.emergencyContact.phone && ` • ${patient.emergencyContact.phone}`}
              </div>
            )}

            <div className="record-actions">
              <button 
                className="btn-view"
                onClick={() => {
                  // Navigate to patient details or open modal
                  console.log('View patient:', patient._id);
                }}
              >
                View Details
              </button>
              <button 
                onClick={() => {
                  setSelectedPatient(patient);
                  setShowEmergencyModal(true);
                }}
                className="btn-emergency"
              >
                Emergency Access
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredPatients.length === 0 && searchTerm && (
        <div className="empty-state">
          <p>No patients found matching "{searchTerm}"</p>
          <button onClick={() => setSearchTerm('')} className="btn-outline">
            Clear Search
          </button>
        </div>
      )}

      {filteredPatients.length === 0 && !searchTerm && (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <h3>No Patients Yet</h3>
          <p>Patients who share their medical records will appear here.</p>
          <p className="empty-subtext">
            Share your doctor code with patients to allow them to share records with you.
          </p>
          {(doctor as any)?._id && (
            <div className="doctor-code">
              <strong>Your Doctor ID:</strong> {(doctor as any)._id}
            </div>
          )}
        </div>
      )}

      {/* Emergency Access Modal */}
      {showEmergencyModal && selectedPatient && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-content">
              <h3>Emergency Access Confirmation</h3>
              
              <div className="warning-banner">
                <p className="warning-title">
                  ⚠️ Emergency Access Alert
                </p>
                <p className="warning-text">
                  You are about to access {selectedPatient.personalInfo.firstName}'s medical records in emergency mode. 
                  This action will be logged and the patient will be notified immediately.
                </p>
              </div>

              <div className="patient-details">
                <p><strong>Patient:</strong> {selectedPatient.personalInfo.firstName} {selectedPatient.personalInfo.lastName}</p>
                {selectedPatient.personalInfo.phone && (
                  <p><strong>Contact:</strong> {selectedPatient.personalInfo.phone}</p>
                )}
                {selectedPatient.emergencyContact?.name && (
                  <p><strong>Emergency Contact:</strong> {selectedPatient.emergencyContact.name} - {selectedPatient.emergencyContact.phone}</p>
                )}
              </div>

              <div className="modal-actions">
                <button 
                  type="button" 
                  onClick={() => {
                    setShowEmergencyModal(false);
                    setSelectedPatient(null);
                  }}
                  className="btn-cancel"
                  disabled={loading}
                >
                  Cancel
                </button>
                <button 
                  onClick={handleEmergencyAccess}
                  className="btn-confirm-emergency"
                  disabled={loading}
                >
                  {loading ? 'Accessing...' : 'Confirm Emergency Access'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientList;
