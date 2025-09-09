import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import "./Dashboard.css";
import RecentActivities from '../components/Dashboard/RecentActivities';
import ViewAllAssignmentsModal from '../components/Assignments/ViewAllAssignmentsModal';
import AllAssetsModal from '../components/Assets/AllAssetsModal';
import { FaDatabase, FaBox, FaUser, FaWrench, FaExclamationTriangle, FaShoppingCart, FaGavel } from 'react-icons/fa';

ChartJS.register(ArcElement, Tooltip, Legend);


// Dashboard Component
function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [assets, setAssets] = useState([]);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [filterType, setFilterType] = useState("");
  const [assignmentsModalOpen, setAssignmentsModalOpen] = useState(false);
  const [showAllAssetsModal, setShowAllAssetsModal] = useState(false);
  const [isStockOnlyModal, setIsStockOnlyModal] = useState(false);

  const fetchDashboardStats = () => {
    axios.get("http://localhost:5000/api/dashboard")
      .then(res => {
        setStats(res.data);
      })
      .catch(err => {
        console.error("Failed to fetch dashboard data", err);
      });
  };

  const fetchAssignedCount = () => {
    axios.get("http://localhost:5000/api/assignments/count")
      .then(res => {
        setStats(prev => {
          if (!prev) return null;
          // Only update if the assigned count is different to prevent unnecessary re-renders
          if (prev.assigned !== res.data.assigned_count) {
            return {...prev, assigned: res.data.assigned_count};
          }
          return prev;
        });
      })
      .catch(err => {
        console.error("Failed to fetch assigned count", err);
      });
  };

  const handleViewStockeOnlyAssets = (stockOnly = false) => {
    setIsStockOnlyModal(stockOnly);
  setShowAllAssetsModal(true);
  };

  useEffect(() => {
    fetchDashboardStats();
    fetchAssignedCount();
  }, []);

  useEffect(() => {
    if (modalOpen && selectedStatus !== null) {
      setLoadingAssets(true);
  // For assigned/unassigned/new, fetch all assets and filter in frontend
  if (selectedStatus === 'assigned' || selectedStatus === 'unassigned' || selectedStatus === 'new') {
        axios.get('http://localhost:5000/api/assets')
          .then(res => {
            setAssets(res.data);
            setLoadingAssets(false);
          })
          .catch(err => {
            console.error("Failed to fetch assets", err);
            setLoadingAssets(false);
          });
      } else if (selectedStatus === 'stock') {
        // For stock assets, use the stock=true parameter
        axios.get('http://localhost:5000/api/assets?stock=true')
          .then(res => {
            setAssets(res.data);
            setLoadingAssets(false);
          })
          .catch(err => {
            console.error("Failed to fetch stock assets", err);
            setLoadingAssets(false);
          });
      } else {
        axios.get(`http://localhost:5000/api/assets?status=${encodeURIComponent(selectedStatus)}`)
          .then(res => {
            setAssets(res.data);
            setLoadingAssets(false);
          })
          .catch(err => {
            console.error("Failed to fetch assets", err);
            setLoadingAssets(false);
          });
      }
    }
  }, [modalOpen, selectedStatus]);

const openModal = (status = null) => {
    setSelectedStatus(status);
    setModalOpen(true);
  };

const handleViewAllAssets = (stockOnly = false) => {
    navigate('/assets', { state: { showStockAssets: stockOnly, showUnassignedAssets: true } });
    setShowAllAssetsModal(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedStatus(null);
    setAssets([]);
    setFilterType("");
  };

const filteredAssets = useMemo(() => {
    let filtered = assets;
    if (selectedStatus === 'assigned') {
      // Assigned: any asset with assigned_to (not empty), not damaged, and not auctioned
      filtered = assets.filter(asset => {
        const hasAssignment = asset.assigned_to && asset.assigned_to !== '';
        const isDamaged = asset.status && asset.status.toLowerCase() === 'damaged';
        const isAuctioned = asset.status && asset.status.toLowerCase() === 'auctioned';
        return hasAssignment && !isDamaged && !isAuctioned;
      });
    } else if (selectedStatus === 'unassigned') {
      // Unassigned: any asset with no assigned_to or empty assigned_to and not auctioned
      filtered = assets.filter(asset => {
        const isAuctioned = asset.status && asset.status.toLowerCase() === 'auctioned';
        return (!asset.assigned_to || asset.assigned_to === '') && !isAuctioned;
      });
    } else if (selectedStatus === 'new') {
      // New: assets that are not assigned, not under repair, not damaged, and not auctioned
      filtered = assets.filter(asset => {
        const isAssigned = asset.assigned_to && asset.assigned_to !== '';
        const isUnderRepair = asset.status && asset.status.toLowerCase() === 'under repair';
        const isDamaged = asset.status && asset.status.toLowerCase() === 'damaged';
        const isAuctioned = asset.status && asset.status.toLowerCase() === 'auctioned';
        return !isAssigned && !isUnderRepair && !isDamaged && !isAuctioned;
      });
    } else if (selectedStatus === 'under repair') {
      // Under Repair: any asset with status 'under repair' (regardless of assignment), exclude auctioned
      filtered = assets.filter(asset => {
        const isUnderRepair = asset.status && asset.status.toLowerCase() === 'under repair';
        const isAuctioned = asset.status && asset.status.toLowerCase() === 'auctioned';
        return isUnderRepair && !isAuctioned;
      });
    } else if (selectedStatus === 'damaged') {
      // Damaged: any asset with status 'damaged' (regardless of assignment), exclude auctioned
      filtered = assets.filter(asset => {
        const isDamaged = asset.status && asset.status.toLowerCase() === 'damaged';
        const isAuctioned = asset.status && asset.status.toLowerCase() === 'auctioned';
        return isDamaged && !isAuctioned;
      });
    } else if (!selectedStatus || selectedStatus === '') {
      // Total: show all assets including auctioned
      filtered = assets;
    }
    if (!filterType) return filtered;
    return filtered.filter(asset => {
      if (!asset.type) return false;
      return asset.type.toLowerCase() === filterType.toLowerCase();
    });
  }, [assets, filterType, selectedStatus]);

  const chartData = useMemo(() => {
    if (!stats) return null;
    return {
      labels: ['Stock', 'Assigned', 'Under Repair', 'Damaged', 'Buyback', 'Auction'],
      datasets: [
        {
          data: [stats.stock_count, stats.assigned, stats.under_repair, stats.damaged, stats.buyback_count, stats.auctioned],
          backgroundColor: [
            '#001f3f', // navy
            '#28a745', // green
            '#ffc107', // yellow
            '#dc3545', // red
            '#17a2b8', // teal
            '#6f42c1', // purple
          ],
          borderColor: [
            '#001f3f',
            '#28a745',
            '#ffc107',
            '#dc3545',
            '#17a2b8',
            '#6f42c1',
          ],
          borderWidth: 1,
        },
      ],
    };
  }, [stats]);

  const downloadPDF = () => {
    const doc = new jsPDF();
    const title = `Assets_${selectedStatus || "All"}_${filterType || "All"}_${new Date().toLocaleDateString()}`;
    doc.text(title, 14, 16);
    const columns = Object.keys(assets[0] || {}).map(key => ({ header: key, dataKey: key }));
    const rows = filteredAssets.map(asset => {
      const row = {};
      Object.entries(asset).forEach(([key, value]) => {
        row[key] = value ? value.toString() : "";
      });
      return row;
    });
    doc.autoTable({
      columns,
      body: rows,
      startY: 20,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [41, 128, 185] },
    });
    doc.save(`${title.replace(/\s+/g, "_")}.pdf`);
  };

  return (
    <div className="dashboard-wrapper">
      {stats ? (
        <div className="dashboard-cards">
          <div className="card dashboard-card total-assets" onClick={() => navigate('/assets', { state: { showAllAssets: true } })} style={{ cursor: 'pointer' }}>
            <div className="icon-square blue">
              <FaDatabase size={30} />
            </div>
            <h3>Total Assets</h3>
            <p className="card-number">{stats.total_assets}</p>
          </div>

          <div className="card dashboard-card stock-assets" onClick={() => handleViewStockeOnlyAssets(true)} style={{ cursor: 'pointer' }}>
            <div className="icon-square navy">
              <FaBox size={30} />
            </div>
            <h3>Stock</h3>
            <p className="card-number">{stats.stock_count}</p>
          </div>
          <div className="card dashboard-card assigned-assets" onClick={() => navigate('/assignments', { state: { showAllAssignments: true } })} style={{ cursor: 'pointer' }}>
            <div className="icon-square green">
              <FaUser size={30} />
            </div>
            <h3>Assigned</h3>
            <p className="card-number">{stats.assigned}</p>
          </div>
          <div className="card dashboard-card repair-assets" onClick={() => window.location.href = '/repair?status=in-progress'} style={{ cursor: 'pointer' }}>
            <div className="icon-square yellow">
              <FaWrench size={30} />
            </div>
            <h3>Under Repair</h3>
            <p className="card-number">{stats.under_repair}</p>
          </div>
          <div className="card dashboard-card damaged-assets" onClick={() => navigate('/return', { state: { openDamagedModal: true } })} style={{ cursor: 'pointer' }}>
            <div className="icon-square red">
              <FaExclamationTriangle size={30} />
            </div>
            <h3>Damaged</h3>
            <p className="card-number">{stats.damaged}</p>
          </div>
          <div className="card dashboard-card buyback-assets" onClick={() => navigate('/return', { state: { openBuybackModal: true } })} style={{ cursor: 'pointer' }}>
            <div className="icon-square teal">
              <FaShoppingCart size={30} />
            </div>
            <h3>Buyback</h3>
            <p className="card-number">{stats.buyback_count}</p>
          </div>
          <div className="card dashboard-card auction-assets" onClick={() => navigate('/auction', { state: { openViewAllModal: true } })} style={{ cursor: 'pointer' }}>
            <div className="icon-square purple">
              <FaGavel size={30} />
            </div>
            <h3>Auction</h3>
            <p className="card-number">{stats ? stats.auctioned : 0}</p>
          </div>
      </div>
      ) : (
        <p className="loading-text">Loading...</p>
      )}

        <div className="dashboard-bottom">
          <div className="pie-chart-container">
            <h3>Inventory Management</h3>
            {chartData && <Pie data={chartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />}
          </div>
          <RecentActivities />
        </div>

      {/* Removed department/asset count list for cleaner display */}

      {modalOpen && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>×</button>
            <h3>Assets {selectedStatus ? `- ${selectedStatus}` : ''}</h3>

            {/* Filter dropdown */}
            <label htmlFor="assetTypeFilter">Filter by Type: </label>
            <select
              id="assetTypeFilter"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="">All</option>
              <option value="Printer">Printer</option>
              <option value="Laptop">Laptop</option>
              <option value="Scanner">Scanner</option>
              <option value="Monitor">Monitor</option>
            </select>

            {loadingAssets ? (
              <p>Loading assets...</p>
            ) : (
              <div className="asset-list-container">
                {filteredAssets.length === 0 ? (
                  <p>No assets found.</p>
                ) : (
                  <ul className="asset-list">
                    {filteredAssets.map((asset, index) => (
                      <li key={index} className="asset-item">
                        {Object.entries(asset).map(([key, value]) => (
                          <div key={key}><strong>{key}:</strong> {value ? value.toString() : ''}</div>
                        ))}
                        <hr />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <button className="download-pdf-button" onClick={downloadPDF}>Download PDF</button>
          </div>
        </div>
      )}

      

      {/* View All Assignments Modal */}
      <ViewAllAssignmentsModal 
        isOpen={assignmentsModalOpen} 
        onClose={() => setAssignmentsModalOpen(false)} 
      />



      {/* View All Assets Modal */}
      {showAllAssetsModal && (
        <AllAssetsModal 
          onClose={() => setShowAllAssetsModal(false)}
          stockOnly={isStockOnlyModal}
        />
      )}
      
    </div>
  );
}

export default Dashboard;
