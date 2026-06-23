'use client';

import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import SocialGraph from '../components/visuals/SocialGraph';
import { API_BASE_URL } from '../lib/api';

export default function Dashboard(props) {
  const [historyData, setHistoryData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const visitorCanvasRef = useRef(null);

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = ['12am', '2am', '4am', '6am', '8am', '10am', '12pm', '2pm', '4pm', '6pm', '8pm', '10pm'];

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/history`, {
          method: 'GET',
          credentials: 'include' 
        });

        if (response.ok) {
          const data = await response.json();
          setHistoryData(data);
        }
      } catch (error) {
        console.error("Failed to fetch history:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const handleClearAll = async () => {
    if (!window.confirm("Are you sure you want to clear your entire investigation history?")) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/history`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        setHistoryData([]); 
      } else {
        alert("Failed to clear history on the server.");
      }
    } catch (error) {
      console.error("Failed to clear history:", error);
    }
  };

  // --- DYNAMIC CALCULATIONS ---
  // 1. Chart Activity Per Day
  const chartData = [0, 0, 0, 0, 0, 0, 0];
  // 2. Calendar Activity Per 2-Hour Block
  const calendarData = Array(12).fill(null).map(() => Array(7).fill(0));

  historyData.forEach(item => {
    if (item.timestamp) {
      const d = new Date(item.timestamp);
      // getDay() gives 0 for Sun, 1 for Mon. Re-index to make Mon=0, Sun=6
      const dayIndex = (d.getDay() + 6) % 7; 
      // 24 hours divided into 12 blocks
      const hourIndex = Math.floor(d.getHours() / 2); 
      
      chartData[dayIndex] += 1;
      calendarData[hourIndex][dayIndex] += 1;
    }
  });

  const maxCalendarValue = Math.max(1, ...calendarData.flat()); 

  // --- CANVAS RENDERING ---
  useEffect(() => {
    const canvas = visitorCanvasRef.current;
    if (!canvas) return;
    const wrap = canvas.parentElement;
    canvas.width = wrap.clientWidth - 20;
    canvas.height = wrap.clientHeight - 20;

    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const padL = 40, padR = 20, padT = 20, padB = 36;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;
    
    ctx.clearRect(0, 0, W, H);

    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const data = chartData; 
    const maxVal = Math.max(10, Math.max(...data) * 1.2); 

    for (let i = 0; i <= 5; i++) {
      const y = padT + chartH - (i / 5) * chartH;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + chartW, y);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.stroke();
    }

    const pts = data.map((v, i) => ({
      x: padL + (i / (data.length - 1)) * chartW,
      y: padT + chartH - (v / maxVal) * chartH,
    }));

    ctx.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = '#722F37';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    pts.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.strokeStyle = '#722F37'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ccc'; ctx.font = '11px Inter'; ctx.fillText(labels[i], p.x - 10, padT + chartH + 20);
    });
  }, [historyData]); 

  const safeSearchTerm = (searchTerm || '').toLowerCase();

  const filteredHistory = historyData.filter(r => {
    const safeQuery = r?.targetQuery ? String(r.targetQuery).toLowerCase() : '';
    const safeType = r?.reconType ? String(r.reconType).toLowerCase() : '';
    return safeQuery.includes(safeSearchTerm) || safeType.includes(safeSearchTerm);
  });

  return (
    <DashboardLayout title="Intelligence Dashboard" {...props}>
      <div className="sections-row">
        <section className="dashboard-section row1-calendar">
          <div className="section-header">
            <h2 className="section-title"><i className="fa-solid fa-calendar-week"></i> Weekly Activity Map</h2>
          </div>
          <div className="calendar-container">
            <div className="cal-grid-wrap">
              <div className="cal-x-axis">
                {days.map(d => <span key={d}>{d}</span>)}
              </div>
              <div className="cal-grid">
                {hours.map((h, hi) => (
                  <div className="cal-body-row" key={h}>
                    <div className="cal-time-label">{h}</div>
                    <div className="cal-row" style={{ flex: 1 }}>
                      {days.map((_, di) => {
                        // Dynamic heatmap scale based on actual history usage
                        const count = calendarData[hi][di];
                        const lvl = count === 0 ? 0 : Math.ceil((count / maxCalendarValue) * 4);
                        return <div key={di} className={`cal-cell l${lvl}`} title={`${count} investigations`} />
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="dashboard-section row1-network">
          <div className="section-header">
            <h2 className="section-title"><i className="fa-solid fa-diagram-project"></i> Platform Network Map</h2>
          </div>
          <div className="network-canvas-wrap" style={{ height: '300px', position: 'relative' }}>
            <SocialGraph />
          </div>
        </section>
      </div>

      <div className="sections-row landscape-row">
        <section className="dashboard-section row-landscape">
          <div className="section-header">
            <h2 className="section-title"><i className="fa-solid fa-chart-area"></i> Dashboard Visitors</h2>
          </div>
          <div className="chart-wrap" style={{ height: '300px' }}>
            <canvas ref={visitorCanvasRef}></canvas>
          </div>
        </section>
      </div>

      <div className="sections-row landscape-row">
        <section id="view-activity" className="dashboard-section row-landscape">
          <div className="section-header">
            <h2 className="section-title"><i className="fa-solid fa-clock-rotate-left"></i> View Activity</h2>
          </div>
          <div className="history-toolbar">
            <div className="history-search-wrap">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input type="text" placeholder="Filter history..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <button className="clear-btn" onClick={handleClearAll}><i className="fa-solid fa-trash"></i> Clear All</button>
          </div>
          <div className="history-table-wrap">
            <table className="history-table">
              <thead>
                <tr><th>Query</th><th>Type</th><th>Platform</th><th>Status</th><th>Time</th></tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>Loading investigations...</td></tr>
                ) : filteredHistory.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>No investigations found.</td></tr>
                ) : (
                  filteredHistory.map((item) => (
                    <tr key={item._id}>
                      <td style={{ fontWeight: 'bold', color: '#fff' }}>{item.targetQuery}</td>
                      <td>
                        <span className={`badge badge-${item.reconType ? item.reconType.split(' ')[0].toLowerCase() : 'default'}`}>
                          {item.reconType}
                        </span>
                      </td>
                      <td>Aggregated Engines</td>
                      <td>
                        <span className={`badge badge-${item.status ? item.status.toLowerCase() : 'default'}`}>
                          {item.status}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#888' }}>
                        {new Date(item.timestamp).toLocaleString(undefined, { 
                          year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
