import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import './Auction.css';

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
  const [auctions, setAuctions] = useState([]);
  const [loadingAuctions, setLoadingAuctions] = useState(false);
  const [showModal, setShowModal] = useState(false);

  // New state variables for search and date filter
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const fetchAuctions = async () => {
    setLoadingAuctions(true);
    try {
      const response = await fetch('http://localhost:5000/api/auctions');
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

  const location = useLocation();

  useEffect(() => {
    fetchAuctions();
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

    if (oracleNumber.trim()) {
      setLoading(true);
      try {
        const response = await fetch(`http://localhost:5000/api/assets/oracle/${oracleNumber}`);
        if (response.ok) {
          const data = await response.json();
          setFormData(prev => ({
            ...prev,
            assetType: data.asset_type || '',
            brandName: data.brand_name || '',
            modelName: data.model_name || '',
            serialNumber: data.serial_number || ''
          }));
        } else {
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
        setLoading(false);
      }
    } else {
      setFormData(prev => ({
        ...prev,
        assetType: '',
        brandName: '',
        modelName: '',
        serialNumber: ''
      }));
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
      auction.asset_type?.toLowerCase().includes(search) ||
      auction.model_name?.toLowerCase().includes(search) ||
      auction.serial_number?.toLowerCase().includes(search) ||
      auction.price?.toString().includes(search);

    const matchesDate = dateFilter ? new Date(auction.auction_date).toISOString().slice(0, 10) === dateFilter : true;

    return matchesSearch && matchesDate;
  });

  // Download CSV helper function
  const downloadCSV = (includeButtons) => {
    const headers = ['Oracle Asset Number', 'Type', 'Model', 'Brand', 'Serial Number', 'Price (PKR)', 'Auction Date'];
    const rows = filteredAuctions.map(auction => [
      auction.oracle_number || '-',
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch('http://localhost:5000/api/auctions', {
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
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      setMessage('An error occurred while saving auction details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auction-page">
      <div className="auction-header">
        <h2>Auction Management</h2>
      </div>
      <div className="auction-content">
        <form className="auction-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="oracleNumber">Oracle Number</label>
            <input
              type="text"
              id="oracleNumber"
              name="oracleNumber"
              value={formData.oracleNumber}
              onChange={handleOracleNumberChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="assetType">Asset Type</label>
              <input
                type="text"
                id="assetType"
                name="assetType"
                value={formData.assetType}
                readOnly
              />
            </div>
            <div className="form-group">
              <label htmlFor="brandName">Asset Brand</label>
              <input
                type="text"
                id="brandName"
                name="brandName"
                value={formData.brandName}
                readOnly
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="modelName">Asset Model</label>
              <input
                type="text"
                id="modelName"
                name="modelName"
                value={formData.modelName}
                readOnly
              />
            </div>
            <div className="form-group">
              <label htmlFor="serialNumber">Serial Number</label>
              <input
                type="text"
                id="serialNumber"
                name="serialNumber"
                value={formData.serialNumber}
                readOnly
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="price">Price (PKR)</label>
              <input
                type="number"
                id="price"
                name="price"
                value={formData.price}
                onChange={handleInputChange}
                required
                min="0"
                step="0.01"
              />
            </div>
            <div className="form-group">
              <label htmlFor="auctionDate">Auction Date</label>
              <input
                type="date"
                id="auctionDate"
                name="auctionDate"
                value={formData.auctionDate}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? 'Saving...' : 'Submit'}
          </button>

          {message && <p className="message">{message}</p>}
        </form>

        <div className="auction-table-container">
          <h3>Auctions</h3>
          {loadingAuctions ? (
            <p>Loading auctions...</p>
          ) : auctions.length === 0 ? (
            <p>No auctions found.</p>
          ) : (
            <>
              <div className="asset-table-wrapper">
                <table className="asset-table">
                  <thead>
                    <tr>
                      <th>Oracle Asset Number</th>
                      <th>Type</th>
                      <th>Model</th>
                      <th>Brand</th>
                      <th>Serial Number</th>
                      <th>Price (PKR)</th>
                      <th>Auction Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auctions.length === 0 ? (
                      <tr><td colSpan="7" style={{ textAlign: 'center' }}>No auctions found.</td></tr>
                    ) : (
                      auctions.map(auction => (
                        <tr key={auction.id}>
                          <td>{auction.oracle_number || '-'}</td>
                          <td>{auction.asset_type || '-'}</td>
                          <td>{auction.model_name || '-'}</td>
                          <td>{auction.brand_name || '-'}</td>
                          <td>{auction.serial_number || '-'}</td>
                          <td>{auction.price}</td>
                          <td>{new Date(auction.auction_date).toLocaleDateString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                <button className="view-all-btn" onClick={() => setShowModal(true)}>View All</button>
              </div>
            </>
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <button className="modal-close-btn" onClick={() => setShowModal(false)}>×</button>
              <h3>All Auction Details</h3>

              {/* Search and filter section */}
              <div className="search-filter-section" style={{ marginBottom: '1rem' }}>
                <input
                  type="text"
                  placeholder="Search by Oracle Number, Type, Model, Serial Number, Price"
                  value={searchTerm}
                  onChange={handleSearchChange}
                  style={{ marginRight: '1rem', padding: '0.5rem', width: '60%' }}
                />
                <input
                  type="date"
                  value={dateFilter}
                  onChange={handleDateFilterChange}
                  style={{ padding: '0.5rem' }}
                />
              </div>

              {/* Download buttons */}
              <div style={{ marginBottom: '1rem' }}>
                <button onClick={() => downloadCSV(true)} style={{ marginRight: '1rem' }}>
                  Download With Button
                </button>
                <button onClick={() => downloadCSV(false)}>
                  Download Without Button
                </button>
              </div>

              <div className="asset-table-wrapper">
                <table className="asset-table">
                  <thead>
                    <tr>
                      <th>Oracle Asset Number</th>
                      <th>Type</th>
                      <th>Model</th>
                      <th>Brand</th>
                      <th>Serial Number</th>
                      <th>Price (PKR)</th>
                      <th>Auction Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAuctions.length === 0 ? (
                      <tr><td colSpan="7" style={{ textAlign: 'center' }}>No auctions found.</td></tr>
                    ) : (
                      filteredAuctions.map(auction => (
                        <tr key={auction.id}>
                          <td>{auction.oracle_number || '-'}</td>
                          <td>{auction.asset_type || '-'}</td>
                          <td>{auction.model_name || '-'}</td>
                          <td>{auction.brand_name || '-'}</td>
                          <td>{auction.serial_number || '-'}</td>
                          <td>{auction.price}</td>
                          <td>{new Date(auction.auction_date).toLocaleDateString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Auction;
