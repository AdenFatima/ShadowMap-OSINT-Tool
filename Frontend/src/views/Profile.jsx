'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { API_BASE_URL } from '../lib/api';

const avatarUrl = '/images/default-picture.png';

export default function Profile(props) {
  const [userData, setUserData] = useState({
    name: 'Loading...',
    email: 'Loading...'
  });

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
          method: 'GET',
          credentials: 'include' 
        });

        if (response.ok) {
          const data = await response.json();
          setUserData({
            name: data.name,
            email: data.email
          });
        } else {
          console.error("Failed to fetch profile data.");
        }
      } catch (error) {
        console.error("Error connecting to the backend:", error);
      }
    };

    fetchProfileData();
  }, []);

  return (
    <DashboardLayout title="Analyst Profile" {...props}>
      <div className="profile-dashboard-layout">
        <div className="profile-sidebar-card">
          <div className="profile-card-header">
            <div className="avatar-wrapper-large">
              {/* NOW IT USES DB PICTURE OR FALLS BACK TO YOUR DEFAULT */}
              <img src={userData.profilePic || avatarUrl} alt="Profile" className="profile-avatar-large" />
              <div className="status-indicator online"></div>
            </div>
            <h2 className="profile-username">{userData.name}</h2>
            <p className="profile-role">{userData.role || 'Senior OSINT Analyst'}</p>
          </div>
          <div className="profile-stats-divider"></div>
          <div className="profile-info-grid">
            <div className="info-item">
              <i className="fa-solid fa-envelope"></i>
              <div>
                <span className="info-label">Email</span>
                <span className="info-value">{userData.email}</span>
              </div>
            </div>
            <div className="info-item">
              <i className="fa-solid fa-briefcase"></i>
              <div>
                <span className="info-label">Department</span>
                <span className="info-value">Threat Intelligence</span>
              </div>
            </div>
            <div className="info-item">
              <i className="fa-solid fa-shield-halved"></i>
              <div>
                <span className="info-label">Clearance</span>
                <span className="info-value">Level 4 (Admin)</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="profile-map-card">
          <div className="map-header">
            <h3><i className="fa-solid fa-earth-americas"></i> Active Region</h3>
            <span className="live-badge">LIVE TRACKING</span>
          </div>
          <div className="map-container">
            <img src="https://upload.wikimedia.org/wikipedia/commons/8/80/World_map_-_low_resolution.svg" alt="World Map" className="world-map-image" style={{ filter: 'invert(1) hue-rotate(180deg) opacity(0.3)' }} />
            <div className="map-overlay">
              <i className="fa-solid fa-location-crosshairs"></i> Current Node: US-East-1
            </div>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
}
