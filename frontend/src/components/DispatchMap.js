import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

const createMarkerIcon = (color, label, pulse = false) =>
  L.divIcon({
    className: 'custom-pin',
    html: `<div style="
      background:${color};
      color:white;
      border:2px solid #ffffff;
      border-radius:50%;
      width:30px;
      height:30px;
      display:flex;
      align-items:center;
      justify-content:center;
      font-weight:800;
      font-size:10px;
      box-shadow:0 0 ${pulse ? '14px' : '6px'} ${pulse ? color : 'rgba(0,0,0,0.65)'};
    ">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      if (onMapClick) {
        onMapClick(e.latlng.lat.toFixed(5), e.latlng.lng.toFixed(5));
      }
    },
  });
  return null;
}

const ROUTE_COLORS = ['#38bdf8', '#a855f7', '#f43f5e', '#10b981'];

export default function DispatchMap({
  ambulances,
  emergencies,
  activeRoutes = [],
  latestDispatch,
  clickedCoords,
  onMapClick,
}) {
  const islamabadCenter = [33.7180, 73.0720];
  const [animProgress, setAnimProgress] = useState(0);

  // Smoothly animate busy ambulances along their active route
  useEffect(() => {
    if (activeRoutes.length === 0) {
      setAnimProgress(0);
      return;
    }
    const interval = setInterval(() => {
      setAnimProgress((prev) => (prev >= 1 ? 0.15 : +(prev + 0.04).toFixed(2)));
    }, 450);
    return () => clearInterval(interval);
  }, [activeRoutes.length]);

  // Compute interpolated position along a polyline for an en-route ambulance
  const getAnimatedPosition = (amb) => {
    const route = activeRoutes.find((r) => r.ambulance_id === amb.id);
    if (!route || !route.coordinates || route.coordinates.length < 2) {
      return [amb.lat, amb.lng];
    }
    const idx = Math.min(
      Math.floor(animProgress * (route.coordinates.length - 1)),
      route.coordinates.length - 1
    );
    return route.coordinates[idx];
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Live Tactical Map — Islamabad Sectors (F-6, F-7, G-6, G-7)</h2>
        <span style={{ fontSize: '0.78rem', color: '#38bdf8' }}>Click map to pin incident</span>
      </div>

      <div className="map-legend">
        <div className="legend-item"><span className="legend-dot" style={{ background: '#10b981' }} /> Available Unit</div>
        <div className="legend-item"><span className="legend-dot" style={{ background: '#f59e0b' }} /> En-Route Unit (Animated)</div>
        <div className="legend-item"><span className="legend-dot" style={{ background: '#64748b' }} /> Off-Duty</div>
        <div className="legend-item"><span className="legend-dot" style={{ background: '#ef4444' }} /> Active Emergency</div>
        <div className="legend-item"><span className="legend-dot" style={{ background: '#38bdf8' }} /> Shortest Path</div>
      </div>

      <div className="map-wrapper">
        <MapContainer center={islamabadCenter} zoom={14} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onMapClick={onMapClick} />

          {/* Preview Pin where admin clicked on map */}
          {clickedCoords && (
            <Marker
              position={[parseFloat(clickedCoords.lat), parseFloat(clickedCoords.lng)]}
              icon={createMarkerIcon('#0284c7', 'NEW', true)}
            >
              <Popup>
                <strong>Selected Incident Location</strong><br />
                {clickedCoords.lat}, {clickedCoords.lng}
              </Popup>
            </Marker>
          )}

          {/* Ambulance Fleet Markers */}
          {ambulances.map((amb) => {
            const color =
              amb.status === 'Available' ? '#10b981' : amb.status === 'Busy' ? '#f59e0b' : '#64748b';
            const pos = amb.status === 'Busy' ? getAnimatedPosition(amb) : [amb.lat, amb.lng];

            return (
              <Marker
                key={`amb-${amb.id}`}
                position={pos}
                icon={createMarkerIcon(color, amb.callsign.replace('AMB-', ''), amb.status === 'Busy')}
              >
                <Popup>
                  <strong>{amb.callsign}</strong> ({amb.status})<br />
                  Driver: {amb.driver_name}<br />
                  Station: Sector {amb.sector}
                </Popup>
              </Marker>
            );
          })}

          {/* Active & Pending Emergencies */}
          {emergencies
            .filter((e) => e.status !== 'Completed')
            .map((em) => (
              <Marker
                key={`em-${em.id}`}
                position={[em.lat, em.lng]}
                icon={createMarkerIcon('#ef4444', `S${em.severity}`, true)}
              >
                <Popup>
                  <strong>{em.title}</strong><br />
                  Severity: {em.severity} / 4 • Sector {em.sector}<br />
                  Status: {em.status}
                </Popup>
              </Marker>
            ))}

          {/* All Active Dispatch Shortest Routes */}
          {activeRoutes.map((route, idx) => (
            <Polyline
              key={`route-${route.emergency_id}`}
              positions={route.coordinates}
              pathOptions={{
                color: ROUTE_COLORS[idx % ROUTE_COLORS.length],
                weight: 5,
                opacity: 0.9,
              }}
            />
          ))}
        </MapContainer>
      </div>

      {latestDispatch && (
        <div className="route-summary">
          <div className="route-metric">
            <span>Latest Dispatch</span>
            <strong>{latestDispatch.ambulance.callsign} &rarr; {latestDispatch.emergency.title}</strong>
          </div>
          <div className="route-metric">
            <span>Optimal Road Distance</span>
            <strong>{(latestDispatch.route.distance_meters / 1000).toFixed(2)} km ({latestDispatch.route.distance_meters} m)</strong>
          </div>
          <div className="route-metric">
            <span>Nodes Explored (A* vs Dijkstra)</span>
            <strong>{latestDispatch.benchmark.astar_nodes_visited} vs {latestDispatch.benchmark.dijkstra_nodes_visited}</strong>
          </div>
        </div>
      )}
    </div>
  );
}