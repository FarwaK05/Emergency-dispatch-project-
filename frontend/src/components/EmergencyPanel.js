import React, { useState, useEffect } from 'react';

const INCIDENT_PRESETS = [
  { label: 'Cardiac Arrest', defaultSeverity: 4 },
  { label: 'Multi-Vehicle Collision', defaultSeverity: 4 },
  { label: 'Severe Burn / Fire Injury', defaultSeverity: 4 },
  { label: 'Stroke / Unconscious Patient', defaultSeverity: 4 },
  { label: 'Acute Chest Pain', defaultSeverity: 3 },
  { label: 'Respiratory Distress', defaultSeverity: 3 },
  { label: 'Fracture / Trauma Injury', defaultSeverity: 3 },
  { label: 'Roadside Motorcycle Accident', defaultSeverity: 2 },
  { label: 'Minor Fall Injury', defaultSeverity: 2 },
  { label: 'Heat Exhaustion / Dehydration', defaultSeverity: 1 },
  { label: 'Routine Patient Transfer', defaultSeverity: 1 },
];

const SEVERITY_LABELS = {
  4: 'Critical (4)',
  3: 'High (3)',
  2: 'Medium (2)',
  1: 'Low (1)',
};

// Automatically infer Islamabad sector from clicked latitude/longitude
function detectSector(lat, lng) {
  const isNorth = parseFloat(lat) >= 33.7180; // F-series vs G-series
  const isWest = parseFloat(lng) < 73.0720;   // 7-series vs 6-series
  if (isNorth && isWest) return 'F-7';
  if (isNorth && !isWest) return 'F-6';
  if (!isNorth && isWest) return 'G-7';
  return 'G-6';
}

export default function EmergencyPanel({ emergencies, clickedCoords, onCreateEmergency, onCompleteEmergency }) {
  const [title, setTitle] = useState(INCIDENT_PRESETS[0].label);
  const [sector, setSector] = useState('F-7');
  const [lat, setLat] = useState('33.7205');
  const [lng, setLng] = useState('73.0650');
  const [severity, setSeverity] = useState(INCIDENT_PRESETS[0].defaultSeverity);

  useEffect(() => {
    if (clickedCoords) {
      setLat(clickedCoords.lat);
      setLng(clickedCoords.lng);
      setSector(detectSector(clickedCoords.lat, clickedCoords.lng));
    }
  }, [clickedCoords]);

  const handleIncidentChange = (e) => {
    const selectedTitle = e.target.value;
    setTitle(selectedTitle);
    const preset = INCIDENT_PRESETS.find((item) => item.label === selectedTitle);
    if (preset) {
      setSeverity(preset.defaultSeverity);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onCreateEmergency({
      title,
      sector,
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      severity: parseInt(severity, 10),
    });
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Emergency Intake & Priority Queue</h2>
        <span style={{ fontSize: '0.78rem', color: '#9ca3af' }}>Max-Heap Ordering</span>
      </div>

      <form onSubmit={handleSubmit} style={{ marginBottom: '14px' }}>
        <div className="form-grid">
          <select value={title} onChange={handleIncidentChange}>
            {INCIDENT_PRESETS.map((item) => (
              <option key={item.label} value={item.label}>
                {item.label}
              </option>
            ))}
          </select>

          <select value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="F-6">Sector F-6</option>
            <option value="F-7">Sector F-7</option>
            <option value="G-6">Sector G-6</option>
            <option value="G-7">Sector G-7</option>
          </select>

          <input
            type="number"
            step="any"
            placeholder="Latitude"
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            required
          />
          <input
            type="number"
            step="any"
            placeholder="Longitude"
            value={lng}
            onChange={(e) => setLng(e.target.value)}
            required
          />

          <select value={severity} onChange={(e) => setSeverity(e.target.value)} style={{ gridColumn: 'span 2' }}>
            <option value={4}>Severity 4 — Critical (Immediate Priority)</option>
            <option value={3}>Severity 3 — High</option>
            <option value={2}>Severity 2 — Medium</option>
            <option value={1}>Severity 1 — Low</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary">+ Log Emergency Request</button>
      </form>

      <div className="item-list">
        {emergencies.map((em, idx) => (
          <div key={em.id} className="list-card">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                {em.status === 'Pending' && <span className="heap-rank">Queue #{idx + 1}</span>}
                <strong style={{ fontSize: '0.92rem' }}>{em.title}</strong>
                <span className={`badge sev-${em.severity}`}>{SEVERITY_LABELS[em.severity]}</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
                Sector {em.sector} ({em.lat.toFixed(4)}, {em.lng.toFixed(4)}) •{' '}
                <strong style={{ color: em.status === 'Completed' ? '#34d399' : '#e5e7eb' }}>{em.status}</strong>
              </div>
            </div>

            {em.status === 'Dispatched' && (
              <button className="btn btn-small btn-complete" onClick={() => onCompleteEmergency(em.id)}>
                Complete
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}