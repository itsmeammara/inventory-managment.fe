import React, { useState, useEffect } from 'react';
import './VoucherPreviewModal.css';

const VoucherPreviewModal = ({ voucherPath, voucherFilename, onClose }) => {
  const [fileType, setFileType] = useState('');
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (voucherFilename) {
      const extension = voucherFilename.split('.').pop().toLowerCase();
      if (['pdf'].includes(extension)) {
        setFileType('pdf');
      } else if (['jpg', 'jpeg', 'png'].includes(extension)) {
        setFileType('image');
      } else if (['txt'].includes(extension)) {
        setFileType('text');
      } else {
        setFileType('unsupported');
      }
    }
    setLoading(false);
  }, [voucherFilename]);

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.25, 3));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.25, 0.25));
  };

  const handleZoomReset = () => {
    setZoom(1);
  };

  if (!voucherFilename) {
    return (
      <div className="voucher-preview-modal-overlay" onClick={onClose}>
        <div className="voucher-preview-modal-content" onClick={e => e.stopPropagation()}>
          <button className="voucher-preview-modal-close" onClick={onClose}>×</button>
          <h3>Voucher Preview</h3>
          <div className="no-voucher-message">
            No Voucher Available
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="voucher-preview-modal-overlay" onClick={onClose}>
      <div className="voucher-preview-modal-content" onClick={e => e.stopPropagation()}>
        <button className="voucher-preview-modal-close" onClick={onClose}>×</button>
        <h3>Voucher Preview</h3>

        <div className="voucher-preview-controls">
          <button onClick={handleZoomOut} disabled={zoom <= 0.25}>-</button>
          <span>{Math.round(zoom * 100)}%</span>
          <button onClick={handleZoomIn} disabled={zoom >= 3}>+</button>
          <button onClick={handleZoomReset}>Reset</button>
        </div>

        <div className="voucher-preview-container">
          {loading && <div className="loading">Loading...</div>}
          {error && <div className="error">{error}</div>}

          {!loading && !error && (
            <>
              {fileType === 'pdf' && (
                <iframe
                  src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/vouchers/${voucherPath}`}
                  className="voucher-iframe"
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
                  title="Voucher Preview"
                />
              )}

              {fileType === 'image' && (
                <img
                  src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/vouchers/${voucherPath}`}
                  alt="Voucher Preview"
                  className="voucher-image"
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
                  onError={() => setError('Failed to load image')}
                />
              )}

              {fileType === 'text' && (
                <pre
                  className="voucher-text"
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
                >
                  {/* For text files, we would need to fetch the content */}
                  Text file preview not implemented yet
                </pre>
              )}

              {fileType === 'unsupported' && (
                <div className="unsupported-file">
                  Unsupported file type. Only PDF, JPG, PNG, and TXT files are supported.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default VoucherPreviewModal;
