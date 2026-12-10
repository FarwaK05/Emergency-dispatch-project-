import React from 'react';

export default function DashboardCards({ stats }) {
  if (!stats) return null;

  return (
    <div className="stats-grid">
      <div className="stat-card">
        <div className="label">Total Incidents</div>
        <div className="value" style={{ color: '#38bdf8' }}>{stats.emergencies.total}</div>
        <div className="sub">Logged in system</div>
      </div>
      <div className="stat-card">
        <div className="label">Priority Queue</div>
        <div className="value" style={{ color: '#fbbf24' }}>{stats.emergencies.pending}</div>
        <div className="sub">Awaiting dispatch</div>
      </div>
      <div className="stat-card">
        <div className="label">Active Dispatches</div>
        <div className="value" style={{ color: '#f87171' }}>{stats.emergencies.dispatched}</div>
        <div className="sub">Units en route</div>
      </div>
      <div className="stat-card">
        <div className="label">Resolved</div>
        <div className="value" style={{ color: '#34d399' }}>{stats.emergencies.completed}</div>
        <div className="sub">Completed calls</div>
      </div>
      <div className="stat-card">
        <div className="label">Available Fleet</div>
        <div className="value" style={{ color: '#34d399' }}>
          {stats.ambulances.available} <span style={{ fontSize: '1rem', color: '#6b7280' }}>/ {stats.ambulances.total}</span>
        </div>
        <div className="sub">Ready for assignment</div>
      </div>
      <div className="stat-card">
        <div className="label">Busy / Off-Duty</div>
        <div className="value" style={{ color: '#fbbf24' }}>
          {stats.ambulances.busy} <span style={{ fontSize: '1rem', color: '#6b7280' }}>/ {stats.ambulances.unavailable}</span>
        </div>
        <div className="sub">On call / unavailable</div>
      </div>
    </div>
  );
}