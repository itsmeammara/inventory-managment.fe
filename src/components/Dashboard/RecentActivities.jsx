import React, { useEffect, useState } from 'react';
import ActivityModal from '../ActivityModal';
import axiosClient from '../../api/axiosClient';

// const activityIcons = {
//   Assigned: '🔁',
//   Unassigned: '🔁',
//   Added: '➕',
//   Deleted: '🗑️',
//   Repaired: '🔧',
// };

// const activityColors = {
//   Assigned: 'text-green-600',
//   Unassigned: 'text-orange-500',
//   Added: 'text-blue-600',
//   Deleted: 'text-red-600',
//   Repaired: 'text-purple-600',
// };

const activityBgColors = {
  Assigned: 'bg-emerald-50/80 dark:bg-emerald-950/30 border-l-emerald-500 border border-slate-100 dark:border-slate-800',
  Unassigned: 'bg-blue-50/80 dark:bg-blue-950/30 border-l-blue-500 border border-slate-100 dark:border-slate-800',
  Added: 'bg-teal-50/80 dark:bg-teal-950/30 border-l-teal-500 border border-slate-100 dark:border-slate-800',
  Deleted: 'bg-rose-50/80 dark:bg-rose-950/30 border-l-rose-500 border border-slate-100 dark:border-slate-800',
  Repaired: 'bg-amber-50/80 dark:bg-amber-950/30 border-l-amber-500 border border-slate-100 dark:border-slate-800',
};

function formatDateTime(dateString) {
  const options = { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric', 
    hour: '2-digit', 
    minute: '2-digit' 
  };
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
      const response = await axiosClient.get('/api/activity-logs');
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

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-200 h-full">
        <div className="flex items-center justify-center h-full">
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="text-gray-600 font-medium">Loading recent activities...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-200 h-full">
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
            </div>
            <p className="text-red-600 font-medium">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // Sort activities by timestamp descending to ensure latest first
  const sortedActivities = [...activities].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  return (
    <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 lg:p-8 shadow-xl border border-slate-100 dark:border-slate-800 h-full flex flex-col relative overflow-hidden">
      <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center">
          <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center mr-3 shadow-md shadow-emerald-500/30">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
            </svg>
          </div>
          Recent Activity
        </h3>
        <div className="flex items-center space-x-2 px-3 py-1 bg-emerald-100/70 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 rounded-full text-xs font-bold border border-emerald-300/60 dark:border-emerald-700/60">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_6px_#10b981]"></div>
          <span>Live Updates</span>
        </div>
      </div>

      {sortedActivities.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
              </svg>
            </div>
            <p className="text-slate-500 dark:text-slate-400 font-medium">No recent admin activity to show.</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-hidden">
          <div className="space-y-2.5 h-full overflow-y-auto pr-2 custom-scrollbar">
            {sortedActivities.slice(0, 5).map((activity, index) => (
              <div
                key={activity._id || `activity-${index}`}
                className={`relative p-4 rounded-xl border-l-4 transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer group ${
                  activityBgColors[activity.activityType] || 'bg-slate-50 border-l-slate-500 dark:bg-slate-850'
                }`}
                title={activity.remarks || ''}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          activity.activityType === 'Assigned' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/60' :
                          activity.activityType === 'Unassigned' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-300 dark:border-blue-700/60' :
                          activity.activityType === 'Added' ? 'bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300 border border-teal-300 dark:border-teal-700/60' :
                          activity.activityType === 'Deleted' ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-300 dark:border-rose-700/60' :
                          activity.activityType === 'Repaired' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60' : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {activity.activityType}
                        </span>
                        <div className="flex items-center text-xs text-slate-500 dark:text-slate-400">
                          <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                          </svg>
                          {formatDateTime(activity.timestamp)}
                        </div>
                      </div>
                      
                      <div className="space-y-1 text-sm">
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          {activity.assetType && (
                            <span className="text-slate-600 dark:text-slate-400">
                              <span className="font-semibold text-slate-900 dark:text-slate-200">Type:</span> {activity.assetType}
                            </span>
                          )}
                          {activity.brandName && (
                            <span className="text-slate-600 dark:text-slate-400">
                              <span className="font-semibold text-slate-900 dark:text-slate-200">Brand:</span> {activity.brandName}
                            </span>
                          )}
                        </div>
                        {activity.assetName && (
                          <div className="text-slate-600 dark:text-slate-400">
                            <span className="font-semibold text-slate-900 dark:text-slate-200">Name/Model:</span> {activity.assetName}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          {activity.employeeName && (
                            <span className="text-slate-600 dark:text-slate-400">
                              <span className="font-semibold text-slate-900 dark:text-slate-200">Employee:</span> {activity.employeeName}
                            </span>
                          )}
                          {activity.departmentName && (
                            <span className="text-slate-600 dark:text-slate-400">
                              <span className="font-semibold text-slate-900 dark:text-slate-200">Department:</span> {activity.departmentName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <button
                    className="flex-shrink-0 ml-3 px-3.5 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 rounded-lg hover:brightness-105 active:scale-95 shadow-md shadow-emerald-500/30 transition-all duration-200 opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedActivity(activity);
                    }}
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedActivity && (
        <ActivityModal 
          activity={selectedActivity} 
          onClose={() => setSelectedActivity(null)} 
        />
      )}

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  );
};

export default RecentActivities;