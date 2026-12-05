import React, { useState, useEffect } from 'react';
import { API_URL } from '../config';
import { useLocation } from 'react-router-dom';
import { FaSearch, FaDownload, FaTimes, FaCalendarAlt, FaGavel, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';

const Auction = () => {
  const [formData, setFormData] = useState({
    oracleNumber: '',
    assetType: '',
    brandName: '',
    modelName: '',
    serialNumber: '',
    price: '',
    auctionDate: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [auctions, setAuctions] = useState([]);
  const [loadingAuctions, setLoadingAuctions] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [loadingAsset, setLoadingAsset] = useState(false);
  const [underRepairOracleNumbers, setUnderRepairOracleNumbers] = useState([]);
  const [auctionedOracleNumbers, setAuctionedOracleNumbers] = useState([]);
  const [repairMessage, setRepairMessage] = useState('');
  const [isUnderRepair, setIsUnderRepair] = useState(false);
  const [allAssets, setAllAssets] = useState([]);
  const [showAssetSuggestions, setShowAssetSuggestions] = useState(false);

  // New state variables for search and date filter
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const fetchAuctions = async () => {
    setLoadingAuctions(true);
    try {
  const response = await fetch(`${API_URL}/api/auctions`);
      if (response.ok) {
        const data = await response.json();
        setAuctions(data);
      } else {
        console.error('Failed to fetch auctions');
      }
    } catch (error) {
      console.error('Error fetching auctions:', error);
    } finally {
      setLoadingAuctions(false);
    }
  };

  const fetchAllAssets = async () => {
    try {
      const response = await fetch(`${API_URL}/api/assets`);
      if (response.ok) {
        const data = await response.json();
        setAllAssets(data);
      }
    } catch (error) {
      console.error('Error fetching assets for suggestions:', error);
    }
  };

  const location = useLocation();

  useEffect(() => {
    fetchAuctions();
    fetchAllAssets();
  }, []);

  useEffect(() => {
    // Fetch under repair oracle numbers
    const fetchUnderRepairOracleNumbers = async () => {
      try {
  const response = await fetch(`${API_URL}/api/repairs`);
        if (response.ok) {
          const data = await response.json();
          const oracleNumbers = data.map(repair => repair.oracle_number);
          setUnderRepairOracleNumbers(oracleNumbers);
        }
      } catch (error) {
        console.error('Error fetching under repair oracle numbers:', error);
      }
    };
    fetchUnderRepairOracleNumbers();

    // Fetch auctioned oracle numbers
    const fetchAuctionedOracleNumbers = async () => {
      try {
  const response = await fetch(`${API_URL}/api/auctions/auctioned/oracle-numbers`);
        if (response.ok) {
          const data = await response.json();
          setAuctionedOracleNumbers(data.oracle_numbers || []);
        }
      } catch (error) {
        console.error('Error fetching auctioned oracle numbers:', error);
      }
    };
    fetchAuctionedOracleNumbers();
  }, []);

  useEffect(() => {
    // Check if we should open the modal from navigation state
    if (location.state && location.state.openViewAllModal) {
      setShowModal(true);
    }
  }, [location.state]);

  const handleOracleNumberChange = async (e) => {
    const oracleNumber = e.target.value;
    setFormData(prev => ({ ...prev, oracleNumber }));

    if (auctionedOracleNumbers.includes(oracleNumber)) {
      setRepairMessage('This asset has already been auctioned and cannot be sent for auction.');
      setFormData(prev => ({
        ...prev,
        assetType: '',
        brandName: '',
        modelName: '',
        serialNumber: ''
      }));
      return;
    }

    if (oracleNumber.trim()) {
      // Check if oracle number is under repair
      const isUnderRepair = underRepairOracleNumbers.includes(oracleNumber);
      setIsUnderRepair(isUnderRepair);
      if (isUnderRepair) {
        setRepairMessage('This asset is currently under repair and cannot be sent for auction.');
        setFormData(prev => ({
          ...prev,
          assetType: '',
          brandName: '',
          modelName: '',
          serialNumber: ''
        }));
        return;
      } else {
        setRepairMessage('');
      }

      setLoadingAsset(true);
      try {
  const response = await fetch(`${API_URL}/api/assets/oracle/${encodeURIComponent(oracleNumber)}`);
        if (response.ok) {
          const data = await response.json();
          const underRepair = underRepairOracleNumbers.includes(data.oracle_number);
          setIsUnderRepair(underRepair);
          setRepairMessage(underRepair
            ? 'This asset is currently under repair and cannot be sent for auction.'
            : auctionedOracleNumbers.includes(data.oracle_number)
              ? 'This asset has already been auctioned and cannot be sent for auction.' : '');
          setFormData(prev => ({
            ...prev,
            assetType: data.asset_type || '',
            brandName: data.brand_name || '',
            modelName: data.model_name || '',
            serialNumber: data.serial_number || ''
          }));
        } else {
          const error = await response.json();
          setRepairMessage(error.error || 'Asset not found with this identifier.');
          setFormData(prev => ({
            ...prev,
            assetType: '',
            brandName: '',
            modelName: '',
            serialNumber: ''
          }));
        }
      } catch (error) {
        console.error('Error fetching asset details:', error);
        setFormData(prev => ({
          ...prev,
          assetType: '',
          brandName: '',
          modelName: '',
          serialNumber: ''
        }));
      } finally {
        setLoadingAsset(false);
      }
    } else {
      setFormData(prev => ({
        ...prev,
        assetType: '',
        brandName: '',
        modelName: '',
        serialNumber: ''
      }));
      setRepairMessage('');
      setIsUnderRepair(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Handle search input change
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  // Handle date filter change
  const handleDateFilterChange = (e) => {
    setDateFilter(e.target.value);
  };

  // Filter auctions based on searchTerm and dateFilter
  const filteredAuctions = auctions.filter(auction => {
    const search = searchTerm.toLowerCase();
    const matchesSearch =
      auction.oracle_number?.toLowerCase().includes(search) ||
      auction.asset_tag?.toLowerCase().includes(search) ||
      auction.asset_type?.toLowerCase().includes(search) ||
      auction.model_name?.toLowerCase().includes(search) ||
      auction.brand_name?.toLowerCase().includes(search) ||
      auction.serial_number?.toLowerCase().includes(search) ||
      auction.price?.toString().includes(search);

    const matchesDate = dateFilter ? new Date(auction.auction_date).toISOString().slice(0, 10) === dateFilter : true;

    return matchesSearch && matchesDate;
  });

  // Download CSV helper function
  const downloadCSV = (includeButtons) => {
    const headers = ['Oracle Asset Number', 'Asset Tag', 'Type', 'Model', 'Brand', 'Serial Number', 'Price (PKR)', 'Auction Date'];
    const rows = filteredAuctions.map(auction => [
      auction.oracle_number || '-',
      auction.asset_tag || '-',
      auction.asset_type || '-',
      auction.model_name || '-',
      auction.brand_name || '-',
      auction.serial_number || '-',
      auction.price,
      new Date(auction.auction_date).toLocaleDateString()
    ]);

    let csvContent = '';
    csvContent += headers.join(',') + '\n';
    rows.forEach(row => {
      csvContent += row.map(field => `"${field}"`).join(',') + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', includeButtons ? 'auctions_with_buttons.csv' : 'auctions_without_buttons.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const selectAssetIdentifier = (asset) => {
    const ident = asset.oracle_number && !asset.oracle_number.startsWith('WB-') && !/^AUTO[a-f0-9]{32}$/i.test(asset.oracle_number)
      ? asset.oracle_number
      : (asset.asset_tag || asset.serial_number || `ID:${asset.id}`);
    
    setShowAssetSuggestions(false);
    handleOracleNumberChange({ target: { value: ident } });
  };

  const filteredAssetSuggestions = (() => {
    const q = (formData.oracleNumber || '').trim().toLowerCase();
    if (q.length < 2) return [];
    return (allAssets || [])
      .filter(a => a.status !== 'auctioned')
      .filter(a => (
        (a.oracle_number && a.oracle_number.toLowerCase().includes(q)) ||
        (a.asset_tag && a.asset_tag.toLowerCase().includes(q)) ||
        (a.serial_number && a.serial_number.toLowerCase().includes(q)) ||
        (a.model_name && a.model_name.toLowerCase().includes(q)) ||
        (a.device_type && a.device_type.toLowerCase().includes(q)) ||
        (a.status && a.status.toLowerCase().includes(q)) ||
        String(a.id).includes(q)
      ));
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.oracleNumber || !formData.oracleNumber.trim()) {
      setMessage('Asset Identifier is required.');
      setMessageType('error');
      return;
    }

    setLoading(true);
    setMessage('');
    setMessageType('');

    try {
  const response = await fetch(`${API_URL}/api/auctions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          oracle_number: formData.oracleNumber,
          price: parseFloat(formData.price),
          auction_date: formData.auctionDate
        })
      });

      if (response.ok) {
        setMessage('Auction details saved successfully!');
        setMessageType('success');
        setFormData({
          oracleNumber: '',
          assetType: '',
          brandName: '',
          modelName: '',
          serialNumber: '',
          price: '',
          auctionDate: ''
        });
        fetchAuctions(); // Refresh the auctions table
      } else {
        const error = await response.json();
        setMessage(error.error || 'Failed to save auction details.');
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      setMessage('An error occurred while saving auction details.');
      setMessageType('error');
    } finally {
      setLoading(false);
      setTimeout(() => {
        setMessage('');
        setMessageType('');
      }, 5000);
    }
  };

  return (
    <div className="min-h-screen bg-transparent p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/30 text-white">
              <FaGavel className="text-xl" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white">Auction Management</h1>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Manage asset auctions and track auction details efficiently</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Form Section */}
          <div className="xl:col-span-1">
            <div className="bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 p-6 md:p-8 relative overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center">
                <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-500/30 mr-2.5">
                  <FaCalendarAlt className="h-4 w-4" />
                </div>
                Create Auction
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="relative">
                  <label htmlFor="oracleNumber" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    Asset Identifier (Oracle #, Serial #, or Asset Tag) *
                  </label>
                  <input
                    type="text"
                    id="oracleNumber"
                    name="oracleNumber"
                    value={formData.oracleNumber}
                    onChange={handleOracleNumberChange}
                    onFocus={() => {
                      if ((formData.oracleNumber || '').trim().length >= 2) {
                        setShowAssetSuggestions(true);
                      }
                    }}
                    onBlur={() => setTimeout(() => setShowAssetSuggestions(false), 200)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setShowAssetSuggestions(false);
                    }}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400"
                    placeholder="Type to search (min 2 chars): Oracle number, Asset Tag, serial number, or ID:123"
                    autoComplete="off"
                  />
                  {showAssetSuggestions && filteredAssetSuggestions.length > 0 && (
                    <div className="absolute z-50 w-full top-full mt-1.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg shadow-xl max-h-64 overflow-auto text-slate-900 dark:text-slate-100">
                      {filteredAssetSuggestions.map(a => (
                        <div
                          key={a.id}
                          className="px-4 py-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/80 border-b border-gray-100 dark:border-slate-700 last:border-b-0 transition-colors"
                          onMouseDown={() => selectAssetIdentifier(a)}
                        >
                          <div className="font-semibold text-gray-900 dark:text-slate-100 flex items-center justify-between">
                            <span>{a.model_name || a.device_type || 'Asset'}</span>
                            <div className="flex items-center gap-1.5">
                              {a.status === 'need to be auction' && (
                                <span className="text-xs bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded font-medium">
                                  Need to be Auctioned
                                </span>
                              )}
                              <span className="text-xs bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 px-2 py-0.5 rounded font-normal">ID: {a.id}</span>
                            </div>
                          </div>
                          <div className="text-xs text-gray-600 dark:text-slate-400 mt-1 flex flex-wrap gap-2">
                            {a.serial_number && (
                              <span className="bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-mono px-2 py-0.5 rounded border border-blue-100 dark:border-blue-800">
                                SN: {a.serial_number}
                              </span>
                            )}
                            {a.oracle_number && !a.oracle_number.startsWith('WB-') && !/^AUTO[a-f0-9]{32}$/i.test(a.oracle_number) && (
                              <span className="bg-purple-50 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded border border-purple-100 dark:border-purple-800">
                                Oracle: {a.oracle_number}
                              </span>
                            )}
                            {a.asset_tag && (
                              <span className="bg-amber-50 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-100 dark:border-amber-800">
                                Tag: {a.asset_tag}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {loadingAsset && (
                    <div className="flex items-center mt-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      <span className="ml-2 text-sm text-blue-600">Loading asset details...</span>
                    </div>
                  )}
                  {repairMessage && (
                    <div className="flex items-center mt-2">
                      <FaExclamationTriangle className="h-4 w-4 text-red-600" />
                      <span className="ml-2 text-sm text-red-600">{repairMessage}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="assetType" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Item Type
                    </label>
                    <input
                      type="text"
                      id="assetType"
                      name="assetType"
                      value={formData.assetType}
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                      placeholder="Auto-filled"
                    />
                  </div>
                  <div>
                    <label htmlFor="brandName" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Asset Brand
                    </label>
                    <input
                      type="text"
                      id="brandName"
                      name="brandName"
                      value={formData.brandName}
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                      placeholder="Auto-filled"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="modelName" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Asset Model
                    </label>
                    <input
                      type="text"
                      id="modelName"
                      name="modelName"
                      value={formData.modelName}
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                      placeholder="Auto-filled"
                    />
                  </div>
                  <div>
                    <label htmlFor="serialNumber" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Serial Number
                    </label>
                    <input
                      type="text"
                      id="serialNumber"
                      name="serialNumber"
                      value={formData.serialNumber}
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                      placeholder="Auto-filled"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="price" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Price (PKR) *
                    </label>
                    <input
                      type="number"
                      id="price"
                      name="price"
                      value={formData.price}
                      onChange={handleInputChange}
                      required
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 transition-colors duration-200"
                      placeholder="Enter price"
                    />
                  </div>
                  <div>
                    <label htmlFor="auctionDate" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Auction Date *
                    </label>
                    <input
                      type="date"
                      id="auctionDate"
                      name="auctionDate"
                      value={formData.auctionDate}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 transition-colors duration-200"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || isUnderRepair || auctionedOracleNumbers.includes(formData.oracleNumber)}
                  className="w-full px-8 py-3.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:brightness-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Saving...
                    </div>
                  ) : isUnderRepair ? (
                    'Cannot Submit - Asset Under Repair'
                  ) : auctionedOracleNumbers.includes(formData.oracleNumber) ? (
                    'Cannot Submit - Asset Already Auctioned'
                  ) : (
                    'Submit Auction'
                  )}
                </button>

                {message && (
                  <div className={`rounded-lg p-4 ${
                    messageType === 'success' 
                      ? 'bg-green-50 border border-green-200' 
                      : 'bg-red-50 border border-red-200'
                  }`}>
                    <div className="flex">
                      {messageType === 'success' ? (
                        <FaCheckCircle className="h-5 w-5 text-green-400" />
                      ) : (
                        <FaExclamationTriangle className="h-5 w-5 text-red-400" />
                      )}
                      <p className={`ml-3 text-sm ${
                        messageType === 'success' ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {message}
                      </p>
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>

          {/* Table Section */}
          <div className="xl:col-span-2">
            <div className="bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 p-6 md:p-8 relative overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Recent Auctions</h3>
                <button 
                  onClick={() => setShowModal(true)}
                  className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white rounded-xl font-bold shadow-md shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:brightness-105 active:scale-95 transition-all text-sm"
                >
                  View All
                </button>
              </div>

              {loadingAuctions ? (
                <div className="flex justify-center items-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
                  <span className="ml-3 text-gray-600 dark:text-slate-400">Loading auctions...</span>
                </div>
              ) : auctions.length === 0 ? (
                <div className="text-center py-12">
                  <FaGavel className="h-12 w-12 text-gray-400 dark:text-slate-600 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-slate-400 text-lg">No auctions found.</p>
                  <p className="text-gray-400 dark:text-slate-500 text-sm">Create your first auction using the form.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-slate-800">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Oracle Number</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Asset Tag</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Type</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Model</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Brand</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Serial Number</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Price (PKR)</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Auction Date</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-800">
                      {auctions.slice(0, 5).map(auction => (
                        <tr key={auction.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors duration-150">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-slate-100">
                            {auction.oracle_number || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600 dark:text-slate-300">
                            {auction.asset_tag || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {auction.asset_type || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {auction.model_name || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {auction.brand_name || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {auction.serial_number || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                            PKR {auction.price?.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {new Date(auction.auction_date).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal for All Auctions */}
        {showModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-7xl w-full max-h-[90vh] overflow-hidden border border-gray-200 dark:border-slate-800 flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-slate-100 flex items-center">
                  <FaGavel className="h-6 w-6 text-blue-600 mr-3" />
                  All Auction Details
                </h3>
                <button 
                  onClick={() => setShowModal(false)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors duration-200 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
                >
                  <FaTimes className="h-6 w-6 text-gray-500 dark:text-slate-400" />
                </button>
              </div>

              {/* Search and Filter Section */}
              <div className="p-6 border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/60">
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="flex-1 relative">
                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                    <input
                      type="text"
                      placeholder="Search by Oracle Number, Asset Tag, Type, Model, Serial Number, Price..."
                      value={searchTerm}
                      onChange={handleSearchChange}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400"
                    />
                  </div>
                  
                  <div className="flex gap-3">
                    <div className="relative">
                      <FaCalendarAlt className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <input
                        type="date"
                        value={dateFilter}
                        onChange={handleDateFilterChange}
                        className="pl-10 pr-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                      />
                    </div>
                    
                    <button 
                      onClick={() => downloadCSV(true)}
                      className="flex items-center px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
                    >
                      <FaDownload className="mr-2 h-4 w-4" />
                      Download All
                    </button>
                    <button 
                      onClick={() => downloadCSV(false)}
                      className="flex items-center px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                    >
                      <FaDownload className="mr-2 h-4 w-4" />
                      Download Filtered
                    </button>
                  </div>
                </div>
              </div>

              {/* Table Content */}
              <div className="overflow-auto max-h-[60vh]">
                {filteredAuctions.length === 0 ? (
                  <div className="text-center py-12">
                    <FaGavel className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 dark:text-slate-400 text-lg">No auctions found matching your criteria.</p>
                  </div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 sticky top-0">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Oracle Number</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Asset Tag</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Type</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Model</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Brand</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Serial Number</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Price (PKR)</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Auction Date</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-800">
                      {filteredAuctions.map(auction => (
                        <tr key={auction.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors duration-150">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-slate-100">
                            {auction.oracle_number || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600 dark:text-slate-300">
                            {auction.asset_tag || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {auction.asset_type || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {auction.model_name || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {auction.brand_name || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {auction.serial_number || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                            PKR {auction.price?.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {new Date(auction.auction_date).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Auction;
