import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Socket } from 'socket.io-client';
import { User, Patient, Notification } from '../types';
import { DashboardStatsResponse } from '../types/response';
import { convertAPIPatientToPatient } from '../utils/typeConverters';
import Profile from '../components/patient/Profile';
import Appointments from '../components/patient/Appointments';
import MedicalRecords from '../components/patient/MedicalRecords';
import ActivityLogs from '../components/patient/ActivityLogs';
import NotificationPanel from '../components/common/NotificationPanel';
import { patientAPI } from '../services/api';
import './PatientDashboard.css';

interface Props {
  user: User;
  socket: Socket | null;
  onLogout: () => void;
}

const PatientDashboard: React.FC<Props> = ({ user: _user, socket, onLogout }) => {
  const [patient, setPatient] = useState<Patient | null>(null);
  
  interface DashboardStats {
    upcomingAppointments: number;
    medicalRecords: number;
    completedVisits: number;
  }

  const [notifications, setNotifications] = useState<Notification[]>([]);

  const handleMarkAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => 
      n.id === id ? { ...n, read: true } : n
    ));
  };

  const handleClearAllNotifications = () => {
    setNotifications([]);
  };
  const [stats, setStats] = useState<DashboardStats>({ upcomingAppointments: 0, medicalRecords: 0, completedVisits: 0 });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    // load profile and stats
    fetchPatientProfile();
    fetchDashboardStats();
  }, []);

  useEffect(() => {
    if (socket) {
      const handleNotification = (notification: { message: string; type: 'info' | 'success' | 'warning' | 'error' }) => {
        console.log('📨 Received notification:', notification);
        const newNotification: Notification = {
          id: Date.now().toString(),
          message: notification.message,
          type: notification.type,
          timestamp: new Date(),
          read: false
        };
        setNotifications(prev => [newNotification, ...prev]);
      };

      socket.on('notification', handleNotification);

      // Keep dashboard stats in sync when backend emits changes
      const handleAppointmentUpdate = () => {
        fetchDashboardStats();
      };

      const handleRecordUpdate = () => {
        fetchDashboardStats();
      };

      socket.on('appointment_updated', handleAppointmentUpdate);
      socket.on('record_updated', handleRecordUpdate);

      return () => {
        socket.off('notification', handleNotification);
        socket.off('appointment_updated', handleAppointmentUpdate);
        socket.off('record_updated', handleRecordUpdate);
      };
    }
  }, [socket]);

  const fetchPatientProfile = async () => {
    try {
      setLoading(true);
      const response = await patientAPI.getProfile();
      if (response?.data?.data?.patient) {
        const patientData = convertAPIPatientToPatient(response.data.data.patient as any);
        setPatient(patientData);
      }
    } catch (error) {
      console.error('Error fetching patient profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDashboardStats = useCallback(async () => {
    try {
      const res = await patientAPI.getDashboardStats();
      const statsData = (res?.data?.data as DashboardStatsResponse)?.stats || {};
      setStats({
        upcomingAppointments: statsData.upcomingAppointments ?? statsData.upcoming ?? 0,
        medicalRecords: statsData.medicalRecords ?? statsData.totalRecords ?? statsData.totalMedicalRecords ?? 0,
        completedVisits: statsData.completedAppointments ?? statsData.completedVisits ?? 0,
      });
    } catch (err) {
      console.warn('Failed to load dashboard stats', err);
    }
  }, []);

  const navigation = [
    { name: 'Dashboard', href: '/patient', icon: '🏠' },
    { name: 'Appointments', href: '/patient/appointments', icon: '📅' },
    { name: 'Medical Records', href: '/patient/records', icon: '📁' },
    { name: 'Profile', href: '/patient/profile', icon: '👤' },
    // { name: 'Activity Logs', href: '/patient/activity', icon: '📊' },
  ];

  const dashboardCards = [
    {
      title: 'Appointments',
      description: 'View and manage your appointments',
      icon: '📅',
      link: '/patient/appointments',
      color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    },
    {
      title: 'Medical Records',
      description: 'Access your medical history and reports',
      icon: '📁',
      link: '/patient/records',
      color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
    },
    {
      title: 'Profile',
      description: 'Update your personal information',
      icon: '👤',
      link: '/patient/profile',
      color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
    },

  ];

  return (
    <div className="patient-dashboard">
      {/* Mobile Menu Button */}
      <button 
        className="mobile-menu-btn"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}

      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <div className="logo">
            <div className="logo-icon">🏥</div>
            <div className="logo-text">
              <h2>HealthCare</h2>
              <p>Patient Portal</p>
            </div>
          </div>
          {socket && (
            <div className="connection-status">
              <div className="status-dot"></div>
              <span>Connected</span>
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          {navigation.map((item, index) => (
            <Link
              key={item.name}
              to={item.href}
              className={`nav-item ${location.pathname === item.href ? 'active' : ''}`}
              style={{ animationDelay: `${index * 0.1}s` }}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-text">{item.name}</span>
              <div className="nav-underline"></div>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              {patient?.personalInfo?.firstName?.charAt(0) || 'P'}
            </div>
            <div className="user-details">
              <span className="user-name">
                {patient?.personalInfo?.firstName} {patient?.personalInfo?.lastName}
              </span>
              <span className="user-role">Patient</span>
            </div>
          </div>
          <button onClick={onLogout} className="logout-btn">
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        <header className="header">
          <div className="header-left">
            <h1 className="welcome-text">
              <span className="welcome-greeting">Welcome back,</span>
              <span className="patient-name">
                {patient?.personalInfo?.firstName || 'Patient'}!
              </span>
            </h1>
            <p className="welcome-subtitle">Here's your health overview</p>
          </div>
          <div className="header-right">
            <NotificationPanel 
              notifications={notifications}
              onMarkAsRead={handleMarkAsRead}
              onClearAll={handleClearAllNotifications}
            />
          </div>
        </header>

        <div className="content">
          {loading ? (
            <div className="loading-container">
              <div className="loading-spinner"></div>
              <p>Loading your dashboard...</p>
            </div>
          ) : (
            <Routes>
              <Route path="/" element={
                <div className="dashboard-overview">
                  <div className="section-header">
                    <h2>Health Dashboard</h2>
                    <p>Manage your healthcare journey</p>
                  </div>
                  
                  <div className="dashboard-cards">
                    {dashboardCards.map((card, index) => (
                      <Link
                        key={card.title}
                        to={card.link}
                        className="dashboard-card"
                        style={{ 
                          background: card.color,
                          animationDelay: `${index * 0.1}s`
                        }}
                      >
                        <div className="card-icon">{card.icon}</div>
                        <div className="card-content">
                          <h3>{card.title}</h3>
                          <p>{card.description}</p>
                        </div>
                        <div className="card-arrow">→</div>
                      </Link>
                    ))}
                  </div>

                  {/* Quick Stats */}
                  <div className="quick-stats">
                    <div className="stat-card">
                      <div className="stat-icon">📅</div>
                      <div className="stat-info">
                        <span className="stat-number">{stats.upcomingAppointments}</span>
                        <span className="stat-label">Upcoming Appointments</span>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon">📋</div>
                      <div className="stat-info">
                        <span className="stat-number">{stats.medicalRecords}</span>
                        <span className="stat-label">Medical Records</span>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon">✅</div>
                      <div className="stat-info">
                        <span className="stat-number">{stats.completedVisits}</span>
                        <span className="stat-label">Completed Visits</span>
                      </div>
                    </div>
                  </div>
                </div>
              } />
              <Route path="/profile" element={<Profile patient={patient} onUpdate={fetchPatientProfile} />} />
              <Route path="/appointments" element={<Appointments patient={patient} onRefreshStats={fetchDashboardStats} />} />
              <Route path="/records" element={<MedicalRecords patient={patient} onRefreshStats={fetchDashboardStats} />} />
              <Route path="/activity" element={patient ? <ActivityLogs patient={patient} /> : <div>Loading...</div>} />
            </Routes>
          )}
        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;