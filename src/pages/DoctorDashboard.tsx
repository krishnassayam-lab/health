import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { Socket } from 'socket.io-client';
import { User, Doctor } from '../types';
import Profile from '../components/doctor/Profile';
import Appointments from '../components/doctor/Appointments';
import PatientList from '../components/doctor/PatientList';
import MedicalRecords from '../components/doctor/MedicalRecords';
import AvailabilityManager from '../components/doctor/AvailabilityManager';
import NotificationPanel from '../components/common/NotificationPanel';
import { doctorAPI, healthAPI } from '../services/api';

interface Props {
  user: User;
  socket: Socket | null;
  onLogout: () => void;
}

interface DashboardStats {
  totalAppointments: number;
  todayAppointments: number;
  totalPatients: number;
  pendingAppointments: number;
  completedAppointments: number;
  monthlyRevenue: number;
}

const DoctorDashboard: React.FC<Props> = ({ user: _user, socket, onLogout }) => {
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    totalAppointments: 0,
    todayAppointments: 0,
    totalPatients: 0,
    pendingAppointments: 0,
    completedAppointments: 0,
    monthlyRevenue: 0
  });
  const [todayAppointments, setTodayAppointments] = useState<any[]>([]);
  const [recentPatients, setRecentPatients] = useState<any[]>([]);
  const location = useLocation();

  // Color themes for different sections
  const colorThemes = {
    primary: {
      gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      light: '#e3f2fd',
      dark: '#1976d2'
    },
    success: {
      gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      light: '#e8f5e8',
      dark: '#2e7d32'
    },
    warning: {
      gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      light: '#fff3e0',
      dark: '#f57c00'
    },
    danger: {
      gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      light: '#ffebee',
      dark: '#d32f2f'
    },
    info: {
      gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
      light: '#e1f5fe',
      dark: '#0288d1'
    },
    purple: {
      gradient: 'linear-gradient(135deg, #cd9cf2 0%, #f6f3ff 100%)',
      light: '#f3e5f5',
      dark: '#7b1fa2'
    },
    orange: {
      gradient: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
      light: '#fff3e0',
      dark: '#ff9800'
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  useEffect(() => {
    if (socket) {
      const handleNotification = (notification: any) => {
        console.log('📨 Doctor received notification:', notification);
        setNotifications(prev => [{
          id: Date.now().toString(),
          ...notification,
          timestamp: new Date(),
          read: false
        }, ...prev]);
      };

      socket.on('notification', handleNotification);

      return () => {
        socket.off('notification', handleNotification);
      };
    }
  }, [socket]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Try to get doctor profile
      try {
        const doctorResponse = await doctorAPI.getProfile();
        console.log('Doctor profile response:', doctorResponse.data);
  const apiDoctor: any = doctorResponse.data.data.doctor || {};
        const doctorObj: Doctor = {
          _id: apiDoctor._id || apiDoctor.id || '',
          user: apiDoctor.user || apiDoctor.userId || '',
          professionalInfo: apiDoctor.professionalInfo || {
            firstName: '',
            lastName: '',
            specialization: '',
            qualifications: [],
            experience: 0,
            licenseNumber: ''
          },
          contactInfo: apiDoctor.contactInfo || { phone: '', address: '', city: '', state: '' },
          availability: apiDoctor.availability || [],
          consultationFee: apiDoctor.consultationFee || 0,
          bio: apiDoctor.bio || ''
        };
        setDoctor(doctorObj);
        
        // Only fetch other data if profile exists
        await fetchDashboardStats();
        await fetchTodayAppointments();
        await fetchRecentPatients();
        
      } catch (profileError: any) {
        console.log('Profile fetch error:', profileError);
        
        if (profileError.status === 404) {
          // Profile doesn't exist yet - this is normal for new doctors
          console.log('No profile found - doctor needs to create profile');
          setDoctor(null); // Explicitly set to null to trigger profile creation
          
          // Set a specific error message that we can check for
          setError('PROFILE_NOT_FOUND');
          // Don't throw error, just return early
          return;
        } else {
          // Re-throw other errors
          throw profileError;
        }
      }

      // Test MongoDB connection (optional)
      try {
        await healthAPI.getStats();
      } catch (dbError) {
        console.warn('MongoDB connection test failed, but continuing...');
      }

    } catch (err: any) {
      console.error('Error fetching doctor data:', err);
      const errorMessage = err.response?.data?.message || 'Failed to load doctor data';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const appointmentsResponse = await doctorAPI.getAppointments();
      const appointments = appointmentsResponse.data.data?.appointments || [];
      
      const patientsResponse = await doctorAPI.getPatients();
      const patients = patientsResponse.data.data?.patients || [];

      const today = new Date().toDateString();
      const todayApps = appointments.filter((appt: any) => 
        new Date(appt.appointmentDate).toDateString() === today
      );

      const pendingApps = appointments.filter((appt: any) => 
        appt.status === 'pending'
      );

      const completedApps = appointments.filter((appt: any) => 
        appt.status === 'completed'
      );

      const monthlyRevenue = appointments
        .filter((appt: any) => appt.status === 'completed')
        .reduce((total: number, appt: any) => total + (appt.consultationFee || 0), 0);

      setDashboardStats({
        totalAppointments: appointments.length,
        todayAppointments: todayApps.length,
        totalPatients: patients.length,
        pendingAppointments: pendingApps.length,
        completedAppointments: completedApps.length,
        monthlyRevenue
      });

    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  const fetchTodayAppointments = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await doctorAPI.getAppointments({ 
        date: today,
        status: 'confirmed' 
      });
      const appointments = response.data.data?.appointments || [];
      setTodayAppointments(appointments.slice(0, 5));
    } catch (error) {
      console.error('Error fetching today appointments:', error);
      setTodayAppointments([]);
    }
  };

  const fetchRecentPatients = async () => {
    try {
      const response = await doctorAPI.getPatients();
      const patients = response.data.data?.patients || [];
      setRecentPatients(patients.slice(0, 5));
    } catch (error) {
      console.error('Error fetching recent patients:', error);
      setRecentPatients([]);
    }
  };

  // testMongoDBConnection removed (unused)

  const navigation = [
    { name: 'Dashboard', href: '/doctor', icon: '🏠', color: colorThemes.primary },
    { name: 'Profile', href: '/doctor/profile', icon: '👤', color: colorThemes.info },
    { name: 'Availability', href: '/doctor/availability', icon: '📅', color: colorThemes.warning },
    { name: 'Appointments', href: '/doctor/appointments', icon: '🩺', color: colorThemes.danger },
    { name: 'Patients', href: '/doctor/patients', icon: '👥', color: colorThemes.success },
    { name: 'Medical Records', href: '/doctor/records', icon: '📁', color: colorThemes.purple },
  ];

  if (loading) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          padding: '3rem',
          borderRadius: '20px',
          textAlign: 'center',
          boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
        }}>
          <div style={{
            fontSize: '4rem',
            marginBottom: '1rem',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            ⏳
          </div>
          <h2 style={{ 
            margin: '0 0 1rem 0',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Loading Dashboard
          </h2>
          <p style={{ color: '#666', margin: 0 }}>
            Preparing your colorful healthcare experience...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    // Check if it's a profile not found error
    const isProfileNotFound = error === 'PROFILE_NOT_FOUND' || 
                             error.includes('profile not found') || 
                             error.includes('Please complete your profile');
    
    // Auto-redirect to profile page if profile not found
    if (isProfileNotFound && location.pathname !== '/doctor/profile') {
      return <Navigate to="/doctor/profile" replace />;
    }

    return (
      <div style={{
        background: 'linear-gradient(135deg, #ff6b6b 0%, #feca57 100%)',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          padding: '3rem',
          borderRadius: '20px',
          textAlign: 'center',
          boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>⚠️</div>
          <h2 style={{ color: '#e74c3c', margin: '0 0 1rem 0' }}>Oops! Something went wrong</h2>
          <p style={{ color: '#666', marginBottom: '2rem' }}>{error}</p>
          <button 
            onClick={fetchAllData}
            style={{
              padding: '1rem 2rem',
              border: 'none',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              borderRadius: '50px',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: '600',
              marginRight: '1rem'
            }}
          >
            Try Again
          </button>
          <button 
            onClick={onLogout}
            style={{
              padding: '1rem 2rem',
              border: '2px solid #667eea',
              background: 'transparent',
              color: '#667eea',
              borderRadius: '50px',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: '600'
            }}
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      minHeight: '100vh',
      display: 'flex'
    }}>
      {/* Colorful Sidebar */}
      <div style={{
        width: '280px',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '4px 0 20px rgba(0,0,0,0.1)'
      }}>
        <div style={{
          padding: '2rem 1.5rem',
          borderBottom: '1px solid rgba(255,255,255,0.1)'
        }}>
          <h2 style={{ 
            margin: '0 0 0.5rem 0',
            fontSize: '1.5rem',
            fontWeight: 'bold'
          }}>
            🏥 HealthCare
          </h2>
          <p style={{ 
            margin: 0,
            opacity: 0.8,
            fontSize: '0.9rem'
          }}>
            Doctor Portal
          </p>
          {socket && (
            <div style={{ 
              marginTop: '0.5rem',
              padding: '0.25rem 0.75rem',
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '20px',
              fontSize: '0.75rem',
              display: 'inline-block'
            }}>
              ● Live Connected
            </div>
          )}
        </div>

        <nav style={{ flex: 1, padding: '1.5rem 0' }}>
          {navigation.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '1rem 1.5rem',
                margin: '0.25rem 1rem',
                borderRadius: '12px',
                textDecoration: 'none',
                color: 'white',
                transition: 'all 0.3s ease',
                background: location.pathname === item.href ? 'rgba(255,255,255,0.2)' : 'transparent',
                border: location.pathname === item.href ? '1px solid rgba(255,255,255,0.3)' : '1px solid transparent',
                transform: location.pathname === item.href ? 'translateX(8px)' : 'none'
              }}
              onMouseEnter={(e) => {
                if (location.pathname !== item.href) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.transform = 'translateX(8px)';
                }
              }}
              onMouseLeave={(e) => {
                if (location.pathname !== item.href) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.transform = 'translateX(0)';
                }
              }}
            >
              <span style={{ 
                fontSize: '1.25rem', 
                marginRight: '1rem',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))'
              }}>
                {item.icon}
              </span>
              <span style={{ 
                fontWeight: location.pathname === item.href ? '600' : '400',
                fontSize: '1rem'
              }}>
                {item.name}
              </span>
            </Link>
          ))}
        </nav>

        <div style={{ 
          padding: '1.5rem',
          borderTop: '1px solid rgba(255,255,255,0.1)'
        }}>
          <button 
            onClick={onLogout}
            style={{
              width: '100%',
              padding: '0.75rem',
              background: 'rgba(255,255,255,0.2)',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.3)',
              borderRadius: '10px',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: '500',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.3)';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.2)';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            🚪 Logout
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Colorful Header */}
        <header style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          padding: '1.5rem 2rem',
          borderBottom: '1px solid rgba(0,0,0,0.1)',
          boxShadow: '0 2px 20px rgba(0,0,0,0.1)'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <h1 style={{
                margin: 0,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                fontSize: '1.8rem',
                fontWeight: 'bold'
              }}>
                Welcome, Dr. {doctor?.professionalInfo?.firstName} {doctor?.professionalInfo?.lastName}
              </h1>
              {doctor?.professionalInfo?.specialization && (
                <p style={{
                  margin: '0.5rem 0 0 0',
                  color: '#666',
                  fontSize: '1.1rem',
                  fontWeight: '500'
                }}>
                  🎯 {doctor.professionalInfo.specialization} • 🏥 {doctor.hospitalInfo?.name}
                </p>
              )}
            </div>
            <div>
              <NotificationPanel notifications={notifications} />
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <div style={{
          flex: 1,
          padding: '2rem',
          overflow: 'auto'
        }}>
          <Routes>
            <Route path="/" element={
              <div>
                {/* Colorful Stats Grid */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '1.5rem',
                  marginBottom: '2rem'
                }}>
                  {/* Today's Appointments */}
                  <div style={{
                    background: colorThemes.primary.gradient,
                    color: 'white',
                    padding: '2rem',
                    borderRadius: '20px',
                    boxShadow: '0 10px 30px rgba(102, 126, 234, 0.3)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    <div style={{ position: 'relative', zIndex: 2 }}>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📅</div>
                      <div style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                        {dashboardStats.todayAppointments}
                      </div>
                      <div style={{ fontSize: '1.1rem', opacity: 0.9 }}>Today's Appointments</div>
                    </div>
                    <div style={{
                      position: 'absolute',
                      top: '-20px',
                      right: '-20px',
                      width: '120px',
                      height: '120px',
                      background: 'rgba(255,255,255,0.1)',
                      borderRadius: '50%'
                    }}></div>
                  </div>

                  {/* Total Patients */}
                  <div style={{
                    background: colorThemes.success.gradient,
                    color: 'white',
                    padding: '2rem',
                    borderRadius: '20px',
                    boxShadow: '0 10px 30px rgba(79, 172, 254, 0.3)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    <div style={{ position: 'relative', zIndex: 2 }}>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👥</div>
                      <div style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                        {dashboardStats.totalPatients}
                      </div>
                      <div style={{ fontSize: '1.1rem', opacity: 0.9 }}>Total Patients</div>
                    </div>
                    <div style={{
                      position: 'absolute',
                      bottom: '-30px',
                      right: '20px',
                      fontSize: '5rem',
                      opacity: 0.2
                    }}>❤️</div>
                  </div>

                  {/* Pending Appointments */}
                  <div style={{
                    background: colorThemes.warning.gradient,
                    color: 'white',
                    padding: '2rem',
                    borderRadius: '20px',
                    boxShadow: '0 10px 30px rgba(67, 233, 123, 0.3)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    <div style={{ position: 'relative', zIndex: 2 }}>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⏳</div>
                      <div style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                        {dashboardStats.pendingAppointments}
                      </div>
                      <div style={{ fontSize: '1.1rem', opacity: 0.9 }}>Pending Reviews</div>
                    </div>
                    <div style={{
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      fontSize: '4rem',
                      opacity: 0.3
                    }}>⚡</div>
                  </div>

                  {/* Monthly Revenue */}
                  <div style={{
                    background: colorThemes.orange.gradient,
                    color: 'white',
                    padding: '2rem',
                    borderRadius: '20px',
                    boxShadow: '0 10px 30px rgba(255, 154, 158, 0.3)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    <div style={{ position: 'relative', zIndex: 2 }}>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>💰</div>
                      <div style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                        ${dashboardStats.monthlyRevenue}
                      </div>
                      <div style={{ fontSize: '1.1rem', opacity: 0.9 }}>Monthly Revenue</div>
                    </div>
                    <div style={{
                      position: 'absolute',
                      bottom: '-20px',
                      right: '-20px',
                      width: '100px',
                      height: '100px',
                      background: 'rgba(255,255,255,0.1)',
                      borderRadius: '50%'
                    }}></div>
                  </div>
                </div>

                {/* Quick Actions with Colorful Cards */}
                <div style={{ margin: '3rem 0' }}>
                  <h2 style={{
                    margin: '0 0 2rem 0',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontSize: '2rem',
                    fontWeight: 'bold'
                  }}>
                    Quick Actions
                  </h2>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '1.5rem'
                  }}>
                    {navigation.slice(1).map((item, _index) => (
                      <Link 
                        key={item.name}
                        to={item.href}
                        style={{
                          background: item.color.gradient,
                          color: 'white',
                          padding: '2rem 1.5rem',
                          borderRadius: '20px',
                          textDecoration: 'none',
                          textAlign: 'center',
                          boxShadow: '0 8px 25px rgba(0,0,0,0.1)',
                          transition: 'all 0.3s ease',
                          position: 'relative',
                          overflow: 'hidden'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-8px)';
                          e.currentTarget.style.boxShadow = '0 15px 35px rgba(0,0,0,0.2)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.1)';
                        }}
                      >
                        <div style={{ 
                          fontSize: '3rem', 
                          marginBottom: '1rem',
                          filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.2))'
                        }}>
                          {item.icon}
                        </div>
                        <div style={{ 
                          fontSize: '1.2rem', 
                          fontWeight: '600',
                          position: 'relative',
                          zIndex: 2
                        }}>
                          {item.name}
                        </div>
                        <div style={{
                          position: 'absolute',
                          top: '-20px',
                          right: '-20px',
                          width: '80px',
                          height: '80px',
                          background: 'rgba(255,255,255,0.1)',
                          borderRadius: '50%'
                        }}></div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Today's Schedule & Recent Patients Side by Side */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                  {/* Today's Schedule */}
                  {todayAppointments.length > 0 ? (
                    <div style={{
                      background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
                      padding: '2rem',
                      borderRadius: '20px',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
                    }}>
                      <h3 style={{ 
                        margin: '0 0 1.5rem 0',
                        color: '#2d3748',
                        fontSize: '1.5rem',
                        fontWeight: 'bold'
                      }}>
                        📋 Today's Schedule
                      </h3>
                      <div style={{ display: 'grid', gap: '1rem' }}>
                        {todayAppointments.map((appointment, index) => (
                          <div 
                            key={appointment._id} 
                            style={{
                              background: 'rgba(255,255,255,0.8)',
                              padding: '1.5rem',
                              borderRadius: '15px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '1rem',
                              transition: 'all 0.3s ease',
                              border: '2px solid transparent'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'translateX(8px)';
                              e.currentTarget.style.borderColor = '#667eea';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'translateX(0)';
                              e.currentTarget.style.borderColor = 'transparent';
                            }}
                          >
                            <div style={{
                              width: '50px',
                              height: '50px',
                              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                              borderRadius: '12px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'white',
                              fontWeight: 'bold',
                              fontSize: '1.2rem'
                            }}>
                              {index + 1}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ 
                                fontWeight: '600', 
                                color: '#2d3748',
                                fontSize: '1.1rem'
                              }}>
                                {appointment.patient?.personalInfo?.firstName} {appointment.patient?.personalInfo?.lastName}
                              </div>
                              <div style={{ 
                                color: '#666', 
                                fontSize: '0.9rem',
                                marginTop: '0.25rem'
                              }}>
                                {new Date(appointment.appointmentDate).toLocaleTimeString([], { 
                                  hour: '2-digit', 
                                  minute: '2-digit' 
                                })} • {appointment.symptoms?.slice(0, 30)}...
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div style={{
                      background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
                      padding: '2rem',
                      borderRadius: '20px',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'column'
                    }}>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📅</div>
                      <h3 style={{ 
                        margin: '0 0 1rem 0',
                        color: '#2d3748',
                        fontSize: '1.5rem',
                        fontWeight: 'bold'
                      }}>
                        No Appointments Today
                      </h3>
                      <p style={{ color: '#666', textAlign: 'center' }}>
                        You don't have any appointments scheduled for today.
                      </p>
                    </div>
                  )}

                  {/* Recent Patients */}
                  {recentPatients.length > 0 ? (
                    <div style={{
                      background: 'linear-gradient(135deg, #cd9cf2 0%, #f6f3ff 100%)',
                      padding: '2rem',
                      borderRadius: '20px',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
                    }}>
                      <h3 style={{ 
                        margin: '0 0 1.5rem 0',
                        color: '#2d3748',
                        fontSize: '1.5rem',
                        fontWeight: 'bold'
                      }}>
                        👥 Recent Patients
                      </h3>
                      <div style={{ display: 'grid', gap: '1rem' }}>
                        {recentPatients.map((patient) => (
                          <div 
                            key={patient._id} 
                            style={{
                              background: 'rgba(255,255,255,0.8)',
                              padding: '1.5rem',
                              borderRadius: '15px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '1rem',
                              transition: 'all 0.3s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'translateX(8px)';
                              e.currentTarget.style.background = 'rgba(255,255,255,0.95)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'translateX(0)';
                              e.currentTarget.style.background = 'rgba(255,255,255,0.8)';
                            }}
                          >
                            <div style={{
                              width: '50px',
                              height: '50px',
                              background: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
                              borderRadius: '50%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'white',
                              fontWeight: 'bold',
                              fontSize: '1.2rem'
                            }}>
                              {patient.personalInfo?.firstName?.[0]}{patient.personalInfo?.lastName?.[0]}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ 
                                fontWeight: '600', 
                                color: '#2d3748',
                                fontSize: '1.1rem'
                              }}>
                                {patient.personalInfo?.firstName} {patient.personalInfo?.lastName}
                              </div>
                              <div style={{ 
                                color: '#666', 
                                fontSize: '0.9rem',
                                marginTop: '0.25rem'
                              }}>
                                {patient.personalInfo?.phone} • {patient.medicalHistory?.bloodGroup || 'No blood group'}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div style={{
                      background: 'linear-gradient(135deg, #cd9cf2 0%, #f6f3ff 100%)',
                      padding: '2rem',
                      borderRadius: '20px',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'column'
                    }}>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👥</div>
                      <h3 style={{ 
                        margin: '0 0 1rem 0',
                        color: '#2d3748',
                        fontSize: '1.5rem',
                        fontWeight: 'bold'
                      }}>
                        No Patients Yet
                      </h3>
                      <p style={{ color: '#666', textAlign: 'center' }}>
                        You haven't seen any patients yet. They will appear here after appointments.
                      </p>
                    </div>
                  )}
                </div>

                {/* Refresh Button */}
                <div style={{ 
                  marginTop: '3rem', 
                  textAlign: 'center'
                }}>
                  <button
                    onClick={fetchAllData}
                    style={{
                      padding: '1rem 2rem',
                      border: 'none',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      borderRadius: '50px',
                      cursor: 'pointer',
                      fontSize: '1.1rem',
                      fontWeight: '600',
                      boxShadow: '0 8px 25px rgba(102, 126, 234, 0.3)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-3px)';
                      e.currentTarget.style.boxShadow = '0 12px 35px rgba(102, 126, 234, 0.4)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 8px 25px rgba(102, 126, 234, 0.3)';
                    }}
                  >
                    🔄 Refresh Dashboard Data
                  </button>
                  <div style={{ 
                    marginTop: '1rem', 
                    fontSize: '0.9rem', 
                    color: '#666'
                  }}>
                    Last updated: {new Date().toLocaleTimeString()}
                  </div>
                </div>
              </div>
            } />
            
            {/* Other Routes */}
            <Route path="/profile" element={<Profile doctor={doctor} onUpdate={fetchAllData} />} />
            <Route path="/availability" element={<AvailabilityManager doctor={doctor} onUpdate={fetchAllData} />} />
            <Route path="/appointments" element={<Appointments doctor={doctor} />} />
            <Route path="/patients" element={<PatientList doctor={doctor} />} />
            <Route path="/records" element={<MedicalRecords doctor={doctor} />} />
            <Route path="*" element={<Navigate to="/doctor" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;