import React, { useState, useEffect } from 'react';
import { Doctor } from '../../types';
import { doctorAPI } from '../../services/api';
import './AvailabilityManager.css';

interface Props {
  doctor: Doctor | null;
  onUpdate: () => void;
}

const AvailabilityManager: React.FC<Props> = ({ doctor, onUpdate }) => {
  const [availability, setAvailability] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const daysOfWeek = [
    { id: 0, name: 'Sunday' },
    { id: 1, name: 'Monday' },
    { id: 2, name: 'Tuesday' },
    { id: 3, name: 'Wednesday' },
    { id: 4, name: 'Thursday' },
    { id: 5, name: 'Friday' },
    { id: 6, name: 'Saturday' }
  ];

  const timeSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'
  ];

  useEffect(() => {
    if (doctor?.availability) {
      setAvailability(doctor.availability);
    }
  }, [doctor]);

  // Convert individual time slots to time ranges for the day
  const convertSlotsToRanges = (dayId: number) => {
    const daySlots = availability
      .filter(slot => slot.dayOfWeek === dayId && slot.isAvailable)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    if (daySlots.length === 0) return [];

    const ranges = [];
    let currentRange = { start: daySlots[0].startTime, end: daySlots[0].endTime };

    for (let i = 1; i < daySlots.length; i++) {
      const slot = daySlots[i];
      // If this slot starts right after the current range ends, extend the range
      if (slot.startTime === currentRange.end) {
        currentRange.end = slot.endTime;
      } else {
        // End the current range and start a new one
        ranges.push({ ...currentRange });
        currentRange = { start: slot.startTime, end: slot.endTime };
      }
    }
    ranges.push(currentRange);
    return ranges;
  };

  const handleTimeSlotToggle = (dayId: number, startTime: string) => {
    const existingSlotIndex = availability.findIndex(
      slot => slot.dayOfWeek === dayId && slot.startTime === startTime
    );

    if (existingSlotIndex >= 0) {
      // Remove slot
      const updatedAvailability = availability.filter(
        (_, index) => index !== existingSlotIndex
      );
      setAvailability(updatedAvailability);
    } else {
      // Add slot (30-minute duration)
      const endTimeDate = new Date(`1970-01-01T${startTime}:00`);
      endTimeDate.setMinutes(endTimeDate.getMinutes() + 30);
      const calculatedEndTime = endTimeDate.toTimeString().slice(0, 5);

      const newSlot = {
        dayOfWeek: dayId,
        startTime,
        endTime: calculatedEndTime,
        isAvailable: true
      };

      setAvailability([...availability, newSlot]);
    }
  };

  const handleRangeToggle = (dayId: number, startTime: string, endTime: string) => {
    // Remove all existing slots for this day
    const filteredAvailability = availability.filter(slot => slot.dayOfWeek !== dayId);
    
    // Add new range as individual 30-minute slots
    const newSlots = [];
    let current = new Date(`1970-01-01T${startTime}:00`);
    const end = new Date(`1970-01-01T${endTime}:00`);
    
    while (current < end) {
      const slotStart = current.toTimeString().slice(0, 5);
      current.setMinutes(current.getMinutes() + 30);
      const slotEnd = current.toTimeString().slice(0, 5);
      
      newSlots.push({
        dayOfWeek: dayId,
        startTime: slotStart,
        endTime: slotEnd,
        isAvailable: true
      });
    }
    
    setAvailability([...filteredAvailability, ...newSlots]);
  };

  const isSlotSelected = (dayId: number, startTime: string) => {
    return availability.some(
      slot => slot.dayOfWeek === dayId && slot.startTime === startTime
    );
  };

  const handleSaveAvailability = async () => {
    setLoading(true);
    try {
      // call the dedicated availability endpoint
      await doctorAPI.updateAvailability({ availability });
      onUpdate();
      alert('Availability updated successfully!');
    } catch (error) {
      console.error('Error updating availability:', error);
      alert('Failed to update availability');
    } finally {
      setLoading(false);
    }
  };

  const getSlotsForDay = (dayId: number) => {
    return availability
      .filter(slot => slot.dayOfWeek === dayId)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  // Common time ranges for quick selection
  const commonRanges = [
    { label: 'Morning (9 AM - 12 PM)', start: '09:00', end: '12:00' },
    { label: 'Afternoon (1 PM - 5 PM)', start: '13:00', end: '17:00' },
    { label: 'Full Day (9 AM - 5 PM)', start: '09:00', end: '17:00' }
  ];

  return (
    <div className="availability-manager">
      <div className="section-header">
        <h2>Manage Availability</h2>
        <p>Set your weekly availability for appointments</p>
      </div>

      {/* Quick Range Selection */}
      <div className="quick-ranges">
        <h3>Quick Selection</h3>
        <div className="range-buttons">
          {commonRanges.map((range, index) => (
            <button
              key={index}
              type="button"
              className="range-btn"
              onClick={() => {
                daysOfWeek.forEach(day => {
                  handleRangeToggle(day.id, range.start, range.end);
                });
              }}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      <div className="availability-grid">
        {daysOfWeek.map(day => (
          <div key={day.id} className="day-column">
            <h4>{day.name}</h4>
            
            {/* Time slot grid */}
            <div className="time-slots">
              {timeSlots.map(time => (
                <button
                  key={time}
                  type="button"
                  className={`time-slot-btn ${
                    isSlotSelected(day.id, time) ? 'selected' : ''
                  }`}
                  onClick={() => handleTimeSlotToggle(day.id, time)}
                >
                  {time}
                </button>
              ))}
            </div>
            
            {/* Selected ranges display */}
            {getSlotsForDay(day.id).length > 0 && (
              <div className="selected-slots">
                <strong>Available:</strong>
                {convertSlotsToRanges(day.id).map((range, index) => (
                  <div key={index} className="slot-display">
                    {range.start} - {range.end}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="current-availability">
        <h3>Current Availability</h3>
        {availability.length === 0 ? (
          <p>No availability set</p>
        ) : (
          <div className="availability-list">
            {daysOfWeek.map(day => {
              const ranges = convertSlotsToRanges(day.id);
              return ranges.length > 0 ? (
                <div key={day.id} className="day-availability">
                  <strong>{day.name}:</strong>{' '}
                  {ranges.map(range => `${range.start}-${range.end}`).join(', ')}
                </div>
              ) : null;
            })}
          </div>
        )}
      </div>

      <div className="action-buttons">
        <button
          onClick={handleSaveAvailability}
          className="btn-primary"
          disabled={loading}
        >
          {loading ? 'Saving...' : 'Save Availability'}
        </button>
      </div>


    </div>
  );
};

export default AvailabilityManager;