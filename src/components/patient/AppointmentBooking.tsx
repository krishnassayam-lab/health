import React, { useState, useEffect } from 'react';
import { appointmentAPI } from '../../services/api';
import { Doctor, Patient } from '../../types';
import { TimeSlot, AvailabilitySlot } from '../../types/response';

interface AppointmentBookingProps {
  open: boolean;
  onClose: () => void;
  doctor: Doctor;
  patient: Patient;
  onBookingSuccess: () => void;
}

interface TimePeriod {
  start: number;
  end: number;
  slots: TimeSlot[];
  label: string;
  key: string;
}

const AppointmentBooking: React.FC<AppointmentBookingProps> = ({
  open,
  onClose,
  doctor,
  patient,
  onBookingSuccess
}) => {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [symptoms, setSymptoms] = useState('');
  const [notes, setNotes] = useState('');
  const [appointmentType, setAppointmentType] = useState('consultation');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Day names for display
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  useEffect(() => {
    if (open) {
      setSelectedDate('');
      setSelectedTime('');
      setSymptoms('');
      setNotes('');
      setAppointmentType('consultation');
      setError('');
      setSuccess('');
      setTimeSlots([]);
    }
  }, [open]);

  // Fetch available time slots when date is selected
  useEffect(() => {
    if (selectedDate && doctor?._id) {
      fetchAvailableSlots(selectedDate);
    } else {
      setTimeSlots([]);
      setSelectedTime('');
    }
  }, [selectedDate, doctor]);

  const fetchAvailableSlots = async (date: string) => {
    setLoadingSlots(true);
    setSelectedTime('');
    try {
      const response = await appointmentAPI.getAvailableSlots(doctor._id, date);
      
      // Handle different response structures
      let slots: TimeSlot[] = [];
      const resData: any = response.data?.data || response.data;
      if (resData?.timeSlots) {
        slots = resData.timeSlots;
      } else if (resData?.slots) {
        // slots might be strings like ['09:00', '09:30'] - normalize to TimeSlot
        if (Array.isArray(resData.slots) && typeof resData.slots[0] === 'string') {
          slots = resData.slots.map((t: string) => ({ time: t, available: true, formattedTime: formatTimeString(t) }));
        } else {
          slots = resData.slots;
        }
      } else if (resData?.availability) {
        // Convert availability to time slots
        const selectedDay = new Date(date).getDay();
        slots = resData.availability
          .filter((slot: AvailabilitySlot) => slot.dayOfWeek === selectedDay && slot.isAvailable)
          .map((slot: AvailabilitySlot) => ({
            time: slot.startTime,
            available: true,
            formattedTime: formatTimeString(slot.startTime)
          }));
      }
      
      // Format the slots with proper formattedTime
      const formattedSlots = slots.map((slot: any) => ({
        time: slot.time || slot.startTime,
        available: slot.available !== false,
        formattedTime: slot.formattedTime || formatTimeString(slot.time || slot.startTime)
      }));
      
      // Filter to show only available slots
      const availableSlots = formattedSlots.filter((slot: TimeSlot) => slot.available);
      setTimeSlots(availableSlots);
      
    } catch (error) {
      console.error('Error fetching available slots:', error);
      // If API fails, generate available slots from doctor's availability
      const generatedSlots = generateTimeSlots();
      setTimeSlots(generatedSlots);
    } finally {
      setLoadingSlots(false);
    }
  };

  // Helper function to format time string
  const formatTimeString = (timeString: string): string => {
    try {
      const [hours, minutes] = timeString.split(':').map(Number);
      const date = new Date();
      date.setHours(hours, minutes, 0, 0);
      return date.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
    } catch (error) {
      return timeString; // Return original if formatting fails
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedDate || !selectedTime) {
      setError('Please select appointment date and time');
      return;
    }

    if (!symptoms.trim()) {
      setError('Please describe your symptoms');
      return;
    }

    const appointmentDateTime = new Date(`${selectedDate}T${selectedTime}`);
    
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const appointmentData = {
        patient: patient._id,
        doctor: doctor._id,
        appointmentDate: appointmentDateTime,
        symptoms: symptoms.trim(),
        notes: notes.trim(),
        appointmentType,
        status: 'pending'
      };

      await appointmentAPI.create(appointmentData);
      
      setSuccess('Appointment booked successfully!');
      
      // Clear form and close modal after success
      setTimeout(() => {
        onBookingSuccess();
        onClose();
      }, 1500);
      
    } catch (err: any) {
      console.error('Booking error details:', err);
      
      // Extract detailed error message
      let errorMessage = 'Failed to book appointment';
      
      if (err.response) {
        // Server responded with error status
        const { data, status } = err.response;
        
        if (status === 400) {
          errorMessage = data.message || 'Invalid appointment data. Please check your information.';
        } else if (status === 409) {
          errorMessage = data.message || 'This time slot is already booked. Please choose another time.';
        } else if (status === 422) {
          errorMessage = data.message || 'Validation error. Please check your input.';
        } else if (status >= 500) {
          errorMessage = 'Server error. Please try again later.';
        } else if (data?.message) {
          errorMessage = data.message;
        }
      } else if (err.request) {
        // Request was made but no response received
        errorMessage = 'Network error. Please check your internet connection and try again.';
      } else {
        // Something else happened
        errorMessage = err.message || 'An unexpected error occurred. Please try again.';
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Get doctor's availability for the selected day
  const getDayAvailability = () => {
    if (!selectedDate) return null;
    
    const selectedDay = new Date(selectedDate).getDay();
    const daySlots = doctor?.availability?.filter((slot: AvailabilitySlot) => 
      slot.dayOfWeek === selectedDay && slot.isAvailable
    );
    
    if (!daySlots || daySlots.length === 0) return null;
    
    // Return the first slot (for backward compatibility)
    // The actual time slots will be generated from all available slots
    return daySlots[0];
  };

  // Generate time slots based on doctor's availability (fallback)
  const generateTimeSlots = (): TimeSlot[] => {
    const dayAvailability = getDayAvailability();
    if (!dayAvailability) return [];

    const slots: TimeSlot[] = [];
    
    try {
      // Get all slots for the selected day
      const daySlots = doctor?.availability?.filter((slot: AvailabilitySlot) => 
        slot.dayOfWeek === new Date(selectedDate).getDay() && slot.isAvailable
      ) || [];

      // If we have individual time slots, use them
      if (daySlots.length > 0) {
        daySlots.forEach((slot: AvailabilitySlot) => {
          const timeString = slot.startTime;
          const formattedTime = formatTimeString(slot.startTime);
          
          slots.push({
            time: timeString,
            available: true,
            formattedTime
          });
        });
      } else {
        // Fallback: generate slots from time range (your existing code)
        const [startHours, startMinutes] = dayAvailability.startTime.split(':').map(Number);
        const [endHours, endMinutes] = dayAvailability.endTime.split(':').map(Number);
        
        const startTime = new Date();
        startTime.setHours(startHours, startMinutes, 0, 0);
        
        const endTime = new Date();
        endTime.setHours(endHours, endMinutes, 0, 0);
        
        // Generate 30-minute slots
        let current = new Date(startTime);
        while (current < endTime) {
          const timeString = current.toTimeString().slice(0, 5);
          const formattedTime = current.toLocaleTimeString('en-US', { 
            hour: 'numeric', 
            minute: '2-digit',
            hour12: true 
          });
          
          slots.push({
            time: timeString,
            available: true,
            formattedTime
          });
          
          // Add 30 minutes
          current.setMinutes(current.getMinutes() + 30);
        }
      }
    } catch (error) {
      console.error('Error generating time slots:', error);
    }
    
    return slots;
  };

  // Get available days for the next 2 weeks
  const getAvailableDays = () => {
    const days: Array<{
      date: string;
      dayName: string;
      formattedDate: string;
      fullDate: string;
    }> = [];
    const today = new Date();
    
    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      
      const dayOfWeek = date.getDay();
      const isAvailable = doctor?.availability?.some((slot: AvailabilitySlot) => 
        slot.dayOfWeek === dayOfWeek && slot.isAvailable
      );
      
      if (isAvailable) {
        days.push({
          date: date.toISOString().split('T')[0],
          dayName: dayNames[dayOfWeek],
          formattedDate: date.toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
          }),
          fullDate: date.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric'
          })
        });
      }
    }
    
    return days;
  };

  // Group time slots by time periods (Morning, Afternoon, Evening)
  const groupTimeSlotsByPeriod = (slots: TimeSlot[]): TimePeriod[] => {
    const periods: TimePeriod[] = [
      { start: 5, end: 12, slots: [], label: 'Morning', key: 'morning' },
      { start: 12, end: 17, slots: [], label: 'Afternoon', key: 'afternoon' },
      { start: 17, end: 22, slots: [], label: 'Evening', key: 'evening' }
    ];

    slots.forEach(slot => {
      try {
        const hour = parseInt(slot.time.split(':')[0]);
        
        if (hour >= periods[0].start && hour < periods[0].end) {
          periods[0].slots.push(slot);
        } else if (hour >= periods[1].start && hour < periods[1].end) {
          periods[1].slots.push(slot);
        } else if (hour >= periods[2].start && hour < periods[2].end) {
          periods[2].slots.push(slot);
        }
      } catch (error) {
        console.error('Error grouping time slot:', error, slot);
      }
    });

    // Filter out empty periods and ensure unique keys
    return periods
      .filter(period => period.slots.length > 0)
      .map((period, index) => ({
        ...period,
        key: `${period.label}-${index}`
      }));
  };

  const availableDays = getAvailableDays();
  const dayAvailability = getDayAvailability();
  const availableTimeSlots = timeSlots.length > 0 ? timeSlots : generateTimeSlots();
  const groupedTimeSlots = groupTimeSlotsByPeriod(availableTimeSlots);

  // Auto-hide success message after 3 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  // Auto-hide error message after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  if (!open) return null;

  return (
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
        borderRadius: '8px',
        maxWidth: '900px',
        width: '95%',
        maxHeight: '95vh',
        overflow: 'auto'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0 }}>
            Book Appointment with Dr. {doctor?.professionalInfo?.firstName} {doctor?.professionalInfo?.lastName}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.5rem',
              cursor: 'pointer',
              color: '#666',
              padding: '0.25rem'
            }}
          >
            ×
          </button>
        </div>
        
        {/* Doctor Availability Overview */}
        <div style={{
          padding: '1rem',
          background: '#e8f5e8',
          border: '1px solid #4caf50',
          borderRadius: '8px',
          marginBottom: '1.5rem'
        }}>
          <h3 style={{ margin: '0 0 0.5rem 0', color: '#2e7d32', fontSize: '1rem' }}>
            📅 Doctor's Weekly Availability
          </h3>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
            gap: '0.5rem',
            fontSize: '0.85rem'
          }}>
            {doctor?.availability
              ?.filter((slot: AvailabilitySlot) => slot.isAvailable)
              .sort((a: AvailabilitySlot, b: AvailabilitySlot) => a.dayOfWeek - b.dayOfWeek)
              .map((slot: AvailabilitySlot, index: number) => (
                <div 
                  key={`availability-${slot.dayOfWeek}-${slot.startTime}-${slot.endTime}-${index}`} 
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <span style={{ 
                    fontWeight: 'bold', 
                    minWidth: '70px',
                    color: '#2e7d32'
                  }}>
                    {dayNames[slot.dayOfWeek].slice(0, 3)}
                  </span>
                  <span style={{ color: '#666' }}>
                    {slot.startTime} - {slot.endTime}
                  </span>
                </div>
              ))}
          </div>
        </div>
        
        {/* Success Message */}
        {success && (
          <div style={{
            padding: '1rem',
            background: '#e8f5e8',
            border: '1px solid #4caf50',
            borderRadius: '8px',
            marginBottom: '1rem',
            color: '#2e7d32',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            ✅ {success}
          </div>
        )}
        
        {/* Error Message */}
        {error && (
          <div style={{
            padding: '1rem',
            background: '#ffebee',
            border: '1px solid #f44336',
            borderRadius: '8px',
            marginBottom: '1rem',
            color: '#c62828',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            ⚠️ {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gap: '2rem' }}>
            
            {/* Step 1: Select Date */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <div style={{
                  width: '24px',
                  height: '24px',
                  background: '#1976d2',
                  color: 'white',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.8rem',
                  fontWeight: 'bold'
                }}>
                  1
                </div>
                <label style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                  Select Appointment Date
                </label>
              </div>
              
              {availableDays.length === 0 ? (
                <div style={{
                  padding: '2rem',
                  background: '#fff3e0',
                  border: '1px solid #ff9800',
                  borderRadius: '8px',
                  textAlign: 'center',
                  color: '#e65100'
                }}>
                  📅 No available dates in the next two weeks. Please check back later.
                </div>
              ) : (
                <div>
                  <div style={{ 
                    marginBottom: '1rem',
                    color: '#666',
                    fontSize: '0.9rem'
                  }}>
                    Available dates for the next 2 weeks:
                  </div>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
                    gap: '0.75rem',
                    maxHeight: '300px',
                    overflowY: 'auto',
                    padding: '1rem',
                    border: '2px solid #e0e0e0',
                    borderRadius: '8px',
                    background: '#fafafa'
                  }}>
                    {availableDays.map((day, index) => (
                      <button
                        key={`date-${day.date}-${index}`}
                        type="button"
                        onClick={() => setSelectedDate(day.date)}
                        style={{
                          padding: '1rem 0.75rem',
                          border: selectedDate === day.date ? '2px solid #1976d2' : '1px solid #ddd',
                          background: selectedDate === day.date ? '#1976d2' : 'white',
                          color: selectedDate === day.date ? 'white' : 'black',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                          textAlign: 'center',
                          transition: 'all 0.2s ease',
                          minHeight: '80px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          alignItems: 'center'
                        }}
                        onMouseEnter={(e) => {
                          if (selectedDate !== day.date) {
                            e.currentTarget.style.background = '#f0f8ff';
                            e.currentTarget.style.borderColor = '#1976d2';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (selectedDate !== day.date) {
                            e.currentTarget.style.background = 'white';
                            e.currentTarget.style.borderColor = '#ddd';
                          }
                        }}
                      >
                        <div style={{ 
                          fontWeight: 'bold', 
                          fontSize: '1rem',
                          marginBottom: '0.25rem'
                        }}>
                          {day.dayName}
                        </div>
                        <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>
                          {day.formattedDate}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Select Time Slot */}
            {selectedDate && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <div style={{
                    width: '24px',
                    height: '24px',
                    background: '#1976d2',
                    color: 'white',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.8rem',
                    fontWeight: 'bold'
                  }}>
                    2
                  </div>
                  <label style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                    Select Time Slot
                  </label>
                </div>
                
                {dayAvailability ? (
                  <div>
                    <div style={{ 
                      marginBottom: '1rem', 
                      padding: '1rem',
                      background: '#e3f2fd',
                      border: '1px solid #2196f3',
                      borderRadius: '8px',
                      fontSize: '0.9rem'
                    }}>
                      <strong>Selected Date:</strong> {availableDays.find(d => d.date === selectedDate)?.fullDate}
                      <br />
                      <strong>Available Hours:</strong> {dayAvailability.startTime} - {dayAvailability.endTime}
                    </div>
                    
                    {loadingSlots ? (
                      <div style={{ 
                        padding: '3rem', 
                        textAlign: 'center',
                        color: '#666',
                        background: '#f5f5f5',
                        borderRadius: '8px'
                      }}>
                        <div style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>⏳</div>
                        Loading available time slots...
                      </div>
                    ) : availableTimeSlots.length === 0 ? (
                      <div style={{
                        padding: '2rem',
                        background: '#fff3e0',
                        border: '1px solid #ff9800',
                        borderRadius: '8px',
                        textAlign: 'center',
                        color: '#e65100'
                      }}>
                        <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>😔</div>
                        No available time slots for this date.<br />
                        All slots are booked or the doctor is unavailable.
                      </div>
                    ) : (
                      <div>
                        <div style={{ 
                          marginBottom: '1rem', 
                          fontSize: '1rem',
                          color: '#4caf50',
                          fontWeight: 'bold',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>
                          <span>✅</span>
                          {availableTimeSlots.length} available time slots
                          {selectedTime && (
                            <span style={{ 
                              fontSize: '0.9rem', 
                              color: '#1976d2',
                              marginLeft: '1rem'
                            }}>
                              Selected: {availableTimeSlots.find(slot => slot.time === selectedTime)?.formattedTime || selectedTime}
                            </span>
                          )}
                        </div>
                        
                        {/* Grouped Time Slots */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                          {groupedTimeSlots.map((period) => (
                            <div key={period.key}>
                              <h4 style={{ 
                                margin: '0 0 0.75rem 0', 
                                color: '#555',
                                fontSize: '1rem',
                                padding: '0.5rem 1rem',
                                background: '#f8f9fa',
                                borderRadius: '6px',
                                borderLeft: '4px solid #1976d2'
                              }}>
                                {period.label} Slots ({period.slots.length} available)
                              </h4>
                              <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                                gap: '0.75rem',
                                padding: '1rem',
                                border: '1px solid #e0e0e0',
                                borderRadius: '8px',
                                background: 'white'
                              }}>
                                {period.slots.map((slot, slotIndex) => (
                                  <button
                                    key={`time-${slot.time}-${slotIndex}`}
                                    type="button"
                                    onClick={() => setSelectedTime(slot.time)}
                                    style={{
                                      padding: '1rem 0.5rem',
                                      border: selectedTime === slot.time ? '2px solid #1976d2' : '1px solid #4caf50',
                                      background: selectedTime === slot.time ? '#1976d2' : '#e8f5e8',
                                      color: selectedTime === slot.time ? 'white' : '#2e7d32',
                                      borderRadius: '8px',
                                      cursor: 'pointer',
                                      fontSize: '0.9rem',
                                      textAlign: 'center',
                                      fontWeight: 'bold',
                                      transition: 'all 0.2s ease',
                                      minHeight: '50px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center'
                                    }}
                                    onMouseEnter={(e) => {
                                      if (selectedTime !== slot.time) {
                                        e.currentTarget.style.background = '#c8e6c9';
                                        e.currentTarget.style.transform = 'translateY(-2px)';
                                      }
                                    }}
                                    onMouseLeave={(e) => {
                                      if (selectedTime !== slot.time) {
                                        e.currentTarget.style.background = '#e8f5e8';
                                        e.currentTarget.style.transform = 'translateY(0)';
                                      }
                                    }}
                                  >
                                    {slot.formattedTime || slot.time}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{
                    padding: '2rem',
                    background: '#ffebee',
                    border: '1px solid #f44336',
                    borderRadius: '8px',
                    textAlign: 'center',
                    color: '#c62828'
                  }}>
                    <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>❌</div>
                    Doctor is not available on this day.
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Appointment Details */}
            {(selectedDate && selectedTime) && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <div style={{
                    width: '24px',
                    height: '24px',
                    background: '#1976d2',
                    color: 'white',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.8rem',
                    fontWeight: 'bold'
                  }}>
                    3
                  </div>
                  <label style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                    Appointment Details
                  </label>
                </div>

                <div style={{ display: 'grid', gap: '1.5rem' }}>
                  {/* Appointment Type and Fee */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#555' }}>
                        Appointment Type
                      </label>
                      <select
                        value={appointmentType}
                        onChange={(e) => setAppointmentType(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          border: '1px solid #ddd',
                          borderRadius: '6px',
                          fontSize: '1rem',
                          background: 'white'
                        }}
                      >
                        <option value="consultation">Consultation</option>
                        <option value="follow-up">Follow-up</option>
                        <option value="checkup">Regular Checkup</option>
                        <option value="emergency">Emergency</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#555' }}>
                        Consultation Fee
                      </label>
                      <div style={{
                        padding: '0.75rem',
                        background: 'linear-gradient(135deg, #1976d2, #42a5f5)',
                        border: '1px solid #1976d2',
                        borderRadius: '6px',
                        fontSize: '1.1rem',
                        fontWeight: 'bold',
                        color: 'white',
                        textAlign: 'center'
                      }}>
                        ${doctor?.consultationFee || '150'}
                      </div>
                    </div>
                  </div>

                  {/* Symptoms */}
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#555' }}>
                      Symptoms & Reason for Visit *
                    </label>
                    <textarea
                      value={symptoms}
                      onChange={(e) => setSymptoms(e.target.value)}
                      required
                      rows={4}
                      placeholder="Please describe your symptoms or reason for the appointment in detail..."
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #ddd',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        resize: 'vertical',
                        fontFamily: 'inherit'
                      }}
                    />
                  </div>

                  {/* Additional Notes */}
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#555' }}>
                      Additional Notes (Optional)
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      placeholder="Any additional information you'd like to share with the doctor..."
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #ddd',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        resize: 'vertical',
                        fontFamily: 'inherit'
                      }}
                    />
                  </div>

                  {/* Appointment Summary */}
                  <div style={{
                    padding: '1.5rem',
                    background: 'linear-gradient(135deg, #f5f5f5, #e8e8e8)',
                    borderRadius: '8px',
                    border: '1px solid #ddd'
                  }}>
                    <h3 style={{ margin: '0 0 1rem 0', color: '#333', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      📋 Appointment Summary
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <p style={{ margin: '0.5rem 0' }}>
                          <strong>Doctor:</strong><br />
                          Dr. {doctor?.professionalInfo?.firstName} {doctor?.professionalInfo?.lastName}
                        </p>
                        <p style={{ margin: '0.5rem 0' }}>
                          <strong>Specialization:</strong><br />
                          {doctor?.professionalInfo?.specialization}
                        </p>
                      </div>
                      <div>
                        <p style={{ margin: '0.5rem 0' }}>
                          <strong>Hospital:</strong><br />
                          {doctor?.hospitalInfo?.name || 'Not specified'}
                        </p>
                        <p style={{ margin: '0.5rem 0' }}>
                          <strong>Date & Time:</strong><br />
                          {selectedDate ? new Date(selectedDate).toLocaleDateString('en-US', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          }) : 'Not selected'} at {' '}
                          {selectedTime ? 
                            availableTimeSlots.find(slot => slot.time === selectedTime)?.formattedTime || 
                            new Date(`2000-01-01T${selectedTime}`).toLocaleTimeString('en-US', { 
                              hour: 'numeric', 
                              minute: '2-digit',
                              hour12: true 
                            }) : 'Not selected'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div style={{ 
            display: 'flex', 
            gap: '1rem', 
            justifyContent: 'flex-end',
            marginTop: '2rem',
            paddingTop: '1.5rem',
            borderTop: '1px solid #e0e0e0'
          }}>
            <button 
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: '0.75rem 1.5rem',
                border: '1px solid #ddd',
                background: 'white',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: '500',
                minWidth: '100px',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f5f5f5';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'white';
              }}
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={loading || !selectedDate || !selectedTime}
              style={{
                padding: '0.75rem 2rem',
                border: 'none',
                background: (loading || !selectedDate || !selectedTime) ? '#ccc' : '#1976d2',
                color: 'white',
                borderRadius: '6px',
                cursor: (loading || !selectedDate || !selectedTime) ? 'not-allowed' : 'pointer',
                fontSize: '1rem',
                fontWeight: '600',
                minWidth: '160px',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                if (!loading && selectedDate && selectedTime) {
                  e.currentTarget.style.background = '#1565c0';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }
              }}
              onMouseLeave={(e) => {
                if (!loading && selectedDate && selectedTime) {
                  e.currentTarget.style.background = '#1976d2';
                  e.currentTarget.style.transform = 'translateY(0)';
                }
              }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <div style={{ 
                    width: '16px', 
                    height: '16px', 
                    border: '2px solid transparent',
                    borderTop: '2px solid white',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                  Booking...
                </span>
              ) : (
                `Book Appointment - $${doctor?.consultationFee || '150'}`
              )}
            </button>
          </div>
        </form>

        {/* CSS for spinner animation */}
        <style>
          {`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}
        </style>
      </div>
    </div>
  );
};

export default AppointmentBooking;