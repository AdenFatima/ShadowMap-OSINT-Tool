'use client';

import React, { useState } from 'react';
import PublicNav from '../components/layout/PublicNav';
import Footer from '../components/layout/Footer';
import { API_BASE_URL } from '../lib/api';

export default function Contact({ authenticated }) {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [statusMessage, setStatusMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSendMessage = async () => {
    if (!formData.name || !formData.email || !formData.message) {
      setIsError(true);
      setStatusMessage("Please fill out all fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Sends the JWT cookie so the backend can grab the userId
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setIsError(false);
        setStatusMessage("Message sent successfully! We will get back to you soon.");
        setFormData({ name: '', email: '', message: '' }); // Clear the form
      } else {
        setIsError(true);
        setStatusMessage("Failed to send message. Please try again.");
      }
    } catch (error) {
      console.error("Contact error:", error);
      setIsError(true);
      setStatusMessage("Network error. Is the server running?");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <PublicNav authenticated={authenticated} />
      <div className="contact-page-wrapper">
        <div className="contact-background" />
        <div className="contact-glow" />
        <div className="contact-content-container">
          <h1 className="contact-main-title">Contact Us</h1>
          <p className="contact-description">
            Reach out to the ShadowMap team for support, feature requests, or business inquiries.
            Our team is available 24/7 to assist with your OSINT needs.
          </p>

          <div className="contact-grid">
            <div className="contact-info-card">
              <h3>Get in Touch</h3>
              <p className="info-subtitle">We'd love to hear from you. Our friendly team is always here to chat.</p>
              
              <div className="info-item">
                <i className="fa-solid fa-envelope"></i>
                <div className="info-text">
                  <span>Email</span>
                  <a href="mailto:support@shadowmap.com">support@shadowmap.com</a>
                </div>
              </div>

              <div className="info-item">
                <i className="fa-solid fa-phone"></i>
                <div className="info-text">
                  <span>Phone</span>
                  <a href="tel:+15551234567">+1 (555) 123-4567</a>
                </div>
              </div>

              <div className="info-item">
                <i className="fa-solid fa-location-dot"></i>
                <div className="info-text">
                  <span>Location</span>
                  <a href="#">123 Cyber Street, Tech District</a>
                </div>
              </div>
            </div>

            <div className="contact-form-card">
              <form className="contact-form">
                {statusMessage && (
                  <div style={{ padding: '10px', marginBottom: '15px', borderRadius: '4px', backgroundColor: isError ? '#f8d7da' : '#d4edda', color: isError ? '#721c24' : '#155724' }}>
                    {statusMessage}
                  </div>
                )}

                <div className="input-with-icon">
                  <i className="fa-solid fa-user"></i>
                  <input type="text" name="name" value={formData.name} onChange={handleInputChange} placeholder="Your Name" required />
                </div>
                <div className="input-with-icon">
                  <i className="fa-solid fa-at"></i>
                  <input type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="Your Email" required />
                </div>
                <div className="textarea-with-icon">
                  <i className="fa-solid fa-comment-dots"></i>
                  <textarea name="message" value={formData.message} onChange={handleInputChange} placeholder="How can we help you?" required></textarea>
                </div>
                
                <button type="button" className="btn-submit-contact" onClick={handleSendMessage} disabled={isSubmitting}>
                  <i className="fa-solid fa-paper-plane"></i> {isSubmitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    </>
  );
}
