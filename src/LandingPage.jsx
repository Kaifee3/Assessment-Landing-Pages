import React, { useEffect, useState } from 'react';
import FeesModal from './FeesModal';
import jsPDF from 'jspdf';

function LandingPage({ uniId }) {
  const API = import.meta.env.VITE_API_BASE;
  const PIPEDREAM = import.meta.env.VITE_PIPEDREAM_URL;

  const [uni, setUni] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lead, setLead] = useState({
    fullName: '', email: '', phone: '', state: '', courseInterested: '', intakeYear: '', consent: false
  });
  const [message, setMessage] = useState(null);
  const [errors, setErrors] = useState({});

  const getInitials = (name) => {
    if (!name) return '';
    return name
      .split(' ')
      .map(w => w[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  useEffect(() => {
    fetch(`${API}/api/universities/${uniId}`)
      .then(r => r.json())
      .then(res => { 
        if (res.success) setUni(res.data); 
        setLoading(false); 
      })
      .catch(err => { 
        console.error(err); 
        setLoading(false); 
        setMessage({ type: 'error', text: 'Failed to load university data' });
      });
  }, [uniId, API]);

  const openFees = () => setShowModal(true);

  const generateAndDownloadBrochure = () => {
    if (!uni) return;

    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.width;
    const margin = 20;
    let yPosition = 30;

    pdf.setFontSize(24);
    pdf.setFont('helvetica', 'bold');
    pdf.text(uni.name, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 15;

    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'normal');
    pdf.text(uni.city, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 20;

    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('University Overview', margin, yPosition);
    yPosition += 10;

    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');
    const overviewLines = pdf.splitTextToSize(uni.overview, pageWidth - (margin * 2));
    pdf.text(overviewLines, margin, yPosition);
    yPosition += overviewLines.length * 7 + 15;

    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Available Courses', margin, yPosition);
    yPosition += 15;

    uni.courses.forEach((course, index) => {
      
      if (yPosition > 250) {
        pdf.addPage();
        yPosition = 30;
      }

      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`${index + 1}. ${course.name}`, margin, yPosition);
      yPosition += 8;

      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Duration: ${course.duration}`, margin + 10, yPosition);
      yPosition += 6;

      pdf.text(`Fee Range: ₹${course.feeRange.min.toLocaleString()} - ₹${course.feeRange.max.toLocaleString()}`, margin + 10, yPosition);
      yPosition += 12;
    });

    if (yPosition > 250) {
      pdf.addPage();
      yPosition = 30;
    } else {
      yPosition += 20;
    }

    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'italic');
    pdf.text('Generated on ' + new Date().toLocaleDateString(), margin, yPosition);
    pdf.text('For more information, contact the university directly.', margin, yPosition + 8);

    const fileName = `${uni.name.replace(/\s+/g, '_')}_Brochure.pdf`;
    pdf.save(fileName);
  };

  const handleChange = e => {
    const { name, value, type, checked } = e.target;
    setLead(l => ({ ...l, [name]: type === 'checkbox' ? checked : value }));
    
    if (errors[name]) {
      setErrors(e => ({ ...e, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    
    if (!lead.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    } else if (lead.fullName.trim().length < 2) {
      newErrors.fullName = 'Name must be at least 2 characters';
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!lead.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!emailRegex.test(lead.email)) {
      newErrors.email = 'Please enter a valid email';
    }
    
    if (!lead.phone.trim()) {
      newErrors.phone = 'Phone is required';
    } else if (!/^\d{10}$/.test(lead.phone.replace(/\D/g, ''))) {
      newErrors.phone = 'Phone must be 10 digits';
    }
    
    if (!lead.courseInterested) {
      newErrors.courseInterested = 'Please select a course';
    }
    
    if (!lead.consent) {
      newErrors.consent = 'You must agree to be contacted';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const submitLead = async (e) => {
    e.preventDefault();
    setMessage(null);
    
    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    try {
      await fetch(PIPEDREAM, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ...lead, 
          university: uni?.name || uniId, 
          submittedAt: new Date().toISOString() 
        })
      });
    } catch (err) {
      console.warn('Pipedream post failed:', err);
    }

    try {
      const backendRes = await fetch(`${API}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...lead, pipedreamUrl: PIPEDREAM })
      });
      const data = await backendRes.json();
      
      if (data.success) {
        setMessage({ type: 'success', text: '✓ Thank you! Your application has been submitted successfully. We will contact you soon.' });
        setLead({ fullName: '', email: '', phone: '', state: '', courseInterested: '', intakeYear: '', consent: false });
        
        setTimeout(() => {
          document.querySelector('.msg')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
        
        setTimeout(() => setMessage(null), 5000);
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to submit application. Please try again.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Server error. Please try again later.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Loading university information...</p>
      </div>
    );
  }
  
  if (!uni) {
    return (
      <div className="error-screen">
        <div className="error-icon">!</div>
        <h2>University not found</h2>
        <p>The requested university could not be found. Please check the URL and try again.</p>
      </div>
    );
  }

  return (
    <div className="landing-page">
      <header className="hero">
        <div className="hero-background"></div>
        <div className="hero-content">
          <div className="university-badge">{getInitials(uni.name)}</div>
          <h1 className="hero-title">{uni.name}</h1>
          <p className="hero-location">{uni.city}</p>
          <p className="hero-overview">{uni.overview}</p>
        </div>
      </header>

      <div className="main-content">
        <div className="cta-section">
          <button className="cta-button primary" onClick={openFees}>
            Check Course Fees
          </button>
          <button onClick={generateAndDownloadBrochure} className="cta-button secondary">
            Download Brochure
          </button>
          <a href="#apply" className="cta-button accent">
            Apply Now
          </a>
        </div>

        <section className="courses-section">
          <h2 className="section-title">Available Courses</h2>
          <div className="courses-grid">
            {uni.courses.map((course, index) => (
              <div key={index} className="course-card">
                <div className="course-header">
                  <h3 className="course-name">{course.name}</h3>
                  <span className="course-duration">{course.duration}</span>
                </div>
                <div className="course-fee">
                  <span className="fee-label">Fee Range:</span>
                  <span className="fee-amount">
                    ₹{course.feeRange.min.toLocaleString()} - ₹{course.feeRange.max.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="apply" className="apply-section">
          <h2 className="section-title">Apply or Request Information</h2>
          <p className="section-subtitle">Fill out the form below and we'll get back to you with more information</p>

          <form onSubmit={submitLead} className="application-form" noValidate>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="fullName">
                  Full Name <span className="required">*</span>
                </label>
                <input 
                  id="fullName"
                  name="fullName" 
                  value={lead.fullName} 
                  onChange={handleChange} 
                  placeholder="Enter your full name" 
                  className={errors.fullName ? 'error' : ''}
                />
                {errors.fullName && <span className="error-message">{errors.fullName}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="email">
                  Email Address <span className="required">*</span>
                </label>
                <input 
                  id="email"
                  name="email" 
                  value={lead.email} 
                  onChange={handleChange} 
                  placeholder="your.email@example.com" 
                  type="email"
                  className={errors.email ? 'error' : ''}
                />
                {errors.email && <span className="error-message">{errors.email}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="phone">
                  Phone Number <span className="required">*</span>
                </label>
                <input 
                  id="phone"
                  name="phone" 
                  value={lead.phone} 
                  onChange={handleChange} 
                  placeholder="10-digit phone number"
                  className={errors.phone ? 'error' : ''}
                />
                {errors.phone && <span className="error-message">{errors.phone}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="state">State</label>
                <input 
                  id="state"
                  name="state" 
                  value={lead.state} 
                  onChange={handleChange} 
                  placeholder="Your state" 
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="courseInterested">
                  Course Interested <span className="required">*</span>
                </label>
                <select 
                  id="courseInterested"
                  name="courseInterested" 
                  value={lead.courseInterested} 
                  onChange={handleChange}
                  className={errors.courseInterested ? 'error' : ''}
                >
                  <option value="">-- Select a course --</option>
                  {uni.courses.map((c, i) => (
                    <option key={i} value={c.name}>{c.name}</option>
                  ))}
                </select>
                {errors.courseInterested && <span className="error-message">{errors.courseInterested}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="intakeYear">Intake Year</label>
                <input 
                  id="intakeYear"
                  name="intakeYear" 
                  value={lead.intakeYear} 
                  onChange={handleChange} 
                  placeholder="e.g., 2025" 
                />
              </div>
            </div>

            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input 
                  type="checkbox" 
                  name="consent" 
                  checked={lead.consent} 
                  onChange={handleChange}
                />
                <span className={errors.consent ? 'error-text' : ''}>
                  I agree to be contacted by the university for admission-related information <span className="required">*</span>
                </span>
              </label>
              {errors.consent && <span className="error-message">{errors.consent}</span>}
            </div>

            <button type="submit" className="submit-button" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <span className="spinner"></span>
                  Submitting...
                </>
              ) : (
                <>
                  Submit Application
                  <span className="button-arrow">→</span>
                </>
              )}
            </button>
          </form>

          {message && (
            <div className={`msg ${message.type}`}>
              {message.text}
            </div>
          )}
        </section>
      </div>

      {showModal && <FeesModal uniId={uni._id} onClose={() => setShowModal(false)} apiBase={API} />}
    </div>
  );
}

export default LandingPage;
