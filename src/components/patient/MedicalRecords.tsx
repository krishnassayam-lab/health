import React, { useState, useEffect } from 'react';
import { MedicalRecord, Doctor } from '../../types';
import { medicalRecordAPI, patientAPI, doctorAPI } from '../../services/api';

interface Props {
  patient: any;
  onRefreshStats?: () => void;
}

const MedicalRecords: React.FC<Props> = ({ patient, onRefreshStats }) => {
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [shareModal, setShareModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    fetchRecords();
    fetchDoctors();
  }, []);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      setFetchError('');
      const response = await patientAPI.getMedicalRecords();
      
      // Handle different response structures
      let recordsDataRaw: any[] = [];

      if (response.data?.data?.medicalRecords) {
        recordsDataRaw = response.data.data.medicalRecords;
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        recordsDataRaw = response.data.data;
      } else if (Array.isArray(response.data)) {
        recordsDataRaw = response.data;
      }

      const recordsData: MedicalRecord[] = recordsDataRaw.map((r: any) => ({
        _id: r._id || r.id || '',
        patient: typeof r.patient === 'object' ? (r.patient._id || r.patient.id || '') : (r.patient || ''),
        title: r.title,
        description: r.description,
        fileType: r.fileType,
        fileSize: r.fileSize,
        ipfsHash: r.ipfsHash,
        ipfsUrl: r.ipfsUrl,
        uploadedAt: r.uploadedAt,
        sharedWith: r.sharedWith || [],
        accessLogs: r.accessLogs || []
      }));

      setRecords(recordsData);
      // notify parent (dashboard) to refresh stats if available
      if (onRefreshStats) onRefreshStats();
    } catch (error: any) {
      console.error('Error fetching records:', error);
      setFetchError('Failed to load medical records. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      const response = await doctorAPI.getAvailableDoctors();
      
      // Handle different response structures
      const doctorsDataRaw: any[] = response.data?.data?.doctors || response.data?.data || response.data || [];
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
    } catch (error) {
      console.error('Error fetching doctors:', error);
    }
  };

  const handleFileUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setUploadError('');
    
    const formData = new FormData(event.currentTarget);
    if (patient?._id) {
      formData.append('patientId', patient._id);
    }
    
    try {
      await medicalRecordAPI.upload(formData);
      setShowUploadModal(false);
      await fetchRecords(); // Refresh the records list
      if (onRefreshStats) onRefreshStats();
    } catch (error: any) {
      console.error('Error uploading file:', error);
      setUploadError(error.response?.data?.message || error.message || 'Error uploading file. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async (doctorId: string, permission: string) => {
    if (!selectedRecord) return;
    
    try {
      await medicalRecordAPI.share(selectedRecord._id, doctorId, permission);
      setShareModal(false);
      setSelectedRecord(null);
      alert('Record shared successfully!');
      await fetchRecords(); // Refresh to show updated shared status
      if (onRefreshStats) onRefreshStats();
    } catch (error: any) {
      console.error('Error sharing record:', error);
      alert(error.response?.data?.message || 'Error sharing record');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getDoctorName = (doctor: Doctor) => {
    return `Dr. ${doctor.professionalInfo?.firstName || ''} ${doctor.professionalInfo?.lastName || ''}`.trim();
  };

  const getDoctorSpecialization = (doctor: Doctor) => {
    return doctor.professionalInfo?.specialization || 'General Practitioner';
  };

  return (
    <div className="medical-records" style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
      {/* Header Section */}
      <div style={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: '2rem',
        borderRadius: '12px',
        marginBottom: '2rem'
      }}>
        <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '2rem' }}>Medical Records</h1>
        <p style={{ margin: 0, opacity: 0.9, fontSize: '1.1rem' }}>
          Manage and share your medical records with healthcare providers
        </p>
      </div>

      {/* Stats Overview */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '1.5rem',
        marginBottom: '2rem'
      }}>
        <div style={{ 
          background: 'white', 
          padding: '1.5rem', 
          borderRadius: '12px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📁</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1e293b' }}>
            {records.length}
          </div>
          <div style={{ color: '#64748b' }}>Total Records</div>
        </div>

        <div style={{ 
          background: 'white', 
          padding: '1.5rem', 
          borderRadius: '12px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>👥</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#3b82f6' }}>
            {records.filter(record => record.sharedWith && record.sharedWith.length > 0).length}
          </div>
          <div style={{ color: '#64748b' }}>Shared Records</div>
        </div>

        <div style={{ 
          background: 'white', 
          padding: '1.5rem', 
          borderRadius: '12px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📊</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10b981' }}>
            {doctors.length}
          </div>
          <div style={{ color: '#64748b' }}>Available Doctors</div>
        </div>
      </div>

      {/* Controls */}
      <div style={{ 
        background: 'white', 
        padding: '1.5rem', 
        borderRadius: '12px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
        marginBottom: '2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h2 style={{ margin: '0 0 0.5rem 0', color: '#1e293b' }}>Your Medical Records</h2>
          <p style={{ margin: 0, color: '#64748b' }}>
            {loading ? 'Loading...' : `${records.length} record(s) found`}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button 
            onClick={fetchRecords}
            style={{
              padding: '0.75rem 1.5rem',
              background: '#f8fafc',
              color: '#374151',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#f1f5f9';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#f8fafc';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <span>🔄</span>
            Refresh
          </button>
          <button 
            onClick={() => setShowUploadModal(true)}
            style={{
              padding: '0.75rem 1.5rem',
              background: '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#2563eb';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#3b82f6';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <span>📤</span>
            Upload New Record
          </button>
        </div>
      </div>

      {/* Error Display */}
      {fetchError && (
        <div style={{
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#dc2626',
          padding: '1rem',
          borderRadius: '8px',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <span style={{ fontSize: '1.2rem' }}>⚠️</span>
          <div>
            <strong>Error:</strong> {fetchError}
          </div>
        </div>
      )}

      {/* Records Grid */}
      {loading ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '4rem', 
          color: '#64748b',
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⏳</div>
          <h3 style={{ margin: '0 0 0.5rem 0' }}>Loading Medical Records</h3>
          <p>Please wait while we fetch your records...</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          {records.map(record => (
            <div 
              key={record._id} 
              style={{
                background: 'white',
                padding: '1.5rem',
                borderRadius: '12px',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
                borderLeft: `4px solid ${record.sharedWith && record.sharedWith.length > 0 ? '#10b981' : '#3b82f6'}`,
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.05)';
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: '0 0 0.5rem 0', color: '#1e293b' }}>{record.title}</h3>
                  <p style={{ margin: '0 0 1rem 0', color: '#64748b' }}>{record.description}</p>
                  
                  <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#64748b' }}>
                      <span>📄</span>
                      {record.fileType}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#64748b' }}>
                      <span>📏</span>
                      {formatFileSize(record.fileSize)}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#64748b' }}>
                      <span>📅</span>
                      {new Date(record.uploadedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {record.sharedWith && record.sharedWith.length > 0 && (
                  <span style={{
                    padding: '0.25rem 0.75rem',
                    borderRadius: '1rem',
                    fontSize: '0.75rem',
                    fontWeight: '600',
                    backgroundColor: '#10b98120',
                    color: '#10b981',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}>
                    <span>👥</span>
                    Shared ({record.sharedWith.length})
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <a 
                  href={record.ipfsUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: '#3b82f6',
                    color: 'white',
                    textDecoration: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#2563eb';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#3b82f6';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <span>👁️</span>
                  View Record
                </a>

                <button 
                  onClick={() => {
                    setSelectedRecord(record);
                    setShareModal(true);
                  }}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: 'white',
                    color: '#374151',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#f9fafb';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'white';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <span>📤</span>
                  Share with Doctor
                </button>

                <a 
                  href={record.ipfsUrl}
                  download={`${record.title}.${record.fileType}`}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: '#10b981',
                    color: 'white',
                    textDecoration: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#059669';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#10b981';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <span>📥</span>
                  Download
                </a>
              </div>
            </div>
          ))}

          {records.length === 0 && !loading && (
            <div style={{ 
              textAlign: 'center', 
              padding: '4rem', 
              color: '#64748b',
              background: 'white',
              borderRadius: '12px',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)'
            }}>
              <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📁</div>
              <h3 style={{ margin: '0 0 1rem 0', color: '#1e293b' }}>No Medical Records</h3>
              <p style={{ marginBottom: '2rem', maxWidth: '500px', margin: '0 auto 2rem' }}>
                You haven't uploaded any medical records yet. Start by uploading your first record to keep track of your medical history.
              </p>
              <button 
                onClick={() => setShowUploadModal(true)}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#2563eb';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#3b82f6';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <span>📤</span>
                Upload Your First Record
              </button>
            </div>
          )}
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div style={{
            background: 'white',
            padding: '2rem',
            borderRadius: '12px',
            maxWidth: '500px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 20px 25px rgba(0, 0, 0, 0.1)'
          }}>
            <h3 style={{ margin: '0 0 1.5rem 0', color: '#1e293b' }}>Upload Medical Record</h3>
            <form onSubmit={handleFileUpload}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151' }}>
                  Title *
                </label>
                <input 
                  type="text" 
                  name="title" 
                  required 
                  placeholder="e.g., Blood Test Results" 
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
              
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151' }}>
                  Description
                </label>
                <textarea 
                  name="description" 
                  placeholder="Brief description of the record" 
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    minHeight: '80px',
                    resize: 'vertical',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
              
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151' }}>
                  File *
                </label>
                <input 
                  type="file" 
                  name="file" 
                  required 
                  accept=".pdf,.jpg,.jpeg,.png,.gif,.txt,.doc,.docx" 
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    boxSizing: 'border-box'
                  }}
                />
                <small style={{ color: '#64748b', marginTop: '0.5rem', display: 'block' }}>
                  Supported formats: PDF, JPG, PNG, GIF, TXT, DOC, DOCX (Max: 10MB)
                </small>
              </div>
              
              {uploadError && (
                <div style={{ 
                  color: '#ef4444', 
                  marginBottom: '1rem', 
                  padding: '0.75rem',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '0.5rem'
                }}>
                  {uploadError}
                </div>
              )}
              
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <button 
                  type="button" 
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadError('');
                  }}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: 'white',
                    color: '#374151',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#f9fafb';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'white';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    transition: 'all 0.2s ease'
                  }}
                  disabled={loading}
                  onMouseEnter={(e) => {
                    if (!loading) {
                      e.currentTarget.style.background = '#2563eb';
                      e.currentTarget.style.transform = 'translateY(-1px)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!loading) {
                      e.currentTarget.style.background = '#3b82f6';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }
                  }}
                >
                  {loading ? (
                    <>
                      <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⏳</span>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <span>📤</span>
                      Upload
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {shareModal && selectedRecord && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div style={{
            background: 'white',
            padding: '2rem',
            borderRadius: '12px',
            maxWidth: '500px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 20px 25px rgba(0, 0, 0, 0.1)'
          }}>
            <h3 style={{ margin: '0 0 1.5rem 0', color: '#1e293b' }}>Share Record with Doctor</h3>
            <p style={{ marginBottom: '1.5rem', color: '#64748b' }}>
              Share "<strong>{selectedRecord.title}</strong>" with a healthcare provider
            </p>
            
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151' }}>
                Select Doctor *
              </label>
              <select 
                id="doctorSelect"
                defaultValue=""
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  boxSizing: 'border-box'
                }}
              >
                <option value="">Choose a doctor</option>
                {doctors.map(doctor => (
                  <option key={doctor._id} value={doctor._id}>
                    {getDoctorName(doctor)} - {getDoctorSpecialization(doctor)}
                  </option>
                ))}
              </select>
            </div>
            
            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151' }}>
                Permission Level
              </label>
              <select 
                id="permissionSelect" 
                defaultValue="view"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  boxSizing: 'border-box'
                }}
              >
                <option value="view">View Only</option>
                <option value="download">View and Download</option>
              </select>
              <small style={{ color: '#64748b', marginTop: '0.5rem', display: 'block' }}>
                "View and Download" allows the doctor to save a copy of your record
              </small>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button 
                onClick={() => setShareModal(false)}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: 'white',
                  color: '#374151',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#f9fafb';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'white';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  const doctorSelect = document.getElementById('doctorSelect') as HTMLSelectElement;
                  const permissionSelect = document.getElementById('permissionSelect') as HTMLSelectElement;
                  
                  if (!doctorSelect.value) {
                    alert('Please select a doctor');
                    return;
                  }
                  
                  handleShare(doctorSelect.value, permissionSelect.value);
                }}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#10b981',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#059669';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#10b981';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <span>📤</span>
                Share Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalRecords;