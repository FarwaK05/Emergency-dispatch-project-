import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function AlgorithmAnalysis({ logs }) {
  const labels = logs.map((l) => `#${l.id} (${l.ambulance_callsign})`);

  const timeChartData = {
    labels,
    datasets: [
      {
        label: "Dijkstra's Algorithm (ms)",
        data: logs.map((l) => l.dijkstra_time_ms),
        backgroundColor: 'rgba(248, 113, 113, 0.85)',
        borderRadius: 5,
      },
      {
        label: 'A* Heuristic Search (ms)',
        data: logs.map((l) => l.astar_time_ms),
        backgroundColor: 'rgba(56, 189, 248, 0.9)',
        borderRadius: 5,
      },
    ],
  };

  const nodesChartData = {
    labels,
    datasets: [
      {
        label: 'Dijkstra Nodes Explored',
        data: logs.map((l) => l.dijkstra_nodes_visited),
        backgroundColor: 'rgba(251, 191, 36, 0.85)',
        borderRadius: 5,
      },
      {
        label: 'A* Nodes Explored',
        data: logs.map((l) => l.astar_nodes_visited),
        backgroundColor: 'rgba(52, 211, 153, 0.9)',
        borderRadius: 5,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#e5e7eb', font: { size: 12 } } },
    },
    scales: {
      x: { ticks: { color: '#9ca3af' }, grid: { color: '#1f2937' } },
      y: { ticks: { color: '#9ca3af' }, grid: { color: '#1f2937' } },
    },
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Route Optimization Telemetry — Dijkstra vs. A* Benchmark</h2>
        <span style={{ fontSize: '0.78rem', color: '#9ca3af' }}>Live Empirical Performance</span>
      </div>

      {logs.length === 0 ? (
        <p style={{ color: '#9ca3af', fontSize: '0.9rem', padding: '12px 0' }}>
          Trigger <strong>"Auto-Dispatch Highest Priority"</strong> to capture live route calculation benchmarks and node-exploration metrics.
        </p>
      ) : (
        <>
          <div className="charts-grid">
            <div className="chart-box">
              <h3>Execution Latency (Milliseconds)</h3>
              <Bar data={timeChartData} options={chartOptions} />
            </div>

            <div className="chart-box">
              <h3>Search Space Efficiency (Intersections Visited)</h3>
              <Bar data={nodesChartData} options={chartOptions} />
            </div>
          </div>

          <table className="audit-table">
            <thead>
              <tr>
                <th>Dispatch ID</th>
                <th>Assigned Unit</th>
                <th>Route Distance</th>
                <th>A* Latency</th>
                <th>Dijkstra Latency</th>
                <th>Node Reduction (A* vs Dijkstra)</th>
              </tr>
            </thead>
            <tbody>
              {[...logs].reverse().map((log) => {
                const reduction =
                  log.dijkstra_nodes_visited > 0
                    ? Math.round(
                        ((log.dijkstra_nodes_visited - log.astar_nodes_visited) /
                          log.dijkstra_nodes_visited) *
                          100
                      )
                    : 0;
                return (
                  <tr key={log.id}>
                    <td><strong>#{log.id}</strong></td>
                    <td>{log.ambulance_callsign}</td>
                    <td>{(log.distance_meters / 1000).toFixed(2)} km</td>
                    <td style={{ color: '#38bdf8' }}>{log.astar_time_ms} ms</td>
                    <td style={{ color: '#f87171' }}>{log.dijkstra_time_ms} ms</td>
                    <td style={{ color: '#34d399', fontWeight: '600' }}>
                      {log.astar_nodes_visited} vs {log.dijkstra_nodes_visited} ({reduction}% fewer nodes)
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}