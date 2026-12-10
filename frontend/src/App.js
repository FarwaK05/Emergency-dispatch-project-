import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import DashboardCards from './components/DashboardCards';
import DispatchMap from './components/DispatchMap';
import EmergencyPanel from './components/EmergencyPanel';
import AmbulancePanel from './components/AmbulancePanel';
import AlgorithmAnalysis from './components/AlgorithmAnalysis';

const API_BASE = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

export default function App() {
  const [stats, setStats] = useState(null);
  const [emergencies, setEmergencies] = useState([]);
  const [ambulances, setAmbulances] = useState([]);
  const [latestDispatch, setLatestDispatch] = useState(null);
  const [clickedCoords, setClickedCoords] = useState(null);
  const [banner, setBanner] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchAllData = useCallback(async () => {
    try {
      const [dashRes, emRes, ambRes] = await Promise.all([
        axios.get(`${API_BASE}/dashboard`),
        axios.get(`${API_BASE}/emergencies`),
        axios.get(`${API_BASE}/ambulances`),
      ]);
      setStats(dashRes.data);
      setEmergencies(emRes.data);
      setAmbulances(ambRes.data);
    } catch (err) {
      setBanner({ type: 'error', text: 'Cannot connect to FastAPI backend on port 8000.' });
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleDispatchNext = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/dispatch/next`);
      setLatestDispatch(res.data);
      setBanner({ type: 'info', text: res.data.message });
      await fetchAllData();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.detail || 'Dispatch failed.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEmergency = async (payload) => {
    try {
      await axios.post(`${API_BASE}/emergencies`, payload);
      setClickedCoords(null);
      setBanner({ type: 'info', text: `Logged "${payload.title}" into Priority Queue.` });
      await fetchAllData();
    } catch (err) {
      setBanner({ type: 'error', text: 'Failed to create emergency.' });
    }
  };

  const handleCompleteEmergency = async (emergencyId) => {
    try {
      const res = await axios.post(`${API_BASE}/emergencies/${emergencyId}/complete`);
      setLatestDispatch(null);
      setBanner({ type: 'info', text: res.data.message });
      await fetchAllData();
    } catch (err) {
      setBanner({ type: 'error', text: 'Failed to complete emergency.' });
    }
  };

  const handleCreateAmbulance = async (payload) => {
    try {
      await axios.post(`${API_BASE}/ambulances`, payload);
      setBanner({ type: 'info', text: `Unit ${payload.callsign} added to Sector ${payload.sector}.` });
      await fetchAllData();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to add ambulance unit.',
      });
    }
  };

  const handleUpdateAmbulanceStatus = async (ambulanceId, status) => {
    try {
      await axios.patch(`${API_BASE}/ambulances/${ambulanceId}/status`, { status });
      await fetchAllData();
    } catch (err) {
      setBanner({ type: 'error', text: 'Failed to update ambulance status.' });
    }
  };

  const handleReset = async () => {
    try {
      await axios.post(`${API_BASE}/reset`);
      setLatestDispatch(null);
      setClickedCoords(null);
      setBanner({ type: 'info', text: 'Simulation reset to initial Islamabad baseline.' });
      await fetchAllData();
    } catch (err) {
      setBanner({ type: 'error', text: 'Reset failed.' });
    }
  };

  return (
    <div className="app-container">
      <header className="top-bar">
        <div>
          <div className="brand-title">
            <span className="live-dot" />
            <h1>Islamabad Emergency Dispatch & Route Control</h1>
          </div>
          <p>Automated Priority Queue Dispatch • Greedy Fleet Assignment • A* & Dijkstra Pathfinding</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-dispatch" onClick={handleDispatchNext} disabled={loading}>
            {loading ? 'Optimizing Route...' : 'Auto-Dispatch Highest Priority'}
          </button>
          <button className="btn btn-reset" onClick={handleReset}>
            Reset Simulation
          </button>
        </div>
      </header>

      {banner && (
        <div className={`banner ${banner.type === 'error' ? 'error' : ''}`}>
          <span>{banner.text}</span>
          <button
            onClick={() => setBanner(null)}
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontWeight: 'bold' }}
          >
            ✕
          </button>
        </div>
      )}

      <DashboardCards stats={stats} />

      <div className="main-grid">
        <DispatchMap
          ambulances={ambulances}
          emergencies={emergencies}
          activeRoutes={stats?.active_routes || []}
          latestDispatch={latestDispatch}
          clickedCoords={clickedCoords}
          onMapClick={(lat, lng) => setClickedCoords({ lat, lng })}
        />

        <div className="right-stack">
          <EmergencyPanel
            emergencies={emergencies}
            clickedCoords={clickedCoords}
            onCreateEmergency={handleCreateEmergency}
            onCompleteEmergency={handleCompleteEmergency}
          />
          <AmbulancePanel
            ambulances={ambulances}
            onUpdateStatus={handleUpdateAmbulanceStatus}
            onCreateAmbulance={handleCreateAmbulance}
          />
        </div>
      </div>

      <AlgorithmAnalysis logs={stats?.recent_logs || []} />
    </div>
  );
}