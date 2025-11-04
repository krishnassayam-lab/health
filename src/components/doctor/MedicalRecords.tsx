import React, { useState, useEffect } from 'react';
import { MedicalRecord, Patient } from '../../types';
import { medicalRecordAPI, doctorAPI } from '../../services/api';

interface Props {
  doctor: any;
}

const MedicalRecords: React.FC<Props> = ({ doctor }) => {
  const [allMedicalRecords, setAllMedicalRecords] = useState<MedicalRecord[]>([]);
  const [filteredMedicalRecords, setFilteredMedicalRecords] = useState<MedicalRecord[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  // Remove unused state variables
  // const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  // const [showRecordModal, setShowRecordModal] = useState(false);
  // const [accessLogs, setAccessLogs] = useState<any[]>([]);
  // const [showLogsModal, setShowLogsModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (doctor?._id) {
      fetchPatients();
      fetchAllSharedRecords();
    }
  }, [doctor]);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await doctorAPI.getPatients();
      console.log('Doctor patients response:', response);
      
      let patientsData: any[] = [];

      if (response.data?.data?.patients) {
        patientsData = response.data.data.patients;
      } else if (Array.isArray(response.data)) {
        patientsData = response.data;
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        patientsData = response.data.data;
      }

      const normalizedPatients: Patient[] = patientsData.map((p: any) => ({
        _id: p._id || p.id || '',
        user: p.user || p.userId || '',
        personalInfo: p.personalInfo,
        medicalHistory: p.medicalHistory,
        emergencyContact: p.emergencyContact
      }));

      setPatients(normalizedPatients);

      if (normalizedPatients.length > 0) {
        setSelectedPatient(normalizedPatients[0]);
      } else {
        setError('No patients found for this doctor.');
      }
    } catch (error: any) {
      console.error('Error fetching patients:', error);
      setError('Failed to load patients. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllSharedRecords = async () => {
    if (!doctor?._id) {
      setError('Doctor information not available.');
      return;
    }
    
    setLoading(true);
    setError('');
    try {
      console.log('Fetching all shared records for doctor:', doctor._id);
      
      const response = await medicalRecordAPI.getSharedRecords();
      console.log('Shared records response:', response);
      
      let records: any[] = [];

      if (response.data?.data?.medicalRecords) {
        records = response.data.data.medicalRecords;
      } else if (Array.isArray(response.data)) {
        records = response.data;
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        records = response.data.data;
      }

      const normalizedRecords: MedicalRecord[] = records.map((r: any) => ({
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

      console.log('Found shared records:', normalizedRecords.length);
      setAllMedicalRecords(normalizedRecords);
      setFilteredMedicalRecords(normalizedRecords); // Initially show all records
      
      if (records.length === 0) {
        setError('No medical records have been shared with you yet.');
      }
      
    } catch (error: any) {
      console.error('Error fetching shared records:', error);
      setError(error.message || 'Failed to load shared medical records. Please try again.');
      setAllMedicalRecords([]);
      setFilteredMedicalRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const filterRecordsByPatient = (patientId: string | null) => {
    if (!patientId) {
      // Show all records if no patient selected
      setFilteredMedicalRecords(allMedicalRecords);
      return;
    }

    // Filter records for the selected patient
    const filteredRecords = allMedicalRecords.filter(record => {
      // Handle both cases: record.patient could be an object or string ID
      const recordPatientId = typeof record.patient === 'object' ? 
        (record.patient as any)?._id : 
        record.patient;
      return recordPatientId === patientId;
    });
    
    setFilteredMedicalRecords(filteredRecords);
    
    if (filteredRecords.length === 0) {
      setError(`No shared records found for this patient.`);
    } else {
      setError('');
    }
  };

  useEffect(() => {
    filterRecordsByPatient(selectedPatient?._id || null);
  }, [selectedPatient, allMedicalRecords]);

  const handleViewAndDownload = async (record: MedicalRecord) => {
    if (!record?.ipfsUrl) {
      alert('No file URL available for this record');
      return;
    }

    try {
      setLoading(true);
      // Call access endpoint which returns permissionForRequester and logs access
      const accessResp: any = await medicalRecordAPI.accessRecord(record._id);
      const permission = accessResp?.data?.data?.permissionForRequester || 
                        accessResp?.data?.permissionForRequester || 
                        accessResp?.data?.data?.permission || 
                        accessResp?.data?.permission || 
                        getAccessType(record);

      // If server grants download permission, always attempt a programmatic download (no new tab)
      if (permission === 'download') {
        try {
          const res = await fetch(record.ipfsUrl);
          if (!res.ok) throw new Error('Failed to fetch file');
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${(record.title || 'record').replace(/[^a-z0-9-_\.]/gi, '_')}.${guessExtension(record.fileType || '')}`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          URL.revokeObjectURL(url);
          // Do not open a new tab when download succeeds
          return;
        } catch (err) {
          console.error('Error downloading file:', err);
          // If download fails (CORS or network), fall through to view fallback below
        }
      }

      // If permission is not download, or download failed, open for viewing in a new tab
      window.open(record.ipfsUrl, '_blank', 'noopener');
    } catch (err) {
      console.error('Error logging access before download/view:', err);
      // Fallback: if access logging fails, open in new tab but do not attempt download
      window.open(record.ipfsUrl, '_blank', 'noopener');
    } finally {
      setLoading(false);
    }
  };

  const guessExtension = (mime: string) => {
    if (!mime) return 'bin';
    if (mime.includes('pdf')) return 'pdf';
    if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
    if (mime.includes('png')) return 'png';
    if (mime.includes('gif')) return 'gif';
    if (mime.includes('plain') || mime.includes('text')) return 'txt';
    if (mime.includes('word')) return 'docx';
    return 'bin';
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getAccessType = (record: MedicalRecord) => {
    if (!record.sharedWith || !Array.isArray(record.sharedWith)) return 'view';

    const doctorId = doctor?._id ? String(doctor._id) : String(doctor);
    const sharedEntry = record.sharedWith.find((share: any) => {
      const sid = share?.doctor?._id ? String(share.doctor._id) : String(share.doctor);
      return sid === doctorId;
    });

    return sharedEntry?.permission || 'view';
  };

  const hasViewedRecord = (record: MedicalRecord) => {
    if (!record.accessLogs || !Array.isArray(record.accessLogs)) return false;
    const doctorId = doctor?._id ? String(doctor._id) : String(doctor);
    return record.accessLogs.some((log: any) => {
      const lid = log?.doctor?._id ? String(log.doctor._id) : String(log.doctor);
      return lid === doctorId;
    });
  };

  // Safe access to nested properties
  const getPatientName = (patient: Patient) => {
    if (!patient) return 'Unknown Patient';
    return `${patient.personalInfo?.firstName || ''} ${patient.personalInfo?.lastName || ''}`.trim() || 'Unknown Patient';
  };

  const getPatientDOB = (patient: Patient) => {
    return patient?.personalInfo?.dateOfBirth ? new Date(patient.personalInfo.dateOfBirth).toLocaleDateString() : '';
  };

  const getPatientGender = (patient: Patient) => {
    return patient?.personalInfo?.gender || '';
  };

  const getPatientBloodGroup = (patient: Patient) => {
    return patient?.medicalHistory?.bloodGroup || '';
  };

  const getPatientPhone = (patient: Patient) => {
    return patient?.personalInfo?.phone || '';
  };

  const getAllergies = (patient: Patient) => {
    return patient?.medicalHistory?.allergies || [];
  };

  const getRecordPatient = (record: MedicalRecord) => {
    return record.patient as unknown as Patient;
  };

  // Get all unique patients from the medical records
  const getUniquePatients = () => {
    const patientMap = new Map();
    
    allMedicalRecords.forEach(record => {
      const patient = getRecordPatient(record);
      if (patient && patient._id) {
        patientMap.set(patient._id, patient);
      }
    });
    
    return Array.from(patientMap.values());
  };

  // If no patients from doctorAPI, use patients from records
  const displayPatients = patients.length > 0 ? patients : getUniquePatients();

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
        <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '2rem' }}>Shared Medical Records</h1>
        <p style={{ margin: 0, opacity: 0.9, fontSize: '1.1rem' }}>
          View medical records shared with you by your patients
        </p>
      </div>

      {/* Debug Info - Remove in production */}
      <div style={{ 
        background: '#f3f4f6', 
        padding: '1rem', 
        borderRadius: '8px', 
        marginBottom: '1rem',
        border: '1px solid #e5e7eb',
        fontSize: '0.875rem'
      }}>
        <strong>Debug Info:</strong> {allMedicalRecords.length} total records, {filteredMedicalRecords.length} filtered records, {displayPatients.length} patients found
        <button 
          onClick={fetchAllSharedRecords}
          style={{
            marginLeft: '1rem',
            padding: '0.25rem 0.5rem',
            background: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontSize: '0.75rem',
            cursor: 'pointer'
          }}
        >
          Refresh All
        </button>
      </div>

      {/* Patient Selection */}
      {displayPatients.length > 0 && (
        <div style={{ 
          background: 'white', 
          padding: '1.5rem', 
          borderRadius: '12px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
          marginBottom: '2rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, color: '#1e293b' }}>Select Patient</h3>
            <button 
              onClick={fetchPatients}
              style={{
                padding: '0.5rem 1rem',
                background: '#f8fafc',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <span>🔄</span>
              Refresh Patients
            </button>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <select 
              value={selectedPatient?._id || ''}
              onChange={(e) => {
                const patientId = e.target.value;
                const patient = displayPatients.find(p => p._id === patientId);
                setSelectedPatient(patient || null);
              }}
              style={{
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '1rem',
                maxWidth: '400px',
                background: 'white'
              }}
            >
              <option value="">All Patients</option>
              {displayPatients.map(patient => (
                <option key={patient._id} value={patient._id}>
                  {getPatientName(patient)}
                  {getPatientDOB(patient) && ` (DOB: ${getPatientDOB(patient)})`}
                </option>
              ))}
            </select>
            
            {selectedPatient && (
              <div style={{ 
                padding: '1rem',
                background: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0'
              }}>
                <h4 style={{ margin: '0 0 0.5rem 0', color: '#1e293b' }}>
                  {getPatientName(selectedPatient)}
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem', fontSize: '0.875rem' }}>
                  {getPatientGender(selectedPatient) && (
                    <div><strong>Gender:</strong> {getPatientGender(selectedPatient)}</div>
                  )}
                  {getPatientDOB(selectedPatient) && (
                    <div><strong>Date of Birth:</strong> {getPatientDOB(selectedPatient)}</div>
                  )}
                  {getPatientBloodGroup(selectedPatient) && (
                    <div><strong>Blood Group:</strong> {getPatientBloodGroup(selectedPatient)}</div>
                  )}
                  {getPatientPhone(selectedPatient) && (
                    <div><strong>Phone:</strong> {getPatientPhone(selectedPatient)}</div>
                  )}
                </div>
                
                {getAllergies(selectedPatient).length > 0 && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <strong>Allergies:</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginTop: '0.25rem' }}>
                      {getAllergies(selectedPatient).map((allergy, index) => (
                        <span 
                          key={index}
                          style={{
                            background: '#fef3c7',
                            color: '#92400e',
                            padding: '0.125rem 0.5rem',
                            borderRadius: '0.5rem',
                            fontSize: '0.75rem'
                          }}
                        >
                          {allergy}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stats Overview */}
      {filteredMedicalRecords.length > 0 && (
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
              {filteredMedicalRecords.length}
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
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>👁️</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#3b82f6' }}>
              {filteredMedicalRecords.filter(hasViewedRecord).length}
            </div>
            <div style={{ color: '#64748b' }}>Viewed by You</div>
          </div>

          <div style={{ 
            background: 'white', 
            padding: '1.5rem', 
            borderRadius: '12px',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📥</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10b981' }}>
              {filteredMedicalRecords.filter(record => getAccessType(record) === 'download').length}
            </div>
            <div style={{ color: '#64748b' }}>Downloadable</div>
          </div>
        </div>
      )}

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
          <h3 style={{ margin: '0 0 0.5rem 0' }}>Shared Medical Records</h3>
          <p style={{ margin: 0, color: '#64748b' }}>
            {loading ? 'Loading...' : `${filteredMedicalRecords.length} record(s) shared with you`}
          </p>
        </div>

        <button 
          onClick={fetchAllSharedRecords}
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
        >
          <span>🔄</span>
          Refresh Records
        </button>
      </div>

      {/* Error Display */}
      {error && (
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
            <strong>Note:</strong> {error}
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
          <p>Please wait while we fetch shared records...</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          {filteredMedicalRecords.map(record => {
            const hasViewed = hasViewedRecord(record);
            const accessType = getAccessType(record);
            const recordPatient = getRecordPatient(record);
            
            return (
              <div 
                key={record._id} 
                style={{
                  background: 'white',
                  padding: '1.5rem',
                  borderRadius: '12px',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
                  borderLeft: `4px solid ${hasViewed ? '#10b981' : '#3b82f6'}`,
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#1e293b' }}>{record.title}</h4>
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
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#64748b' }}>
                        <span>👤</span>
                        {getPatientName(recordPatient)}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '1rem',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      backgroundColor: hasViewed ? '#10b98120' : '#3b82f620',
                      color: hasViewed ? '#10b981' : '#3b82f6'
                    }}>
                      {hasViewed ? 'Viewed' : 'New'}
                    </span>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '1rem',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      backgroundColor: accessType === 'download' ? '#10b98120' : '#6b728020',
                      color: accessType === 'download' ? '#10b981' : '#6b7280'
                    }}>
                      {accessType === 'download' ? 'View & Download' : 'View Only'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => handleViewAndDownload(record)}
                    style={{
                      padding: '0.75rem 1.5rem',
                      background: accessType === 'download' ? '#10b981' : '#3b82f6',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      cursor: 'pointer'
                    }}
                  >
                    <span>📥</span>
                    {accessType === 'download' ? 'View & Download' : 'View'}
                  </button>
                </div>
              </div>
            );
          })}

          {filteredMedicalRecords.length === 0 && !loading && (
            <div style={{ 
              textAlign: 'center', 
              padding: '4rem', 
              color: '#64748b',
              background: 'white',
              borderRadius: '12px',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)'
            }}>
              <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📁</div>
              <h3 style={{ margin: '0 0 1rem 0', color: '#1e293b' }}>No Shared Records</h3>
              <p style={{ marginBottom: '2rem', maxWidth: '500px', margin: '0 auto 2rem' }}>
                {selectedPatient 
                  ? `This patient hasn't shared any medical records with you yet.`
                  : `No medical records have been shared with you yet.`
                }
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MedicalRecords;