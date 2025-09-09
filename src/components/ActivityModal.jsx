import React from 'react';
import './ActivityModal.css';

const ActivityModal = ({ activity, onClose }) => {
  if (!activity) return null;
  return (
    <div className="activity-modal-backdrop" onClick={onClose}>
      <div className="activity-modal-content" onClick={e => e.stopPropagation()}>
        <button className="activity-modal-close" onClick={onClose}>×</button>
        <h3>Activity Details</h3>
        <div className="activity-modal-row">
          <div><strong>Asset Type:</strong> {activity.assetType || '-'}</div>
          <div><strong>Brand Name:</strong> {activity.brandName || '-'}</div>
        </div>
        <div className="activity-modal-row">
          <div><strong>Type/Model:</strong> {activity.assetName || '-'}</div>
          <div><strong>Employee Name:</strong> {activity.employeeName || '-'}</div>
        </div>
        <div className="activity-modal-row">
          <div><strong>Department:</strong> {activity.departmentName || '-'}</div>
        </div>
        <div className="activity-modal-row">
          <div><strong>Activity Type:</strong> {activity.activityType || '-'}</div>
          <div><strong>Date/Time:</strong> {activity.timestamp ? new Date(activity.timestamp).toLocaleString() : '-'}</div>
        </div>
        {activity.remarks && (
          <div className="activity-modal-row">
            <div><strong>Remarks:</strong> {activity.remarks}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityModal;
