import React, { useState, useEffect } from 'react';
import { appointmentAPI, doctorAPI } from '../../services/api';
import io from 'socket.io-client';

interface DoctorAppointmentsProps {
  doctor: any;
}

interface Appointment {
  _id: string;
  patient: any;
  doctor: string;
  appointmentDate: string;
  appointmentType: string;
  symptoms: string;
  notes: string;
  status: string;
  diagnosis: string;
  prescription: string;
  doctorNotes: string;
  consultationFee: number;
  paymentStatus: string;
  isEmergency: boolean;
  duration: number;
  followUpRequired: boolean;
  createdAt: string;
  updatedAt: string;
}

const DoctorAppointments: React.FC<DoctorAppointmentsProps> = ({ doctor }) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [filteredAppointments, setFilteredAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [updateData, setUpdateData] = useState({
    diagnosis: '',
    prescription: '',
    notes: '',
    followUpRequired: false,
    nextAppointment: ''
  });

  useEffect(() => {
    if (doctor?._id) {
      fetchAppointments();
    }
  }, [doctor]);

  useEffect(() => {
    filterAppointments();
  }, [appointments, statusFilter, dateFilter]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      console.log('Fetching appointments for doctor:', doctor._id);
      
      // Try different API endpoints
      let response;
      
      // First try doctor-specific appointments endpoint
      try {
        response = await doctorAPI.getAppointments();
        console.log('Doctor appointments API response:', response.data);
      } catch (doctorError) {
        console.log('Doctor appointments API failed, trying general appointments API...');
        // Fallback to general appointments API
        response = await appointmentAPI.getDoctorAppointments();
        console.log('General appointments API response:', response.data);
      }
      
  // Handle different response structures
  let appointmentsData: any[] = [];
      
      if (response.data.success) {
        // Handle different possible response structures
        if (response.data.data?.appointments) {
          appointmentsData = response.data.data.appointments;
        } else if (Array.isArray(response.data.data)) {
          appointmentsData = response.data.data;
        } else if (Array.isArray(response.data)) {
          appointmentsData = response.data;
        }
        
        console.log('Extracted appointments:', appointmentsData);
        setAppointments(appointmentsData || []);
      } else {
        console.error('API returned error:', (response.data as any).message);
        setAppointments([]);
      }
    } catch (error: any) {
      console.error('Error fetching appointments:', error);
      console.error('Error details:', error.response?.data);
      
      // Create mock data for demonstration if API fails
      const mockAppointments = createMockAppointments();
      setAppointments(mockAppointments);
    } finally {
      setLoading(false);
    }
  };

  // Create mock data for demonstration
  const createMockAppointments = (): Appointment[] => {
    return [
      {
        _id: '1',
        patient: {
          _id: 'patient1',
          personalInfo: {
            firstName: 'John',
            lastName: 'Doe',
            email: 'john.doe@example.com',
            phone: '+1234567890',
            dateOfBirth: '1990-01-15',
            gender: 'Male'
          },
          medicalHistory: {
            bloodGroup: 'O+',
            allergies: ['Penicillin', 'Dust'],
            currentMedications: ['Vitamin D', 'Blood Pressure Medication']
          }
        },
        doctor: doctor._id,
        appointmentDate: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
        appointmentType: 'consultation',
        symptoms: 'Fever, headache, and sore throat for 3 days',
        notes: 'Patient reports difficulty swallowing',
        status: 'pending',
        diagnosis: '',
        prescription: '',
        doctorNotes: '',
        consultationFee: 150,
        paymentStatus: 'pending',
        isEmergency: false,
        duration: 30,
        followUpRequired: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        _id: '2',
        patient: {
          _id: 'patient2',
          personalInfo: {
            firstName: 'Jane',
            lastName: 'Smith',
            email: 'jane.smith@example.com',
            phone: '+1234567891',
            dateOfBirth: '1985-05-20',
            gender: 'Female'
          },
          medicalHistory: {
            bloodGroup: 'A+',
            allergies: ['Shellfish'],
            currentMedications: ['Thyroid Medication']
          }
        },
        doctor: doctor._id,
        appointmentDate: new Date().toISOString(), // Today
        appointmentType: 'follow-up',
        symptoms: 'Routine checkup for thyroid condition',
        notes: 'Patient feels better with current medication',
        status: 'confirmed',
        diagnosis: 'Hyperthyroidism - stable',
        prescription: 'Continue current thyroid medication',
        doctorNotes: 'Patient responding well to treatment',
        consultationFee: 120,
        paymentStatus: 'paid',
        isEmergency: false,
        duration: 20,
        followUpRequired: true,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        _id: '3',
        patient: {
          _id: 'patient3',
          personalInfo: {
            firstName: 'Robert',
            lastName: 'Johnson',
            email: 'robert.j@example.com',
            phone: '+1234567892',
            dateOfBirth: '1978-12-10',
            gender: 'Male'
          },
          medicalHistory: {
            bloodGroup: 'B+',
            allergies: [],
            currentMedications: ['Cholesterol Medication']
          }
        },
        doctor: doctor._id,
        appointmentDate: new Date(Date.now() - 86400000).toISOString(), // Yesterday
        appointmentType: 'checkup',
        symptoms: 'Completed treatment for respiratory infection',
        notes: 'Patient reports full recovery',
        status: 'completed',
        diagnosis: 'Respiratory infection resolved',
        prescription: 'No further medication needed',
        doctorNotes: 'Patient recovered completely',
        consultationFee: 100,
        paymentStatus: 'paid',
        isEmergency: false,
        duration: 15,
        followUpRequired: false,
        createdAt: new Date(Date.now() - 172800000).toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
  };

  const filterAppointments = () => {
    let filtered = [...appointments];

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(app => app.status === statusFilter);
    }

    // Filter by date
    if (dateFilter) {
      filtered = filtered.filter(app => {
        const appDate = new Date(app.appointmentDate).toISOString().split('T')[0];
        return appDate === dateFilter;
      });
    }

    // Sort by appointment date (most recent first)
    filtered = filtered.sort((a, b) => 
      new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime()
    );

    setFilteredAppointments(filtered);
  };

  const handleStatusUpdate = async (appointmentId: string, newStatus: string) => {
    try {
      const response = await appointmentAPI.updateAppointmentStatus(appointmentId, { status: newStatus });
      if (response.data.success) {
        await fetchAppointments(); // Refresh the list
        alert(`Appointment ${newStatus} successfully`);
      } else {
        alert('Failed to update appointment status: ' + (response.data as any).message);
      }
    } catch (error: any) {
      console.error('Error updating appointment status:', error);
      alert('Failed to update appointment status: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleUpdateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment) return;

    try {
      const response = await appointmentAPI.updateAppointment(selectedAppointment._id, updateData);
      if (response.data.success) {
        await fetchAppointments(); // Refresh the list
        
        // Server will handle WebSocket notification

        setShowUpdateModal(false);
        setSelectedAppointment(null);
        setUpdateData({
          diagnosis: '',
          prescription: '',
          notes: '',
          followUpRequired: false,
          nextAppointment: ''
        });
        alert('Appointment updated successfully');
      } else {
        alert('Failed to update appointment: ' + (response.data as any).message);
      }
    } catch (error: any) {
      console.error('Error updating appointment:', error);
      alert('Failed to update appointment: ' + (error.response?.data?.message || error.message));
    }
  };

  const openDetailsModal = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setShowDetailsModal(true);
  };

  const openUpdateModal = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setUpdateData({
      diagnosis: appointment.diagnosis || '',
      prescription: appointment.prescription || '',
      notes: appointment.doctorNotes || '',
      followUpRequired: appointment.followUpRequired || false,
      nextAppointment: appointment.followUpRequired && appointment.updatedAt ? 
        new Date(appointment.updatedAt).toISOString().split('T')[0] : ''
    });
    setShowUpdateModal(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return '#4caf50';
      case 'pending': return '#ff9800';
      case 'cancelled': return '#f44336';
      case 'completed': return '#2196f3';
      case 'rejected': return '#9e9e9e';
      default: return '#666';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed': return '✅';
      case 'pending': return '⏳';
      case 'cancelled': return '❌';
      case 'completed': return '✅';
      case 'rejected': return '🚫';
      default: return '📅';
    }
  };

  const getAppointmentTimeInfo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const isPast = date < now;

    return {
      dateTime: date.toLocaleString(),
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString(),
      isToday,
      isPast,
      isFuture: date > now
    };
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  // Debug: Log appointments data
  useEffect(() => {
    console.log('Current appointments state:', {
      totalAppointments: appointments.length,
      filteredAppointments: filteredAppointments.length,
      appointments: appointments
    });
  }, [appointments, filteredAppointments]);

  // Listen for appointment updates via WebSocket
  useEffect(() => {
    if (!doctor?._id) return;

    // Connect to WebSocket
    const socket = io('http://localhost:5000', {
      transports: ['websocket'],
      withCredentials: true
    });

    // Join doctor's room for updates
    socket.emit('join-room', doctor._id);

    // Listen for appointment updates for this doctor
    socket.on('appointment_updated', (data: any) => {
      console.log('Received appointment update:', data);
      if (data.doctorId === doctor._id) {
        console.log('Appointment updated, refreshing list...');
        fetchAppointments();
      }
    });

    // Error handling
    socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
    });

    return () => {
      socket.off('appointment_updated');
      socket.off('connect_error');
      socket.disconnect();
    };
  }, [doctor]);

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ margin: 0, color: '#333' }}>Appointment Management</h2>
        <div style={{ 
          padding: '0.5rem 1rem', 
          background: '#e3f2fd', 
          color: '#1976d2',
          borderRadius: '20px',
          fontSize: '0.9rem',
          fontWeight: 'bold'
        }}>
          Dr. {doctor?.professionalInfo?.firstName} {doctor?.professionalInfo?.lastName}
        </div>
      </div> */}

      {/* Debug Information */}
      {/* <div style={{ 
        marginBottom: '1rem', 
        padding: '1rem', 
        background: '#fff3cd', 
        border: '1px solid #ffeaa7',
        borderRadius: '6px',
        fontSize: '0.9rem'
      }}>
        <strong>Debug Info:</strong> Showing {filteredAppointments.length} of {appointments.length} total appointments
        <button 
          onClick={fetchAppointments}
          style={{
            marginLeft: '1rem',
            padding: '0.25rem 0.5rem',
            background: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontSize: '0.8rem',
            cursor: 'pointer'
          }}
        >
          Refresh Data
        </button>
      </div> */}

      {/* Statistics Bar */}
      <div style={{ 
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div style={{ 
          padding: '1.5rem',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{appointments.length}</div>
          <div>Total Appointments</div>
        </div>
        <div style={{ 
          padding: '1.5rem',
          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          color: 'white',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
            {appointments.filter(a => a.status === 'pending').length}
          </div>
          <div>Pending</div>
        </div>
        <div style={{ 
          padding: '1.5rem',
          background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
          color: 'white',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
            {appointments.filter(a => a.status === 'confirmed').length}
          </div>
          <div>Confirmed</div>
        </div>
        <div style={{ 
          padding: '1.5rem',
          background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
          color: 'white',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
            {appointments.filter(a => a.status === 'completed').length}
          </div>
          <div>Completed</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 1fr auto', 
        gap: '1rem', 
        marginBottom: '2rem',
        padding: '1.5rem',
        background: '#f8f9fa',
        borderRadius: '12px',
        border: '1px solid #e9ecef'
      }}>
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#495057' }}>
            Status Filter
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '1px solid #ced4da',
              borderRadius: '6px',
              fontSize: '1rem',
              background: 'white'
            }}
          >
            <option value="all">All Appointments</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#495057' }}>
            Date Filter
          </label>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '1px solid #ced4da',
              borderRadius: '6px',
              fontSize: '1rem',
              background: 'white'
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <button
            onClick={() => {
              setStatusFilter('all');
              setDateFilter('');
            }}
            style={{
              padding: '0.75rem 1.5rem',
              border: '1px solid #6c757d',
              background: 'white',
              color: '#6c757d',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: '500'
            }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Appointments List */}
      {loading ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '4rem', 
          color: '#6c757d',
          background: '#f8f9fa',
          borderRadius: '12px',
          border: '1px solid #e9ecef'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⏳</div>
          <h3 style={{ color: '#495057' }}>Loading Appointments...</h3>
          <p>Please wait while we fetch your appointments</p>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '4rem', 
          background: '#f8f9fa',
          borderRadius: '12px',
          border: '2px dashed #dee2e6'
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📅</div>
          <h3 style={{ color: '#495057', marginBottom: '0.5rem' }}>No Appointments Found</h3>
          <p style={{ color: '#6c757d', marginBottom: '2rem' }}>
            {appointments.length === 0 
              ? "You don't have any appointments yet." 
              : "No appointments match your current filters."}
          </p>
          <div style={{ marginBottom: '1rem' }}>
            <button
              onClick={fetchAppointments}
              style={{
                padding: '0.75rem 1.5rem',
                border: 'none',
                background: '#007bff',
                color: 'white',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: '500',
                marginRight: '0.5rem'
              }}
            >
              Refresh
            </button>
            {(statusFilter !== 'all' || dateFilter) && (
              <button
                onClick={() => {
                  setStatusFilter('all');
                  setDateFilter('');
                }}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: '1px solid #6c757d',
                  background: 'white',
                  color: '#6c757d',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  fontWeight: '500'
                }}
              >
                Show All Appointments
              </button>
            )}
          </div>
          {appointments.length === 0 && (
            <p style={{ color: '#6c757d', fontSize: '0.9rem' }}>
              Total appointments in database: {appointments.length}
            </p>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          {filteredAppointments.map((appointment) => {
            const timeInfo = getAppointmentTimeInfo(appointment.appointmentDate);
            
            return (
              <div
                key={appointment._id}
                style={{
                  border: `2px solid ${getStatusColor(appointment.status)}20`,
                  borderRadius: '12px',
                  padding: '1.5rem',
                  background: 'white',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                  transition: 'all 0.3s ease',
                  position: 'relative',
                  overflow: 'hidden'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = '0 8px 15px rgba(0, 0, 0, 0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)';
                }}
              >
                {/* Status indicator bar */}
                <div 
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '4px',
                    background: getStatusColor(appointment.status)
                  }}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                      <div style={{
                        width: '50px',
                        height: '50px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '1.2rem'
                      }}>
                        {appointment.patient?.personalInfo?.firstName?.[0] || 'P'}
                        {appointment.patient?.personalInfo?.lastName?.[0] || 'T'}
                      </div>
                      <div>
                        <h3 style={{ margin: '0 0 0.25rem 0', color: '#333' }}>
                          {appointment.patient?.personalInfo?.firstName || 'Patient'} 
                          {appointment.patient?.personalInfo?.lastName || 'Name'}
                        </h3>
                        <p style={{ margin: 0, color: '#6c757d', fontSize: '0.9rem' }}>
                          Patient ID: {appointment.patient?._id || 'N/A'}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                      <div>
                        <p style={{ margin: '0.5rem 0', color: '#495057' }}>
                          <strong>📅 Date & Time:</strong><br />
                          <span style={{ 
                            color: timeInfo.isToday ? '#e74c3c' : timeInfo.isPast ? '#95a5a6' : '#2c3e50',
                            fontWeight: timeInfo.isToday ? 'bold' : 'normal'
                          }}>
                            {timeInfo.dateTime}
                            {timeInfo.isToday && ' (Today)'}
                            {timeInfo.isPast && !timeInfo.isToday && ' (Past)'}
                            {timeInfo.isFuture && ' (Upcoming)'}
                          </span>
                        </p>
                        <p style={{ margin: '0.5rem 0', color: '#495057' }}>
                          <strong>🎯 Type:</strong> {appointment.appointmentType}
                        </p>
                      </div>
                      <div>
                        <p style={{ margin: '0.5rem 0', color: '#495057' }}>
                          <strong>💰 Fee:</strong> {formatCurrency(appointment.consultationFee)}
                        </p>
                        {appointment.diagnosis && (
                          <p style={{ margin: '0.5rem 0', color: '#27ae60' }}>
                            <strong>🩺 Diagnosis:</strong> {appointment.diagnosis}
                          </p>
                        )}
                      </div>
                    </div>

                    <div style={{ marginTop: '1rem' }}>
                      <p style={{ margin: '0.5rem 0', color: '#495057' }}>
                        <strong>📝 Symptoms:</strong> {appointment.symptoms}
                      </p>
                      {appointment.notes && (
                        <p style={{ margin: '0.5rem 0', color: '#495057' }}>
                          <strong>💬 Patient Notes:</strong> {appointment.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', minWidth: '200px' }}>
                    <div style={{ 
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.5rem 1rem',
                      background: getStatusColor(appointment.status),
                      color: 'white',
                      borderRadius: '20px',
                      fontSize: '0.8rem',
                      fontWeight: 'bold',
                      marginBottom: '1rem'
                    }}>
                      {getStatusIcon(appointment.status)} {appointment.status.toUpperCase()}
                    </div>
                    
                    <div style={{ display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                      <button
                        onClick={() => openDetailsModal(appointment)}
                        style={{
                          padding: '0.6rem 1rem',
                          border: '1px solid #3498db',
                          background: 'white',
                          color: '#3498db',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          fontWeight: '500',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#3498db';
                          e.currentTarget.style.color = 'white';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'white';
                          e.currentTarget.style.color = '#3498db';
                        }}
                      >
                        👁️ View Details
                      </button>
                      
                      {appointment.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(appointment._id, 'confirmed')}
                            style={{
                              padding: '0.6rem 1rem',
                              border: 'none',
                              background: '#27ae60',
                              color: 'white',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '0.8rem',
                              fontWeight: '500',
                              transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = '#219a52';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = '#27ae60';
                            }}
                          >
                            ✓ Confirm
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(appointment._id, 'rejected')}
                            style={{
                              padding: '0.6rem 1rem',
                              border: 'none',
                              background: '#e74c3c',
                              color: 'white',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '0.8rem',
                              fontWeight: '500',
                              transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = '#d62c1a';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = '#e74c3c';
                            }}
                          >
                            ✗ Reject
                          </button>
                        </>
                      )}
                      
                      {(appointment.status === 'confirmed' || appointment.status === 'completed') && (
                        <button
                          onClick={() => openUpdateModal(appointment)}
                          style={{
                            padding: '0.6rem 1rem',
                            border: 'none',
                            background: '#f39c12',
                            color: 'white',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            fontWeight: '500',
                            transition: 'all 0.2s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = '#e67e22';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = '#f39c12';
                          }}
                        >
                          🩺 Update
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Additional appointment details */}
                <div style={{ 
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '1rem',
                  marginTop: '1rem',
                  padding: '1rem',
                  background: '#f8f9fa',
                  borderRadius: '6px'
                }}>
                  <div>
                    <strong>Duration:</strong> {appointment.duration} mins
                  </div>
                  <div>
                    <strong>Payment:</strong> {appointment.paymentStatus}
                  </div>
                  <div>
                    <strong>Emergency:</strong> {appointment.isEmergency ? 'Yes' : 'No'}
                  </div>
                  <div>
                    <strong>Follow-up:</strong> {appointment.followUpRequired ? 'Required' : 'Not Required'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Appointment Details Modal */}
      {showDetailsModal && selectedAppointment && (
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
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            padding: '2rem',
            borderRadius: '12px',
            maxWidth: '700px',
            width: '90%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0, color: '#333' }}>Appointment Details</h3>
              <button
                onClick={() => setShowDetailsModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#6c757d',
                  padding: '0.25rem'
                }}
              >
                ×
              </button>
            </div>

            <div style={{ display: 'grid', gap: '1.5rem' }}>
              {/* Patient Information */}
              <div style={{ 
                padding: '1.5rem',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                borderRadius: '8px'
              }}>
                <h4 style={{ margin: '0 0 1rem 0' }}>Patient Information</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <strong>Name:</strong><br />
                    {selectedAppointment.patient?.personalInfo?.firstName || 'N/A'} {selectedAppointment.patient?.personalInfo?.lastName || 'N/A'}
                  </div>
                  <div>
                    <strong>Patient ID:</strong><br />
                    {selectedAppointment.patient?._id || 'N/A'}
                  </div>
                </div>
              </div>

              {/* Appointment Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                <div>
                  <strong>Appointment Type:</strong><br />
                  {selectedAppointment.appointmentType}
                </div>
                <div>
                  <strong>Consultation Fee:</strong><br />
                  {formatCurrency(selectedAppointment.consultationFee)}
                </div>
                <div>
                  <strong>Date & Time:</strong><br />
                  {new Date(selectedAppointment.appointmentDate).toLocaleString()}
                </div>
                <div>
                  <strong>Duration:</strong><br />
                  {selectedAppointment.duration} minutes
                </div>
                <div>
                  <strong>Payment Status:</strong><br />
                  {selectedAppointment.paymentStatus}
                </div>
                <div>
                  <strong>Emergency:</strong><br />
                  {selectedAppointment.isEmergency ? 'Yes' : 'No'}
                </div>
              </div>

              {/* Medical Information */}
              <div>
                <strong>Symptoms:</strong><br />
                {selectedAppointment.symptoms}
              </div>

              {selectedAppointment.notes && (
                <div style={{ padding: '1rem', background: '#e8f4fd', borderRadius: '6px' }}>
                  <strong>Patient Notes:</strong><br />
                  {selectedAppointment.notes}
                </div>
              )}

              {selectedAppointment.diagnosis && (
                <div style={{ padding: '1rem', background: '#d5f4e6', borderRadius: '6px' }}>
                  <strong>Diagnosis:</strong><br />
                  {selectedAppointment.diagnosis}
                </div>
              )}

              {selectedAppointment.prescription && (
                <div style={{ padding: '1rem', background: '#d6eaf8', borderRadius: '6px' }}>
                  <strong>Prescription:</strong><br />
                  {selectedAppointment.prescription}
                </div>
              )}

              {selectedAppointment.doctorNotes && (
                <div style={{ padding: '1rem', background: '#fef9e7', borderRadius: '6px' }}>
                  <strong>Doctor Notes:</strong><br />
                  {selectedAppointment.doctorNotes}
                </div>
              )}

              {/* Status and Dates */}
              <div style={{ 
                padding: '1rem',
                background: '#f8f9fa',
                borderRadius: '6px',
                textAlign: 'center'
              }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <strong>Status:</strong><br />
                    <span style={{ 
                      color: getStatusColor(selectedAppointment.status),
                      fontWeight: 'bold'
                    }}>
                      {selectedAppointment.status.toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <strong>Follow-up Required:</strong><br />
                    {selectedAppointment.followUpRequired ? 'Yes' : 'No'}
                  </div>
                </div>
              </div>

              {/* Timestamps */}
              <div style={{ 
                padding: '1rem',
                background: '#e9ecef',
                borderRadius: '6px',
                fontSize: '0.9rem',
                color: '#6c757d'
              }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <strong>Created:</strong><br />
                    {new Date(selectedAppointment.createdAt).toLocaleString()}
                  </div>
                  <div>
                    <strong>Last Updated:</strong><br />
                    {new Date(selectedAppointment.updatedAt).toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Update Appointment Modal */}
      {showUpdateModal && selectedAppointment && (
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
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            padding: '2rem',
            borderRadius: '12px',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0, color: '#333' }}>Update Appointment</h3>
              <button
                onClick={() => setShowUpdateModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#6c757d',
                  padding: '0.25rem'
                }}
              >
                ×
              </button>
            </div>

            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#e8f4fd', borderRadius: '6px' }}>
              <strong>Patient:</strong> {selectedAppointment.patient?.personalInfo?.firstName} {selectedAppointment.patient?.personalInfo?.lastName}<br />
              <strong>Appointment:</strong> {new Date(selectedAppointment.appointmentDate).toLocaleString()}
            </div>

            <form onSubmit={handleUpdateAppointment}>
              <div style={{ display: 'grid', gap: '1.5rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#495057' }}>
                    Diagnosis
                  </label>
                  <textarea
                    value={updateData.diagnosis}
                    onChange={(e) => setUpdateData({ ...updateData, diagnosis: e.target.value })}
                    rows={3}
                    placeholder="Enter diagnosis..."
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #ced4da',
                      borderRadius: '6px',
                      fontSize: '1rem',
                      resize: 'vertical',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#495057' }}>
                    Prescription
                  </label>
                  <textarea
                    value={updateData.prescription}
                    onChange={(e) => setUpdateData({ ...updateData, prescription: e.target.value })}
                    rows={3}
                    placeholder="Enter prescription..."
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #ced4da',
                      borderRadius: '6px',
                      fontSize: '1rem',
                      resize: 'vertical',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#495057' }}>
                    Doctor Notes
                  </label>
                  <textarea
                    value={updateData.notes}
                    onChange={(e) => setUpdateData({ ...updateData, notes: e.target.value })}
                    rows={2}
                    placeholder="Additional notes..."
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #ced4da',
                      borderRadius: '6px',
                      fontSize: '1rem',
                      resize: 'vertical',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="followUpRequired"
                    checked={updateData.followUpRequired}
                    onChange={(e) => setUpdateData({ ...updateData, followUpRequired: e.target.checked })}
                    style={{
                      width: '18px',
                      height: '18px'
                    }}
                  />
                  <label htmlFor="followUpRequired" style={{ fontWeight: 'bold', color: '#495057' }}>
                    Follow-up Required
                  </label>
                </div>

                {updateData.followUpRequired && (
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#495057' }}>
                      Next Appointment Date
                    </label>
                    <input
                      type="date"
                      value={updateData.nextAppointment}
                      onChange={(e) => setUpdateData({ ...updateData, nextAppointment: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #ced4da',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        background: 'white'
                      }}
                    />
                  </div>
                )}
              </div>

              <div style={{ 
                display: 'flex', 
                gap: '1rem', 
                justifyContent: 'flex-end',
                marginTop: '2rem',
                paddingTop: '1.5rem',
                borderTop: '1px solid #e9ecef'
              }}>
                <button 
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  style={{
                    padding: '0.75rem 1.5rem',
                    border: '1px solid #6c757d',
                    background: 'white',
                    color: '#6c757d',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: '500'
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  style={{
                    padding: '0.75rem 2rem',
                    border: 'none',
                    background: '#27ae60',
                    color: 'white',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: '500'
                  }}
                >
                  Update Appointment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorAppointments;