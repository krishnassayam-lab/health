import React, { useState, useEffect } from 'react';
import { patientAPI } from '../../services/api';
import { Patient } from '../../types';

interface ActivityLog {
  recordTitle: string;
  doctor: {
    professionalInfo: {
      firstName: string;
      lastName: string;
      specialization: string;
    };
  };
  accessedAt: string;
  accessType: 'view' | 'download' | 'emergency' | 'scheduled';
  purpose: string;
}

interface Props {
  patient: Patient;
}

const ActivityLogs: React.FC<Props> = () => {
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    fetchActivityLogs();
  }, []);

  const fetchActivityLogs = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await patientAPI.getActivityLogs();
      
  // Handle response
  const logs: ActivityLog[] = response.data?.data?.logs || [];
  setActivityLogs(logs);
    } catch (error: any) {
      console.error('Error fetching activity logs:', error);
      setError(error.response?.data?.message || 'Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString();
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const getAccessTypeDisplay = (accessType: string) => {
    const types: { [key: string]: string } = {
      'view': 'Viewed',
      'download': 'Downloaded',
      'emergency': 'Emergency Access',
      'scheduled': 'Scheduled Access'
    };
    return types[accessType] || accessType;
  };
  

  if (loading) {
    return (
      <div style={{ 
        textAlign: 'center', 
        padding: '3rem',
        color: '#64748b'
      }}>
        <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⏳</div>
        <h3>Loading Activity Logs...</h3>
        <p>Please wait while we fetch your access history</p>
      </div>
    );
  }

  return (
    <div className="activity-logs">
      <div className="section-header">
        <h2>Activity Logs</h2>
        <p>Track who accessed your medical records</p>
        <button 
          onClick={fetchActivityLogs}
          style={{
            padding: '0.5rem 1rem',
            background: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '0.375rem',
            cursor: 'pointer',
            fontSize: '0.875rem'
          }}
        >
          Refresh
        </button>
      </div>

      {error && (
        <div style={{
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#dc2626',
          padding: '1rem',
          borderRadius: '0.375rem',
          marginBottom: '1.5rem'
        }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="logs-stats" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div style={{
          background: 'white',
          padding: '1.5rem',
          borderRadius: '0.5rem',
          border: '1px solid #e2e8f0',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', color: '#3b82f6' }}>📊</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{activityLogs.length}</div>
          <div style={{ color: '#64748b' }}>Total Accesses</div>
        </div>
        
        <div style={{
          background: 'white',
          padding: '1.5rem',
          borderRadius: '0.5rem',
          border: '1px solid #e2e8f0',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', color: '#ef4444' }}>🚨</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
            {activityLogs.filter(log => log.accessType === 'emergency').length}
          </div>
          <div style={{ color: '#64748b' }}>Emergency Accesses</div>
        </div>
      </div>

      <div className="records-list">
        {activityLogs.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '3rem', 
            color: '#64748b',
            background: 'white',
            borderRadius: '0.5rem',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📝</div>
            <h3 style={{ margin: '0 0 1rem 0' }}>No Activity Logs Found</h3>
            <p>Your medical records haven't been accessed by any doctors yet.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {activityLogs.map((log, index) => (
              <div 
                key={index} 
                style={{
                  background: 'white',
                  padding: '1.5rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                }}
              >
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'flex-start',
                  marginBottom: '1rem'
                }}>
                  <h3 style={{ 
                    margin: '0',
                    color: '#1e293b',
                    fontSize: '1.25rem'
                  }}>
                    {log.recordTitle || 'Medical Record'}
                  </h3>
                  <span 
                    style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '1rem',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      backgroundColor: log.accessType === 'emergency' ? '#fef2f2' : 
                                      log.accessType === 'download' ? '#f0f9ff' : '#f8fafc',
                      color: log.accessType === 'emergency' ? '#dc2626' : 
                            log.accessType === 'download' ? '#0369a1' : '#475569'
                    }}
                  >
                    {getAccessTypeDisplay(log.accessType)}
                  </span>
                </div>
                
                <div style={{ 
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '1rem',
                  marginBottom: '1rem'
                }}>
                  <div>
                    <strong>Accessed:</strong> {formatDate(log.accessedAt)}
                  </div>
                  <div>
                    <strong>By:</strong> Dr. {log.doctor.professionalInfo.firstName} {log.doctor.professionalInfo.lastName}
                  </div>
                </div>
                
                <div style={{ 
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '1rem'
                }}>
                  <p style={{ margin: '0' }}>
                    <strong>Specialization:</strong> {log.doctor.professionalInfo.specialization}
                  </p>
                  <p style={{ margin: '0' }}>
                    <strong>Purpose:</strong> {log.purpose || 'Medical consultation'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .activity-logs {
          padding: 1rem;
        }
        .section-header {
          background: white;
          padding: 1.5rem;
          border-radius: 0.5rem;
          border: 1px solid #e2e8f0;
          margin-bottom: 1.5rem;
        }
        .section-header h2 {
          margin: 0 0 0.5rem 0;
          color: #1e293b;
        }
        .section-header p {
          margin: 0 0 1rem 0;
          color: #64748b;
        }
        .records-list {
          margin-top: 1rem;
        }
        .record-card {
          background: white;
          padding: 1.5rem;
          border-radius: 0.5rem;
          border: 1px solid #e2e8f0;
          margin-bottom: 1rem;
        }
        .record-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 1rem;
        }
        .record-header h3 {
          margin: 0;
          color: #1e293b;
        }
        .status-badge {
          padding: 0.25rem 0.75rem;
          border-radius: 1rem;
          font-size: 0.75rem;
          font-weight: 600;
        }
        .status-emergency {
          background: #fef2f2;
          color: #dc2626;
        }
        .status-viewed {
          background: #f0f9ff;
          color: #0369a1;
        }
        .status-downloaded {
          background: #f0fdf4;
          color: #16a34a;
        }
        .status-scheduled {
          background: #faf5ff;
          color: #7c3aed;
        }
        .status-default {
          background: #f8fafc;
          color: #475569;
        }
        .record-meta {
          display: flex;
          gap: 2rem;
          margin-bottom: 1rem;
          color: #64748b;
          font-size: 0.875rem;
        }
      `}</style>
    </div>
  );
};

export default ActivityLogs;