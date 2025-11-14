import React, { useEffect, useState } from 'react';

export default function FeesModal({ uniId, onClose, apiBase }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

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
    fetch(`${apiBase}/api/universities/${uniId}`)
      .then(r => r.json())
      .then(res => { 
        if (res.success) setData(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [uniId, apiBase]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          Close
        </button>

        {loading ? (
          <div className="modal-loading">
            <div className="loader"></div>
            <p>Loading fee details...</p>
          </div>
        ) : data ? (
          <>
            <div className="modal-header">
              <div className="modal-icon">{getInitials(data.name)}</div>
              <h2 className="modal-title">{data.name}</h2>
              <p className="modal-subtitle">Course-wise Fee Structure</p>
            </div>

            <div className="modal-body">
              <div className="fees-list">
                {data.courses.map((course, index) => (
                  <div key={index} className="fee-card">
                    <div className="fee-card-header">
                      <h3 className="course-title">{course.name}</h3>
                      <span className="course-duration-badge">{course.duration}</span>
                    </div>
                    
                    <div className="fee-details">
                      <div className="fee-range">
                        <div className="fee-item">
                          <span className="fee-label">Minimum Fee</span>
                          <span className="fee-value min">
                            ₹{course.feeRange.min.toLocaleString('en-IN')}
                          </span>
                        </div>
                        
                        <div className="fee-separator">-</div>
                        
                        <div className="fee-item">
                          <span className="fee-label">Maximum Fee</span>
                          <span className="fee-value max">
                            ₹{course.feeRange.max.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      <div className="fee-note">
                        <span>Actual fees may vary based on category and additional charges</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="modal-info">
                <div className="info-box">
                  <p>
                    The fee range shown includes tuition and standard charges. 
                    Additional costs for hostel, transport, and other facilities may apply. 
                    Contact the university for detailed fee breakdown and scholarship opportunities.
                  </p>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="action-button secondary" onClick={onClose}>
                Close
              </button>
              <a href="#apply" className="action-button primary" onClick={onClose}>
                Apply Now
                <span className="button-arrow">→</span>
              </a>
            </div>
          </>
        ) : (
          <div className="modal-error">
            <div className="error-icon">!</div>
            <p>Failed to load fee details. Please try again.</p>
            <button className="action-button secondary" onClick={onClose}>
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
