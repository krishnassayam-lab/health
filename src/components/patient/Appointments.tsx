import React, { useState, useEffect } from 'react';
import { appointmentAPI } from "../../services/api";
import DoctorSearch from "./DoctorSearch";
import AppointmentBooking from "./AppointmentBooking";
import io from 'socket.io-client';

interface AppointmentsProps {
  patient: any;
  onRefreshStats?: () => void;
}

const Appointments: React.FC<AppointmentsProps> = ({ patient, onRefreshStats }) => {
  const [tabValue, setTabValue] = useState(0);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (patient?._id) {
      fetchAppointments();
    }
  }, [patient]);

  // Listen for appointment updates via WebSocket
  useEffect(() => {
    if (!patient?._id) return;

    // Connect to WebSocket
    const socket = io('http://localhost:5000', {
      transports: ['websocket'],
      withCredentials: true
    });

    // Join patient's room for updates
    socket.emit('join-room', patient._id);

    // Listen for appointment updates for this patient
    socket.on('appointment_updated', (data: any) => {
      console.log('Received appointment update:', data);
      if (data.patientId === patient._id) {
        console.log('Appointment updated, refreshing list...');
        fetchAppointments();
        // notify parent to refresh stats
        if (onRefreshStats) onRefreshStats();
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
  }, [patient]);

  const handleCancel = async (appointment: any) => {
    if (!appointment?._id) return alert('Invalid appointment');
    if (!confirm('Are you sure you want to cancel this appointment?')) return;

    try {
      setLoading(true);
      await appointmentAPI.cancel(appointment._id);
      alert('Appointment cancelled successfully');
        await fetchAppointments();
        if (onRefreshStats) onRefreshStats();
    } catch (error: any) {
      console.error('Error cancelling appointment:', error);
      alert(error.response?.data?.message || error.message || 'Failed to cancel appointment');
    } finally {
      setLoading(false);
    }
  };

  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const handleView = (appointment: any) => {
    setSelectedAppointment(appointment);
    setShowDetailsModal(true);
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'confirmed':
      case 'approved':
        return '#27ae60';
      case 'pending':
        return '#f39c12';
      case 'cancelled':
        return '#c0392b';
      case 'completed':
        return '#2980b9';
      case 'rejected':
        return '#7f8c8d';
      default:
        return '#95a5a6';
    }
  };

  const formatAppointmentDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid date';
    }
  };

  const fetchAppointments = async () => {
    if (!patient?._id) {
      setError('Patient information not available');
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      console.log('Fetching appointments for patient:', patient._id);
      const response = await appointmentAPI.getPatientAppointments(patient._id);
      
      console.log('Full API response:', response);
      console.log('Response data:', response.data);
      
      // Handle the specific API response structure
      let appointmentsData: any[] = [];
      
      if (response.data && response.data.success) {
        // Check if appointments are in response.data.data
        if (response.data.data) {
          console.log('response.data.data:', response.data.data);
          
          // Check various possible structures within data
          if (Array.isArray(response.data.data)) {
            appointmentsData = response.data.data;
            console.log('Found appointments array in response.data.data');
          } else if (Array.isArray(response.data.data.appointments)) {
            appointmentsData = response.data.data.appointments;
            console.log('Found appointments in response.data.data.appointments');
          } else if (response.data.data.appointments && typeof response.data.data.appointments === 'object') {
            // If it's an object, convert to array
            appointmentsData = Object.values(response.data.data.appointments);
            console.log('Converted appointments object to array');
          } else {
            console.log('Exploring response.data.data structure:');
            console.log('Type:', typeof response.data.data);
            console.log('Keys:', Object.keys(response.data.data || {}));
            
            // Try to find any array in the data object
            const data = response.data.data;
            for (const key in data) {
              if (Array.isArray((data as any)[key])) {
                appointmentsData = (data as any)[key];
                console.log(`Found array in response.data.data.${key}`);
                break;
              }
            }
          }
        }
      } else {
        // Fallback: try direct array access
        if (Array.isArray(response.data)) {
          appointmentsData = response.data;
        } else if (Array.isArray((response.data as any)?.appointments)) {
          appointmentsData = (response.data as any).appointments;
        }
      }
      
      console.log('Processed appointments data:', appointmentsData);
      
      if (appointmentsData.length === 0) {
        console.log('No appointments found. Available data:', response.data);
      }
      
      setAppointments(appointmentsData || []);
      
    } catch (error: any) {
      console.error('Error fetching appointments:', error);
      setError(error.response?.data?.message || 'Failed to fetch appointments');
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBookAppointment = (doctor: any) => {
    setSelectedDoctor(doctor);
    setBookingOpen(true);
  };

  const handleBookingSuccess = () => {
    fetchAppointments();
    if (onRefreshStats) onRefreshStats();
    setBookingOpen(false);
    setSelectedDoctor(null);
  };

  const getStatusText = (status: string) => {
    if (!status) return 'Unknown';
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  };

  // Safely filter appointments
  const safeAppointments = Array.isArray(appointments) ? appointments : [];
  
  const confirmedAppointments = safeAppointments.filter(apt => 
    apt?.status?.toLowerCase() === 'confirmed' || apt?.status?.toLowerCase() === 'approved'
  );
  const pendingAppointments = safeAppointments.filter(apt => 
    apt?.status?.toLowerCase() === 'pending'
  );
  const completedAppointments = safeAppointments.filter(apt => 
    apt?.status?.toLowerCase() === 'completed'
  );
  const cancelledAppointments = safeAppointments.filter(apt => 
    apt?.status?.toLowerCase() === 'cancelled'
  );

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
      <h1 style={{ marginBottom: '2rem', color: '#333' }}>Appointments</h1>

      {/* Tab Navigation */}
      <div style={{ 
        borderBottom: '1px solid #e0e0e0', 
        marginBottom: '2rem',
        display: 'flex'
      }}>
        <button 
          onClick={() => setTabValue(0)}
          style={{ 
            padding: '1rem 2rem', 
            border: 'none', 
            background: tabValue === 0 ? '#1976d2' : 'transparent',
            color: tabValue === 0 ? 'white' : '#666',
            cursor: 'pointer',
            borderBottom: tabValue === 0 ? '2px solid #1976d2' : 'none',
            fontWeight: tabValue === 0 ? '600' : '400',
            transition: 'all 0.3s ease'
          }}
        >
          My Appointments ({safeAppointments.length})
        </button>
        <button 
          onClick={() => setTabValue(1)}
          style={{ 
            padding: '1rem 2rem', 
            border: 'none', 
            background: tabValue === 1 ? '#1976d2' : 'transparent',
            color: tabValue === 1 ? 'white' : '#666',
            cursor: 'pointer',
            borderBottom: tabValue === 1 ? '2px solid #1976d2' : 'none',
            fontWeight: tabValue === 1 ? '600' : '400',
            transition: 'all 0.3s ease'
          }}
        >
          Book New Appointment
        </button>
      </div>

      {/* My Appointments Tab */}
      {tabValue === 0 && (
        <div>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '1.5rem'
          }}>
            <h2 style={{ margin: 0, color: '#333' }}>Your Appointments</h2>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button 
                onClick={fetchAppointments}
                disabled={loading}
                style={{
                  padding: '0.5rem 1rem',
                  background: '#f5f5f5',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  opacity: loading ? 0.6 : 1
                }}
              >
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
              <button 
                onClick={() => console.log('Current appointments state:', appointments)}
                style={{
                  padding: '0.5rem 1rem',
                  background: '#e3f2fd',
                  border: '1px solid #2196f3',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  color: '#1976d2'
                }}
              >
                Debug Data
              </button>
            </div>
          </div>

          {loading && (
            <div style={{ 
              padding: '2rem', 
              textAlign: 'center',
              color: '#666',
              background: '#f8f9fa',
              borderRadius: '8px',
              marginBottom: '1rem'
            }}>
              <div style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>⏳</div>
              Loading your appointments...
            </div>
          )}

          {error && (
            <div style={{ 
              padding: '1rem', 
              background: '#ffebee', 
              border: '1px solid #f44336',
              borderRadius: '4px',
              color: '#c62828',
              marginBottom: '1rem'
            }}>
              ⚠️ {error}
            </div>
          )}

          {!loading && safeAppointments.length === 0 && (
            <div style={{ 
              padding: '3rem', 
              background: '#f8f9fa', 
              border: '1px solid #e9ecef',
              borderRadius: '8px',
              textAlign: 'center',
              color: '#6c757d'
            }}>
              <h3 style={{ color: '#495057', marginBottom: '1rem' }}>No Appointments Yet</h3>
              <p style={{ marginBottom: '1.5rem' }}>
                You haven't booked any appointments yet. Book your first appointment to get started.
              </p>
              <button 
                onClick={() => setTabValue(1)}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#1976d2',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '1rem'
                }}
              >
                Book Your First Appointment
              </button>
            </div>
          )}

          {!loading && safeAppointments.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              
              {/* Upcoming Appointments */}
              {confirmedAppointments.length > 0 && (
                <div>
                  <h3 style={{ color: '#4caf50', marginBottom: '1rem' }}>
                    ✅ Confirmed Appointments ({confirmedAppointments.length})
                  </h3>
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    {confirmedAppointments.map((appointment) => (
                      <AppointmentCard 
                        key={appointment._id || appointment.id} 
                        appointment={appointment} 
                        getStatusColor={getStatusColor}
                        formatAppointmentDate={formatAppointmentDate}
                        getStatusText={getStatusText}
                        onCancel={handleCancel}
                        onView={handleView}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Pending Appointments */}
              {pendingAppointments.length > 0 && (
                <div>
                  <h3 style={{ color: '#ff9800', marginBottom: '1rem' }}>
                    ⏳ Pending Appointments ({pendingAppointments.length})
                  </h3>
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    {pendingAppointments.map((appointment) => (
                      <AppointmentCard 
                        key={appointment._id || appointment.id} 
                        appointment={appointment} 
                        getStatusColor={getStatusColor}
                        formatAppointmentDate={formatAppointmentDate}
                        getStatusText={getStatusText}
                        onCancel={handleCancel}
                        onView={handleView}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Completed Appointments */}
              {completedAppointments.length > 0 && (
                <div>
                  <h3 style={{ color: '#2196f3', marginBottom: '1rem' }}>
                    ✅ Completed Appointments ({completedAppointments.length})
                  </h3>
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    {completedAppointments.map((appointment) => (
                      <AppointmentCard 
                        key={appointment._id || appointment.id} 
                        appointment={appointment} 
                        getStatusColor={getStatusColor}
                        formatAppointmentDate={formatAppointmentDate}
                        getStatusText={getStatusText}
                        onView={handleView}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Cancelled Appointments */}
              {cancelledAppointments.length > 0 && (
                <div>
                  <h3 style={{ color: '#f44336', marginBottom: '1rem' }}>
                    ❌ Cancelled Appointments ({cancelledAppointments.length})
                  </h3>
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    {cancelledAppointments.map((appointment) => (
                      <AppointmentCard 
                        key={appointment._id || appointment.id} 
                        appointment={appointment} 
                        getStatusColor={getStatusColor}
                        formatAppointmentDate={formatAppointmentDate}
                        getStatusText={getStatusText}
                        onView={handleView}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Book New Appointment Tab */}
      {tabValue === 1 && (
        <div>
          <h2 style={{ marginBottom: '1.5rem', color: '#333' }}>Book New Appointment</h2>
          <DoctorSearch onDoctorSelect={handleBookAppointment} />
        </div>
      )}

      {/* Appointment Booking Modal */}
      {bookingOpen && selectedDoctor && (
        <AppointmentBooking
          open={bookingOpen}
          onClose={() => setBookingOpen(false)}
          doctor={selectedDoctor}
          patient={patient}
          onBookingSuccess={handleBookingSuccess}
        />
      )}

      {/* Appointment Details Modal */}
      {showDetailsModal && selectedAppointment && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            padding: '2rem',
            borderRadius: '8px',
            width: '90%',
            maxWidth: '600px',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <h2 style={{ marginBottom: '1.5rem', color: '#2c3e50' }}>Appointment Details</h2>
            
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ color: '#34495e', marginBottom: '1rem' }}>Doctor Information</h3>
              <p>
                <strong>Name:</strong> Dr. {selectedAppointment.doctor?.professionalInfo?.firstName || ''} {selectedAppointment.doctor?.professionalInfo?.lastName || ''}
              </p>
              <p>
                <strong>Specialization:</strong> {selectedAppointment.doctor?.professionalInfo?.specialization || 'N/A'}
              </p>
              <p>
                <strong>Hospital:</strong> {selectedAppointment.doctor?.hospitalInfo?.name || 'N/A'}
              </p>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ color: '#34495e', marginBottom: '1rem' }}>Appointment Information</h3>
              <p>
                <strong>Date:</strong> {formatAppointmentDate(selectedAppointment.appointmentDate)}
              </p>
              <p>
                <strong>Status:</strong> <span style={{
                  color: getStatusColor(selectedAppointment.status),
                  fontWeight: 'bold'
                }}>{getStatusText(selectedAppointment.status)}</span>
              </p>
              <p>
                <strong>Type:</strong> {selectedAppointment.appointmentType || 'Regular Consultation'}
              </p>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ color: '#34495e', marginBottom: '1rem' }}>Medical Details</h3>
              <p>
                <strong>Symptoms:</strong> {selectedAppointment.symptoms || 'N/A'}
              </p>
              <p>
                <strong>Patient Notes:</strong> {selectedAppointment.notes || 'N/A'}
              </p>
              <p>
                <strong>Diagnosis:</strong> {selectedAppointment.diagnosis || 'Pending'}
              </p>
              <p>
                <strong>Prescription:</strong> {selectedAppointment.prescription || 'Pending'}
              </p>
              <p>
                <strong>Doctor's Notes:</strong> {selectedAppointment.doctorNotes || 'No notes added'}
              </p>
            </div>

            {selectedAppointment.followUpRequired && (
              <div style={{ marginBottom: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '6px' }}>
                <h3 style={{ color: '#34495e', marginBottom: '1rem' }}>Follow-up Required</h3>
                {selectedAppointment.nextAppointment && (
                  <p>
                    <strong>Next Appointment:</strong> {formatAppointmentDate(selectedAppointment.nextAppointment)}
                  </p>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
              {selectedAppointment.status === 'pending' && (
                <button
                  onClick={() => {
                    handleCancel(selectedAppointment);
                    setShowDetailsModal(false);
                  }}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: '#e74c3c',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Cancel Appointment
                </button>
              )}
              <button
                onClick={() => setShowDetailsModal(false)}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: '#3498db',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// AppointmentCard component
interface AppointmentCardProps {
  appointment: any;
  getStatusColor: (status: string) => string;
  formatAppointmentDate: (date: string) => string;
  getStatusText: (status: string) => string;
  onCancel?: (appointment: any) => void;
  onView?: (appointment: any) => void;
}

const AppointmentCard: React.FC<AppointmentCardProps> = ({
  appointment,
  getStatusColor,
  formatAppointmentDate,
  getStatusText,
  onCancel,
  onView,
}) => {
  const hasUpdates = Boolean(appointment.diagnosis || appointment.prescription || appointment.doctorNotes);
  
  return (
    <div style={{ 
      border: '1px solid #e0e0e0', 
      borderRadius: '8px', 
      padding: '1.5rem',
      background: 'white',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      transition: 'box-shadow 0.2s ease',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Update Indicator */}
      {hasUpdates && (
        <div style={{
          position: 'absolute',
          top: 0,
          right: 0,
          background: '#27ae60',
          color: 'white',
          padding: '0.25rem 0.75rem',
          fontSize: '0.75rem',
          borderBottomLeftRadius: '8px'
        }}>
          Updated by Doctor
        </div>
      )}

      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'flex-start',
        marginBottom: '1rem'
      }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: '0 0 0.5rem 0', color: '#333' }}>
            Dr. {appointment.doctor?.professionalInfo?.firstName || 'Unknown'} {appointment.doctor?.professionalInfo?.lastName || 'Doctor'}
          </h3>
          <p style={{ color: '#666', margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>
            {appointment.doctor?.professionalInfo?.specialization || 'General Practitioner'}
          </p>
          <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>
            <strong>Hospital:</strong> {appointment.doctor?.hospitalInfo?.name || 'Not specified'}
          </p>
          <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>
            <strong>Date & Time:</strong> {formatAppointmentDate(appointment.appointmentDate)}
          </p>
          <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>
            <strong>Symptoms:</strong> {appointment.symptoms || 'Not specified'}
          </p>
          {appointment.notes && (
            <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>
              <strong>Notes:</strong> {appointment.notes}
            </p>
          )}
          <p style={{ margin: '0', fontSize: '0.9rem' }}>
            <strong>Appointment Type:</strong> {appointment.appointmentType || 'Consultation'}
          </p>

          {/* Doctor Updates Summary */}
          {hasUpdates && (
            <div style={{ 
              marginTop: '1rem',
              padding: '0.75rem',
              background: '#f8f9fa',
              borderRadius: '4px',
              border: '1px solid #e9ecef'
            }}>
              <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', fontWeight: 'bold', color: '#2c3e50' }}>
                Recent Updates:
              </p>
              {appointment.diagnosis && (
                <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: '#34495e' }}>
                  ✓ Diagnosis: {appointment.diagnosis}
                </p>
              )}
              {appointment.prescription && (
                <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: '#34495e' }}>
                  ✓ Prescription added
                </p>
              )}
              {appointment.doctorNotes && (
                <p style={{ margin: '0', fontSize: '0.9rem', color: '#34495e' }}>
                  ✓ Doctor's notes updated
                </p>
              )}
            </div>
          )}

          {/* Follow-up Indicator */}
          {appointment.followUpRequired && (
            <div style={{
              marginTop: '1rem',
              padding: '0.75rem',
              background: '#fff3cd',
              borderRadius: '4px',
              fontSize: '0.9rem',
              color: '#856404',
              border: '1px solid #ffeeba'
            }}>
              <strong>⚠️ Follow-up Required</strong>
              {appointment.nextAppointment && (
                <p style={{ margin: '0.25rem 0 0 0' }}>
                  Next appointment: {formatAppointmentDate(appointment.nextAppointment)}
                </p>
              )}
            </div>
          )}
        </div>
        
        <div style={{ textAlign: 'right', minWidth: '120px' }}>
          <span 
            style={{ 
              display: 'inline-block',
              padding: '0.25rem 0.75rem',
              background: getStatusColor(appointment.status),
              color: 'white',
              borderRadius: '16px',
              fontSize: '0.75rem',
              fontWeight: '600',
              marginBottom: '0.5rem'
            }}
          >
            {getStatusText(appointment.status)}
          </span>
          <p style={{ margin: '0.5rem 0', fontSize: '1.1rem', fontWeight: 'bold', color: '#1976d2' }}>
            ${appointment.doctor?.consultationFee || '150'}
          </p>
          <p style={{ margin: '0', fontSize: '0.8rem', color: '#666' }}>
            Consultation Fee
          </p>
        </div>
      </div>
      
      <div style={{ 
        borderTop: '1px solid #f0f0f0', 
        paddingTop: '1rem',
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '0.5rem',
        marginTop: '1rem'
      }}>
        <button 
          onClick={() => onView && onView(appointment)}
          style={{
            padding: '0.5rem 1rem',
            background: hasUpdates ? '#27ae60' : 'white',
            color: hasUpdates ? 'white' : '#333',
            border: hasUpdates ? 'none' : '1px solid #ddd',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem'
          }}
        >
          {hasUpdates && <span>🔔</span>}
          View {hasUpdates ? 'Updates' : 'Details'}
        </button>
        {(appointment.status === 'pending' || appointment.status === 'confirmed') && onCancel && (
          <button 
            onClick={() => onCancel(appointment)}
            style={{
              padding: '0.5rem 1rem',
              border: '1px solid #f44336',
              background: 'white',
              color: '#f44336',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '0.8rem'
            }}
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
};

export default Appointments;