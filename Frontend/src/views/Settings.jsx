'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { API_BASE_URL } from '../lib/api';

const avatarUrl = '/images/default-picture.png';

export default function Settings(props) {
  const [userData, setUserData] = useState({ name: '', email: '' });
  
  // State for the update form
  const [updateForm, setUpdateForm] = useState({ name: '', email: '', password: '' });
  const [updateMessage, setUpdateMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
          const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
          method: 'GET',
          credentials: 'include' 
        });

        if (response.ok) {
          const data = await response.json();
          setUserData(data);
          // Initialize form with current data
          setUpdateForm({ name: data.name, email: data.email, password: '' });
        }
      } catch (error) {
        console.error("Error fetching settings data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfileData();
  }, []);

  const handleInputChange = (e) => {
    setUpdateForm({ ...updateForm, [e.target.name]: e.target.value });
  };

  const handleUpdateProfile = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(updateForm)
      });

      if (response.ok) {
        setUpdateMessage("Profile updated successfully! Please logout to implement the changes.");
        setUpdateForm({ ...updateForm, password: '' }); // Clear password field
      } else {
        const errorData = await response.json();
        alert(`Error: ${errorData.message || 'Failed to update profile'}`);
      }
    } catch (error) {
      console.error("Failed to update profile:", error);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout title="System Settings" {...props}>
        <div className="settings-grid">
          <p style={{ color: 'var(--text-secondary)' }}>Loading settings...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="System Settings" {...props}>
      <div className="settings-grid">
        
        <div className="settings-card">
          <h3>General Info</h3>
          
          <div className="profile-upload">
            <div className="avatar-preview">
              <img src={userData.profilePic || avatarUrl} alt="Profile" />
            </div>
            <button className="btn-upload">Change Photo</button>
          </div>
          
          <div className="form-group">
            <label>Display Name</label>
            <input type="text" value={userData.name} readOnly />
          </div>
          
          <div className="form-group">
            <label>Email Address</label>
            <input type="email" value={userData.email} readOnly />
          </div>
        </div>

        <div className="settings-card">
          <h3>Update Profile Detail</h3>
          
          {updateMessage && (
            <div style={{ padding: '10px', marginBottom: '15px', backgroundColor: '#d4edda', color: '#155724', borderRadius: '4px' }}>
              {updateMessage}
            </div>
          )}

          <div className="form-group">
            <label>Username</label>
            <input type="text" name="name" value={updateForm.name} onChange={handleInputChange} />
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <input type="email" name="email" value={updateForm.email} onChange={handleInputChange} />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input type="password" name="password" value={updateForm.password} onChange={handleInputChange} placeholder="Enter new password to change" />
          </div>

          <button className="btn-save" onClick={handleUpdateProfile}>Save Profile Changes</button>
        </div>

      </div>
    </DashboardLayout>
  );
}
