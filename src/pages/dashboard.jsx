import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import RecentActivities from '../components/Dashboard/RecentActivities';
import ViewAllAssignmentsModal from '../components/Assignments/ViewAllAssignmentsModal';
import { FaDatabase, FaBox, FaUser, FaWrench, FaExclamationTriangle, FaShoppingCart, FaGavel, FaTimes, FaDownload, FaFilter } from 'react-icons/fa';
import { API_URL } from '../config';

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
  const [vendorGroups, setVendorGroups] = useState([]);
  const [expandedVendors, setExpandedVendors] = useState({});

  const fetchDashboardStats = () => {
    axiosClient.get(`${API_URL}/api/dashboard/summary`)
      .then(res => {
        const statusCounts = res.data.status_counts || {};
        const writeOff = res.data.write_off ?? ((statusCounts['Need to be Write Off'] || 0) + (statusCounts['Write off'] || 0));
        const mappedStats = {
          ...res.data,
          status_counts: statusCounts,
          vendors: res.data.vendors || [],
          assigned: res.data.assigned ?? (statusCounts['In Use'] || statusCounts.assigned || 0),
          stock_count: res.data.stock_count ?? (statusCounts.Stock || statusCounts.available || 0),
          under_repair: res.data.under_repair ?? (statusCounts['Recovery Pending'] || statusCounts['recovery pending'] || 0),
          buyback_count: res.data.buyback_count ?? (statusCounts.Buyback || statusCounts.buyback || 0),
          auctioned: res.data.auctioned ?? (statusCounts.Auctioned || statusCounts.auctioned || 0),
          damaged: res.data.damaged ?? writeOff,
          write_off: writeOff,
          need_to_be_auction: res.data.need_to_be_auction ?? (statusCounts['Need to be Auction'] || statusCounts['need to be auction'] || 0),
        };
        setStats(mappedStats);
        setVendorGroups(res.data.vendors || []);
      })
      .catch(err => {
        console.error("Failed to fetch dashboard data", err);
      });
  };


  useEffect(() => {
    fetchDashboardStats();
  }, []);

  useEffect(() => {
    if (modalOpen && selectedStatus !== null) {
      setLoadingAssets(true);
      if (selectedStatus === 'assigned' || selectedStatus === 'unassigned' || selectedStatus === 'new') {
        axiosClient.get(`${API_URL}/api/assets`)
          .then(res => {
            setAssets(res.data);
            setLoadingAssets(false);
          })
          .catch(err => {
            console.error("Failed to fetch assets", err);
            setLoadingAssets(false);
          });
      } else if (selectedStatus === 'stock') {
        axiosClient.get(`${API_URL}/api/assets?stock=true`)
          .then(res => {
            setAssets(res.data);
            setLoadingAssets(false);
          })
          .catch(err => {
            console.error("Failed to fetch stock assets", err);
            setLoadingAssets(false);
          });
      } else {
        axiosClient.get(`${API_URL}/api/assets?status=${encodeURIComponent(selectedStatus)}`)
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


  const closeModal = () => {
    setModalOpen(false);
    setSelectedStatus(null);
    setAssets([]);
    setFilterType("");
  };

  const filteredAssets = useMemo(() => {
    let filtered = assets;
    if (selectedStatus === 'assigned') {
      filtered = assets.filter(asset => {
        const hasAssignment = asset.assigned_to && asset.assigned_to !== '';
        const isDamaged = asset.status && asset.status.toLowerCase() === 'damaged';
        const isAuctioned = asset.status && asset.status.toLowerCase() === 'auctioned';
        return hasAssignment && !isDamaged && !isAuctioned;
      });
    } else if (selectedStatus === 'unassigned') {
      filtered = assets.filter(asset => {
        const isAuctioned = asset.status && asset.status.toLowerCase() === 'auctioned';
        return (!asset.assigned_to || asset.assigned_to === '') && !isAuctioned;
      });
    } else if (selectedStatus === 'new') {
      filtered = assets.filter(asset => {
        const isAssigned = asset.assigned_to && asset.assigned_to !== '';
        const isUnderRepair = asset.status && asset.status.toLowerCase() === 'under repair';
        const isDamaged = asset.status && asset.status.toLowerCase() === 'damaged';
        const isAuctioned = asset.status && asset.status.toLowerCase() === 'auctioned';
        return !isAssigned && !isUnderRepair && !isDamaged && !isAuctioned;
      });
    } else if (selectedStatus === 'under repair') {
      filtered = assets.filter(asset => {
        const isUnderRepair = asset.status && asset.status.toLowerCase() === 'under repair';
        const isAuctioned = asset.status && asset.status.toLowerCase() === 'auctioned';
        return isUnderRepair && !isAuctioned;
      });
    } else if (selectedStatus === 'damaged') {
      filtered = assets.filter(asset => {
        const isDamaged = asset.status && asset.status.toLowerCase() === 'damaged';
        const isAuctioned = asset.status && asset.status.toLowerCase() === 'auctioned';
        return isDamaged && !isAuctioned;
      });
    } else if (!selectedStatus || selectedStatus === '') {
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
      labels: ['In Use', 'Stock', 'Recovery Pending', 'Buyback', 'Needs Auction', 'Auctioned', 'Write off'],
      datasets: [
        {
          data: [stats.assigned, stats.stock_count, stats.under_repair, stats.buyback_count, stats.need_to_be_auction, stats.auctioned, stats.write_off],
          backgroundColor: [
            '#10b981', // Emerald - In Use
            '#06b6d4', // Cyan - Stock
            '#f59e0b', // Amber - Recovery Pending
            '#14b8a6', // Teal - Buyback
            '#f97316', // Orange - Needs Auction
            '#8b5cf6', // Violet - Auctioned
            '#f43f5e', // Rose - Write off
          ],
          borderColor: [
            '#059669',
            '#0891b2',
            '#d97706',
            '#0d9488',
            '#ea580c',
            '#7c3aed',
            '#e11d48',
          ],
          borderWidth: 2,
          hoverBorderWidth: 4,
          hoverOffset: 6,
        },
      ],
    };
  }, [stats]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 20,
          usePointStyle: true,
          font: {
            size: 12,
            weight: '600'
          }
        }
      },
      tooltip: {
        backgroundColor: 'rgba(6, 13, 19, 0.95)',
        titleColor: '#34d399',
        bodyColor: '#ffffff',
        borderColor: 'rgba(16, 185, 129, 0.4)',
        borderWidth: 1.5,
        cornerRadius: 10,
        padding: 12,
        displayColors: true,
        callbacks: {
          label: function(context) {
            const label = context.label || '';
            const value = context.parsed || 0;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
            return ` ${label}: ${value} units (${percentage}%)`;
          }
        }
      }
    },
    elements: {
      arc: {
        borderWidth: 2,
      }
    }
  };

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
    <div className="bg-transparent min-h-screen p-4 lg:p-6">
      <div className="mb-6 rounded-2xl p-6 md:px-8 md:py-6 overflow-hidden relative bg-gradient-to-r from-emerald-50 via-white to-teal-50/80 border border-emerald-200/80 shadow-sm dark:bg-gradient-to-r dark:from-emerald-950/75 dark:via-slate-900 dark:to-teal-950/65 dark:border-emerald-500/20 dark:shadow-lg">
        {/* Decorative right radial emerald glow */}
        <div
          className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-emerald-400/20 dark:bg-emerald-500/15 blur-3xl"
          aria-hidden="true"
        />
        {/* Subtle low-opacity NEPRA watermark */}
        <span
          className="pointer-events-none select-none absolute right-6 bottom-3 text-4xl md:text-5xl font-black tracking-tight text-emerald-900/[0.04] dark:text-emerald-200/[0.05]"
          aria-hidden="true"
        >
          NEPRA
        </span>
        <img
          className="pointer-events-none select-none absolute right-44 bottom-3 w-10 h-10 object-contain opacity-10 dark:opacity-10 hidden sm:block"
          src="/nepra_logo.png"
          alt=""
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* Left Side: Primary Identity */}
          <div>
            <span className="inline-block text-xs font-extrabold tracking-widest text-emerald-700 dark:text-emerald-400 uppercase">
              NEPRA • ASSET CONTROL
            </span>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Inventory Overview
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Live operational metrics and asset distribution across all facilities
            </p>
          </div>

          {/* Right Side: Balanced Status Cluster */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_#10b981] animate-pulse" />
              <span>System Live</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-slate-800/80 border border-emerald-200/80 dark:border-emerald-500/20 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-sm">
              <FaDatabase className="text-emerald-600 dark:text-emerald-400 text-[11px]" />
              <span>{Number(stats?.total_assets || 0).toLocaleString()} Tracked Assets</span>
            </div>
          </div>
        </div>

        {/* Sleek full-width bottom gradient accent bar */}
        <div
          className="h-1 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute bottom-0 left-0"
          aria-hidden="true"
        />
      </div>

      {/* Stats Cards */}
      {stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-4 lg:gap-5 mb-8">
          {/* Total Assets */}
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 shadow-lg hover:shadow-2xl cursor-pointer flex flex-col items-center transition-all duration-300 hover:-translate-y-1.5 border border-slate-100 dark:border-slate-800/80 hover:border-emerald-400/50 dark:hover:border-emerald-500/40 group relative overflow-hidden" 
              onClick={() => navigate('/assets')}>
            <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 to-teal-600 absolute top-0 left-0"></div>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mt-2 mb-3 bg-gradient-to-br from-emerald-500 to-teal-600 text-white group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-lg shadow-emerald-500/30">
              <FaDatabase className="text-xl" />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 text-center">Total Assets</h3>
            <p className="text-3xl font-black text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{stats.total_assets}</p>
          </div>

          {/* Available in Stock */}
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 shadow-lg hover:shadow-2xl cursor-pointer flex flex-col items-center transition-all duration-300 hover:-translate-y-1.5 border border-slate-100 dark:border-slate-800/80 hover:border-cyan-400/50 dark:hover:border-cyan-500/40 group relative overflow-hidden" 
               onClick={() => navigate('/assets?status=available')}>
            <div className="h-1.5 w-full bg-gradient-to-r from-cyan-500 to-sky-600 absolute top-0 left-0"></div>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mt-2 mb-3 bg-gradient-to-br from-cyan-500 to-sky-600 text-white group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-lg shadow-cyan-500/30">
              <FaBox className="text-xl" />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 text-center">Available in Stock</h3>
            <p className="text-3xl font-black text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">{stats.stock_count}</p>
          </div>

          {/* Assigned */}
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 shadow-lg hover:shadow-2xl cursor-pointer flex flex-col items-center transition-all duration-300 hover:-translate-y-1.5 border border-slate-100 dark:border-slate-800/80 hover:border-blue-400/50 dark:hover:border-blue-500/40 group relative overflow-hidden" 
               onClick={() => navigate('/assets?status=assigned')}>
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 to-indigo-600 absolute top-0 left-0"></div>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mt-2 mb-3 bg-gradient-to-br from-blue-500 to-indigo-600 text-white group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-lg shadow-blue-500/30">
              <FaUser className="text-xl" />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 text-center">Assigned</h3>
            <p className="text-3xl font-black text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{stats.assigned}</p>
          </div>

          {/* Under Repair */}
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 shadow-lg hover:shadow-2xl cursor-pointer flex flex-col items-center transition-all duration-300 hover:-translate-y-1.5 border border-slate-100 dark:border-slate-800/80 hover:border-amber-400/50 dark:hover:border-amber-500/40 group relative overflow-hidden" 
               onClick={() => navigate('/assets?status=recovery+pending')}>
            <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 to-orange-600 absolute top-0 left-0"></div>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mt-2 mb-3 bg-gradient-to-br from-amber-500 to-orange-600 text-white group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-lg shadow-amber-500/30">
              <FaWrench className="text-xl" />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 text-center">Under Repair</h3>
            <p className="text-3xl font-black text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">{stats.under_repair}</p>
          </div>

          {/* Damaged / Write Off */}
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 shadow-lg hover:shadow-2xl cursor-pointer flex flex-col items-center transition-all duration-300 hover:-translate-y-1.5 border border-slate-100 dark:border-slate-800/80 hover:border-rose-400/50 dark:hover:border-rose-500/40 group relative overflow-hidden" 
               onClick={() => navigate('/assets?status=damaged')}>
            <div className="h-1.5 w-full bg-gradient-to-r from-rose-500 to-red-600 absolute top-0 left-0"></div>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mt-2 mb-3 bg-gradient-to-br from-rose-500 to-red-600 text-white group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-lg shadow-rose-500/30">
              <FaExclamationTriangle className="text-xl" />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 text-center">Damaged / Write Off</h3>
            <p className="text-3xl font-black text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">{stats.damaged}</p>
          </div>

          {/* Buyback */}
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 shadow-lg hover:shadow-2xl cursor-pointer flex flex-col items-center transition-all duration-300 hover:-translate-y-1.5 border border-slate-100 dark:border-slate-800/80 hover:border-teal-400/50 dark:hover:border-teal-500/40 group relative overflow-hidden" 
               onClick={() => navigate('/assets?status=buyback')}>
            <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 to-emerald-600 absolute top-0 left-0"></div>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mt-2 mb-3 bg-gradient-to-br from-teal-500 to-emerald-600 text-white group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-lg shadow-teal-500/30">
              <FaShoppingCart className="text-xl" />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 text-center">Buyback</h3>
            <p className="text-3xl font-black text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">{stats.buyback_count}</p>
          </div>

          {/* Needs Auction */}
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 shadow-lg hover:shadow-2xl cursor-pointer flex flex-col items-center transition-all duration-300 hover:-translate-y-1.5 border border-slate-100 dark:border-slate-800/80 hover:border-orange-400/50 dark:hover:border-orange-500/40 group relative overflow-hidden" 
               onClick={() => navigate('/assets?status=need+to+be+auction')}>
            <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 to-amber-600 absolute top-0 left-0"></div>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mt-2 mb-3 bg-gradient-to-br from-orange-500 to-amber-600 text-white group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-lg shadow-orange-500/30">
              <FaGavel className="text-xl" />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 text-center">Needs Auction</h3>
            <p className="text-3xl font-black text-slate-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">{stats.need_to_be_auction}</p>
          </div>

          {/* Auctioned */}
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 shadow-lg hover:shadow-2xl cursor-pointer flex flex-col items-center transition-all duration-300 hover:-translate-y-1.5 border border-slate-100 dark:border-slate-800/80 hover:border-purple-400/50 dark:hover:border-purple-500/40 group relative overflow-hidden" 
               onClick={() => navigate('/assets?status=auctioned')}>
            <div className="h-1.5 w-full bg-gradient-to-r from-rose-500 to-purple-600 absolute top-0 left-0"></div>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mt-2 mb-3 bg-gradient-to-br from-rose-500 to-purple-600 text-white group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-lg shadow-purple-500/30">
              <FaGavel className="text-xl" />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 text-center">Auctioned</h3>
            <p className="text-3xl font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">{stats.auctioned}</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
            <p className="text-slate-600 dark:text-slate-400 font-semibold">Loading dashboard metrics...</p>
          </div>
        </div>
      )}

      {/* Charts and Activities Section */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 mb-8">
        {/* Inventory Chart */}
        <div className="dashboard-panel bg-white dark:bg-slate-900/90 rounded-2xl p-6 lg:p-8 shadow-xl border border-slate-100 dark:border-slate-800 relative overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Inventory Overview</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Asset distribution by status</p>
            </div>
            <span className="px-3 py-1 bg-emerald-100/70 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 rounded-full text-xs font-bold border border-emerald-300/60 dark:border-emerald-700/60">Live Breakdown</span>
          </div>
          <div className="h-96">
            {chartData ? (
              <Pie data={chartData} options={chartOptions} />
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="dashboard-activities h-full">
          <RecentActivities />
        </div>
      </div>

      <section className="dashboard-panel rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-6 shadow-xl relative overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Vendor Inventory</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Asset purchase details grouped by vendor</p>
          </div>
          <span className="px-3 py-1 bg-teal-100/70 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 rounded-full text-xs font-bold border border-teal-300/60 dark:border-teal-700/60">{vendorGroups.length} Vendors Registered</span>
        </div>
        <div className="max-h-[32rem] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 text-left text-xs font-bold uppercase text-slate-600 dark:text-slate-300 backdrop-blur-sm">
              <tr>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3 text-right">Assets</th>
                <th className="px-4 py-3 text-right">Invoice Total</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {vendorGroups.map(group => (
                <React.Fragment key={group.vendor}>
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{group.vendor}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-700 dark:text-slate-300">{group.asset_count}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700 dark:text-emerald-400">Rs {Number(group.invoice_total || 0).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <button type="button" className="font-bold text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors" onClick={() => setExpandedVendors(current => ({ ...current, [group.vendor]: !current[group.vendor] }))}>
                        {expandedVendors[group.vendor] ? 'Hide assets' : 'View assets'}
                      </button>
                    </td>
                  </tr>
                  {expandedVendors[group.vendor] && (
                    <tr>
                      <td colSpan="4" className="bg-slate-50/80 dark:bg-slate-850 px-4 py-3">
                        <div className="overflow-auto rounded-lg border border-slate-200 dark:border-slate-700">
                          <table className="min-w-full text-xs">
                            <thead className="text-left uppercase font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800">
                              <tr><th className="px-3 py-2">Asset #</th><th className="px-3 py-2">Type / Model</th><th className="px-3 py-2">Serial</th><th className="px-3 py-2">Purchase Through</th><th className="px-3 py-2">Asset Tag</th><th className="px-3 py-2 text-right">Invoice Price</th></tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {group.items.map((item, index) => (
                                <tr key={`${item.asset_number}-${index}`} className="hover:bg-white dark:hover:bg-slate-800/80">
                                  <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">{item.asset_number || '-'}</td>
                                  <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">{[item.item_type, item.model].filter(Boolean).join(' / ') || '-'}</td>
                                  <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-400">{item.serial_number || '-'}</td>
                                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{item.purchase_through || '-'}</td>
                                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{item.asset_tag || '-'}</td>
                                  <td className="px-3 py-2 text-right font-bold text-emerald-700 dark:text-emerald-400">{item.invoice_price ? `Rs ${Number(item.invoice_price).toLocaleString()}` : '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal for Asset Details */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col border border-slate-200 dark:border-slate-800 relative overflow-hidden">
            <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500"></div>
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-md shadow-emerald-500/30">
                  <FaFilter className="text-white text-lg" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Assets {selectedStatus ? `- ${selectedStatus.charAt(0).toUpperCase() + selectedStatus.slice(1)}` : ''}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Filter and view asset details</p>
                </div>
              </div>
              <button 
                onClick={closeModal}
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-300 transition-colors duration-200"
              >
                <FaTimes />
              </button>
            </div>

            {/* Filter Section */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850">
              <div className="flex items-center space-x-4">
                <label htmlFor="assetTypeFilter" className="text-sm font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                  Filter by Type:
                </label>
                <select
                  id="assetTypeFilter"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="flex-1 px-4 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-medium"
                >
                  <option value="">All Types</option>
                  <option value="Printer">Printer</option>
                  <option value="Laptop">Laptop</option>
                  <option value="Desktop">Desktop</option>
                  <option value="All-in-One">All-in-One</option>
                  <option value="Scanner">Scanner</option>
                  <option value="Monitor">Monitor</option>
                </select>
                <button 
                  onClick={downloadPDF}
                  className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white rounded-xl hover:brightness-105 active:scale-95 shadow-md shadow-emerald-500/30 transition-all duration-200 font-bold text-sm flex items-center space-x-2"
                >
                  <FaDownload className="text-xs" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>

            {/* Content Section */}
            <div className="flex-1 overflow-hidden p-6">
              {loadingAssets ? (
                <div className="flex items-center justify-center h-64">
                  <div className="flex flex-col items-center space-y-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
                    <p className="text-slate-600 dark:text-slate-400 font-medium">Loading assets...</p>
                  </div>
                </div>
              ) : (
                <div className="h-full overflow-auto">
                  {filteredAssets.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64">
                      <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                        <FaDatabase className="text-slate-400 text-2xl" />
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 font-semibold">No assets found</p>
                      <p className="text-slate-400 text-sm">Try adjusting your filter criteria</p>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {filteredAssets.map((asset, index) => (
                        <div key={index} className="bg-slate-50 dark:bg-slate-850 rounded-xl p-4 border border-slate-200 dark:border-slate-800 hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors duration-200">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {Object.entries(asset).map(([key, value]) => (
                              <div key={key} className="flex flex-col">
                                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                                  {key.replace(/_/g, ' ')}
                                </span>
                                <span className="text-sm text-slate-900 dark:text-slate-100 font-semibold">
                                  {value ? value.toString() : '-'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <ViewAllAssignmentsModal 
        isOpen={assignmentsModalOpen} 
        onClose={() => setAssignmentsModalOpen(false)} 
      />
    </div>
  );
}

export default Dashboard;
