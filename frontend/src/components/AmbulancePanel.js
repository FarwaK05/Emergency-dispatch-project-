import React, { useState } from 'react';

const SECTOR_DEFAULTS = {
  'F-6': { lat: 33.7294, lng: 73.0762 },
  'F-7': { lat: 33.7215, lng: 73.0575 },
  'G-6': { lat: 33.7138, lng: 73.0858 },
  'G-7': { lat: 33.7042, lng: 73.0685 },
};

export default function AmbulancePanel({ ambulances, onUpdateStatus, onCreateAmbulance }) {
  const [showAdd, setShowAdd] = useState(false);
  const [callsign, setCallsign] = useState('');
  const [driverName, setDriverName] = useState('');
  const [sector, setSector] = useState('F-6');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!callsign.trim() || !driverName.trim()) return;
    const coords = SECTOR_DEFAULTS[sector];
    onCreateAmbulance({
      callsign: callsign.toUpperCase(),
      driver_name: driverName,
      sector,
      lat: coords.lat,
      lng: coords.lng,
      status: 'Available',
    });
    setCallsign('');
    setDriverName('');
    setShowAdd(false);
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Ambulance Fleet Management</h2>
        <button className="btn btn-outline" onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : '+ Add Unit'}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} style={{ marginBottom: '14px', background: '#090d16', padding: '12px', borderRadius: '8px', border: '1px solid #1f2937' }}>
          <div className="form-grid">
            <input
              type="text"
              placeholder="Callsign (e.g., AMB-106)"
              value={callsign}
              onChange={(e) => setCallsign(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Driver Name"
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
              required
            />
            <select value={sector} onChange={(e) => setSector(e.target.value)} style={{ gridColumn: 'span 2' }}>
              <option value="F-6">Station: Sector F-6</option>
              <option value="F-7">Station: Sector F-7</option>
              <option value="G-6">Station: Sector G-6</option>
              <option value="G-7">Station: Sector G-7</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">Deploy Unit to Fleet</button>
        </form>
      )}

      <div className="item-list">
        {ambulances.map((amb) => (
          <div key={amb.id} className="list-card">
            <div>
              <div style={{ fontWeight: '700', fontSize: '0.92rem', marginBottom: '2px' }}>
                {amb.callsign} <span style={{ color: '#9ca3af', fontWeight: '400' }}>• {amb.driver_name}</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
                Sector {amb.sector} ({amb.lat.toFixed(4)}, {amb.lng.toFixed(4)}) •{' '}
                <span className={`status-${amb.status}`}>{amb.status}</span>
              </div>
            </div>

            <select
              value={amb.status}
              disabled={amb.status === 'Busy'}
              onChange={(e) => onUpdateStatus(amb.id, e.target.value)}
              style={{
                background: '#111827',
                color: '#f3f4f6',
                border: '1px solid #374151',
                padding: '6px 9px',
                borderRadius: '6px',
                fontSize: '0.8rem',
              }}
            >
              <option value="Available">Available</option>
              <option value="Busy" disabled>Busy (En Route)</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}