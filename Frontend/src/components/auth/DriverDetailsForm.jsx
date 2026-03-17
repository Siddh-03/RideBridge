
import React from 'react';

const DriverDetailsForm = ({ formData, onChange }) => {
  return (
    <div className="space-y-4 border-t border-white/20 pt-4">
      <h3 className="text-lg font-semibold text-white">Driver Details</h3>
      <select
        name="vehicleType"
        value={formData.vehicleType}
        onChange={onChange}
        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white input-glow focus:outline-none"
      >
        <option value="">Select Vehicle Type</option>
        <option value="bike">Bike</option>
        <option value="car">Car</option>
        <option value="suv">SUV</option>
        <option value="other">Other</option>
      </select>
      <input
        type="number"
        name="seats"
        value={formData.seats}
        onChange={onChange}
        placeholder="Available Seats"
        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 input-glow focus:outline-none"
        min="1"
        max={formData.vehicleType === 'bike' ? '2' : '7'}
      />
      <input
        type="text"
        name="license"
        value={formData.license}
        onChange={onChange}
        placeholder="License Number"
        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 input-glow focus:outline-none"
      />
    </div>
  );
};

export default DriverDetailsForm;
