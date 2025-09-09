import React, { useEffect, useState } from 'react';
import ActivityModal from '../ActivityModal';
import axios from 'axios';
import './RecentActivities.css';

const activityIcons = {
  Assigned: '🔁',
  Unassigned: '🔁',
  Added: '➕',
  Deleted: '🗑️',
  Repaired: '🔧',
};

const activityColors = {
  Assigned: 'green',
  Unassigned: 'orange',
  Added: 'blue',
  Deleted: 'red',
  Repaired: 'purple',
};

function formatDateTime(dateString) {
  const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
  return new Date(dateString).toLocaleDateString(undefined, options);
}

const RecentActivities = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedActivity, setSelectedActivity] = useState(null);


  const fetchActivities = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/activity-logs');
      setActivities(response.data);
      setLoading(false);
    } catch (err) {
      setError('Failed to load recent activities.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, []);



  if (loading) return <div className="recent-activities-card">Loading recent activities...</div>;
  if (error) return <div className="recent-activities-card error">{error}</div>;

  // No navigation, only modal view

  // Sort activities by timestamp descending to ensure latest first
  const sortedActivities = [...activities].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return (
    <div className="recent-activities-card">
      <h3>Recent Activity</h3>
      {sortedActivities.length === 0 ? (
        <p>No recent admin activity to show.</p>
      ) : (
        <ul className="activities-list">
          {sortedActivities.slice(0, 10).map((activity, index) => (
            <li key={activity._id || `activity-${index}`} className="activity-item" title={activity.remarks || ''}>
              <span
                className="activity-icon"
                style={{ color: activityColors[activity.activityType] || 'black' }}
                aria-label={activity.activityType}
              >
                {activityIcons[activity.activityType] || 'ℹ️'}
              </span>
              <div className="activity-details">
                <div className="activity-type">{activity.activityType}</div>
                <div className="activity-asset-row">
                  <span><strong>Type:</strong> {activity.assetType || '-'}</span>{' '}
                  <span><strong>Brand:</strong> {activity.brandName || '-'}</span>{' '}
                  <span><strong>Name/Model:</strong> {activity.assetName || '-'}</span>{' '}
                  {activity.employeeName && <span><strong>Employee:</strong> {activity.employeeName}</span>}
                  {activity.departmentName && <span><strong>Department:</strong> {activity.departmentName}</span>}
                </div>
                <div className="activity-timestamp">{formatDateTime(activity.timestamp)}</div>
              </div>
              <button className="view-all-button" style={{marginLeft:8,marginTop:0,padding:'4px 10px',fontSize:'0.85rem'}} onClick={() => setSelectedActivity(activity)}>
                View
              </button>
            </li>
          ))}
        </ul>
      )}
      {selectedActivity && (
        <ActivityModal activity={selectedActivity} onClose={() => setSelectedActivity(null)} />
      )}
    </div>
  );
};

export default RecentActivities;
