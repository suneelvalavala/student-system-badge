import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { 
  LayoutDashboard, 
  IndianRupee, 
  Printer, 
  Clock, 
  FileText, 
  Settings, 
  QrCode, 
  ClipboardList, 
  CheckCircle2, 
  AlertTriangle, 
  Play, 
  Check, 
  Trash2, 
  Edit3, 
  Plus, 
  Search, 
  FileCheck, 
  HelpCircle, 
  Download,
  AlertCircle
} from 'lucide-react';

const API_BASE = "http://localhost:8080/api";

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [shopSettings, setShopSettings] = useState({
    id: 'suneel-xerox',
    name: 'Suneel Xerox',
    address: 'Sector 4, Main Road, Counter A',
    priceBw: 2.00,
    priceColor: 10.00,
    discountDuplex: 0.50,
    minOrder: 5.00,
    open: true
  });

  // Selected Item States
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedServiceId, setSelectedServiceId] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  // Search & Filter States
  const [orderFilter, setOrderFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [serviceSearch, setServiceSearch] = useState('');

  // Modals & Form States
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [showEditServiceModal, setShowEditServiceModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printReceiptJob, setPrintReceiptJob] = useState(null);

  // Form Field States - Service
  const [serviceForm, setServiceForm] = useState({
    customerName: '',
    customerPhone: '',
    printerModel: '',
    issueDescription: '',
    notes: '',
    estimatedCost: 350,
    status: 'received'
  });

  // Form Field States - Print Template Client Order
  const [printOrderForm, setPrintOrderForm] = useState({
    customerName: 'Counter Customer',
    copies: 1,
    printColor: 'bw',
    isDuplex: false,
    pagesText: 'all',
    paymentMethod: 'cash'
  });

  // Settings Edit States
  const [settingsForm, setSettingsForm] = useState({ ...shopSettings });

  // Refs for tracking previous state counts to play sound alerts
  const prevSubmittedCount = useRef(0);
  const prevServiceCount = useRef(0);

  // Sound generator
  const playNotificationSound = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const playTone = (freq, startTime, duration) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.15, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration);
      };
      const now = audioCtx.currentTime;
      playTone(523.25, now, 0.15); // C5
      playTone(783.99, now + 0.12, 0.35); // G5
    } catch (e) {
      console.warn("Audio Context playback blocked or unsupported.", e);
    }
  };

  // Sync Data polling
  const syncData = async () => {
    try {
      // 1. Fetch settings
      const settingsRes = await fetch(`${API_BASE}/shop`);
      if (settingsRes.ok) {
        const data = await settingsRes.json();
        setShopSettings(data);
      }
      
      // 2. Fetch orders
      const ordersRes = await fetch(`${API_BASE}/orders`);
      if (ordersRes.ok) {
        const data = await ordersRes.json();
        setOrders(data);
        
        // Sound check for print orders
        const newSubmittedCount = data.filter(o => o.status === 'submitted').length;
        if (newSubmittedCount > prevSubmittedCount.current) {
          playNotificationSound();
        }
        prevSubmittedCount.current = newSubmittedCount;
      }

      // 3. Fetch services
      const serviceRes = await fetch(`${API_BASE}/services`);
      if (serviceRes.ok) {
        const data = await serviceRes.json();
        setServices(data);

        // Sound check for printer repairs
        const newServiceCount = data.filter(s => s.status === 'received').length;
        if (newServiceCount > prevServiceCount.current) {
          playNotificationSound();
        }
        prevServiceCount.current = newServiceCount;
      }

      // 4. Fetch templates
      const templatesRes = await fetch(`${API_BASE}/templates`);
      if (templatesRes.ok) {
        const data = await templatesRes.json();
        setTemplates(data);
      }
    } catch (e) {
      console.warn("Backend API unreachable. Ensure Spring Boot is running at port 8080.", e);
    }
  };

  useEffect(() => {
    syncData();
    const interval = setInterval(syncData, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setSettingsForm({ ...shopSettings });
  }, [shopSettings]);

  // Handle Shop Toggle Open
  const handleToggleShop = async (isOpen) => {
    try {
      const updated = { ...shopSettings, open: isOpen };
      const response = await fetch(`${API_BASE}/shop`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated)
      });
      if (response.ok) {
        const data = await response.json();
        setShopSettings(data);
      }
    } catch (error) {
      console.error("Failed to toggle shop status", error);
    }
  };

  // Save Settings Form
  const saveShopSettings = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_BASE}/shop`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingsForm)
      });
      if (response.ok) {
        const data = await response.json();
        setShopSettings(data);
        alert("Pricing rates and shop configurations updated successfully!");
        setActiveTab('dashboard');
      }
    } catch (error) {
      console.error("Failed to save settings", error);
    }
  };

  // Update Order Status
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await fetch(`${API_BASE}/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        const updated = await response.json();
        setOrders(orders.map(o => o.id === orderId ? updated : o));
      }
    } catch (error) {
      console.error("Failed to update status", error);
    }
  };

  // Submit Printer Repair Service Job
  const handleLogServiceJob = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_BASE}/services`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(serviceForm)
      });
      if (response.ok) {
        const data = await response.json();
        setServices([...services, data]);
        setSelectedServiceId(data.id);
        setShowServiceModal(false);
        setServiceForm({
          customerName: '',
          customerPhone: '',
          printerModel: '',
          issueDescription: '',
          notes: '',
          estimatedCost: 350,
          status: 'received'
        });
      }
    } catch (error) {
      console.error("Failed to create service job", error);
    }
  };

  // Update Printer Repair Service Job
  const handleUpdateServiceJob = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_BASE}/services/${serviceForm.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(serviceForm)
      });
      if (response.ok) {
        const data = await response.json();
        setServices(services.map(s => s.id === serviceForm.id ? data : s));
        setShowEditServiceModal(false);
      }
    } catch (error) {
      console.error("Failed to update service job", error);
    }
  };

  // Update Repair Job Status
  const handleUpdateServiceStatus = async (id, status) => {
    try {
      const response = await fetch(`${API_BASE}/services/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      if (response.ok) {
        const data = await response.json();
        setServices(services.map(s => s.id === id ? data : s));
      }
    } catch (error) {
      console.error("Failed to update status", error);
    }
  };

  // Delete/Archive Repair Job
  const handleDeleteServiceJob = async (id) => {
    if (!window.confirm("Are you sure you want to delete this repair job sheet?")) return;
    try {
      const response = await fetch(`${API_BASE}/services/${id}`, {
        method: "DELETE"
      });
      if (response.ok) {
        setServices(services.filter(s => s.id !== id));
        setSelectedServiceId(null);
      }
    } catch (error) {
      console.error("Failed to delete service job", error);
    }
  };

  // Print Template client order submission (Create new print order)
  const handlePrintTemplateOrder = async (e) => {
    e.preventDefault();
    if (!selectedTemplate) return;

    try {
      const formData = new FormData();
      // Generate simulated file Blob
      const blob = new Blob([selectedTemplate.simulatedContent], { type: 'text/plain' });
      formData.append('file', blob, `${selectedTemplate.name.replace(/\s+/g, '_')}.txt`);
      formData.append('customerName', printOrderForm.customerName);
      formData.append('copies', printOrderForm.copies);
      formData.append('printColor', printOrderForm.printColor);
      formData.append('isDuplex', printOrderForm.isDuplex);
      formData.append('pagesText', printOrderForm.pagesText);
      formData.append('paymentMethod', printOrderForm.paymentMethod);

      const response = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        const newOrder = await response.json();
        setOrders([newOrder, ...orders]);
        setSelectedOrderId(newOrder.id);
        setShowPrintModal(false);
        // Switch tab to order queue to view new order
        setActiveTab('queue');
        setOrderFilter('all');
        setPrintOrderForm({
          customerName: 'Counter Customer',
          copies: 1,
          printColor: 'bw',
          isDuplex: false,
          pagesText: 'all',
          paymentMethod: 'cash'
        });
      }
    } catch (error) {
      console.error("Failed to queue template print order", error);
    }
  };

  // Page range helper
  const parsePageRangeCount = (rangeStr, totalPages) => {
    if (!rangeStr || rangeStr.trim().toLowerCase() === 'all') return totalPages;
    let count = 0;
    try {
      const parts = rangeStr.split(',');
      for (let part of parts) {
        part = part.trim();
        if (part.includes('-')) {
          const limits = part.split('-');
          const start = parseInt(limits[0]);
          const end = parseInt(limits[1]);
          if (!isNaN(start) && !isNaN(end) && start <= end) {
            count += (Math.min(end, totalPages) - Math.max(1, start) + 1);
          }
        } else {
          const page = parseInt(part);
          if (!isNaN(page) && page >= 1 && page <= totalPages) {
            count += 1;
          }
        }
      }
      return count > 0 ? count : totalPages;
    } catch (e) {
      return totalPages;
    }
  };

  // Calculate stats
  const completedOrders = orders.filter(o => o.status === 'completed');
  const pendingOrders = orders.filter(o => o.status === 'submitted');
  const activeOrders = orders.filter(o => o.status === 'printing');
  const totalRevenue = completedOrders.reduce((sum, o) => sum + o.totalCost, 0);

  // Filter orders
  const filteredOrders = orders.filter(order => {
    const matchesFilter = orderFilter === 'all' || order.status === orderFilter;
    const matchesSearch = 
      order.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
      order.id.toLowerCase().includes(orderSearch.toLowerCase()) ||
      order.fileName.toLowerCase().includes(orderSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  // Filter service jobs
  const filteredServices = services.filter(job => {
    const matchesFilter = serviceFilter === 'all' || job.status === serviceFilter;
    const matchesSearch = 
      job.customerName.toLowerCase().includes(serviceSearch.toLowerCase()) ||
      job.printerModel.toLowerCase().includes(serviceSearch.toLowerCase()) ||
      job.id.toLowerCase().includes(serviceSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const selectedOrder = orders.find(o => o.id === selectedOrderId) || filteredOrders[0];
  const selectedService = services.find(s => s.id === selectedServiceId) || filteredServices[0];

  // Helper page prints counts
  let totalBwPages = 0;
  let totalColorPages = 0;
  orders.forEach(o => {
    if (o.status === 'completed') {
      const pages = parsePageRangeCount(o.pagesText, o.pageCount) * o.copies;
      if (o.printColor === 'bw') totalBwPages += pages;
      else totalColorPages += pages;
    }
  });

  return (
    <div className="app-container">
      {/* Sidebar Section */}
      <aside className="app-sidebar">
        <div className="sidebar-profile">
          <div className="profile-avatar">
            {shopSettings.name.charAt(0)}
          </div>
          <div className="profile-info">
            <h3>{shopSettings.name}</h3>
            <span className="role-badge">Owner Desk</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button 
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard />
            Dashboard
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'queue' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('queue');
              setOrderFilter('all');
            }}
          >
            <Printer />
            Order Queue
            {pendingOrders.length > 0 && (
              <span className="nav-badge-count">{pendingOrders.length}</span>
            )}
          </button>

          <button 
            className={`nav-item ${activeTab === 'servicing' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('servicing');
              setServiceFilter('all');
            }}
          >
            <ClipboardList />
            Printer Services
            {services.filter(s => s.status === 'received' || s.status === 'repairing').length > 0 && (
              <span className="nav-badge-count" style={{ background: '#3b82f6' }}>
                {services.filter(s => s.status === 'received' || s.status === 'repairing').length}
              </span>
            )}
          </button>

          <button 
            className={`nav-item ${activeTab === 'templates' ? 'active' : ''}`}
            onClick={() => setActiveTab('templates')}
          >
            <FileText />
            Documents Library
          </button>

          <button 
            className={`nav-item ${activeTab === 'qrcode' ? 'active' : ''}`}
            onClick={() => setActiveTab('qrcode')}
          >
            <QrCode />
            Counter Board QR
          </button>

          <button 
            className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <Settings />
            Pricing & Settings
          </button>
        </nav>
      </aside>

      {/* Main Panel */}
      <main className="app-main">
        {/* Top Navbar */}
        <div className="top-nav">
          <h2>
            {activeTab === 'dashboard' && "Store Dashboard"}
            {activeTab === 'queue' && "Client Print Queue"}
            {activeTab === 'servicing' && "Printer Repair & Servicing Ledger"}
            {activeTab === 'templates' && "Common Templates Locker"}
            {activeTab === 'qrcode' && "Print Counter Signage"}
            {activeTab === 'settings' && "Store Configuration Console"}
          </h2>

          <div className="shop-status-switch">
            <div className={`status-indicator ${shopSettings.open ? 'open' : ''}`}></div>
            <span className="status-text">{shopSettings.open ? "STORE ONLINE" : "STORE OFFLINE"}</span>
            <label className="switch">
              <input 
                type="checkbox" 
                checked={shopSettings.open} 
                onChange={(e) => handleToggleShop(e.target.checked)} 
              />
              <span className="slider"></span>
            </label>
          </div>
        </div>

        {/* Tab Viewport */}
        <div className="tab-viewport">
          
          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div>
              {/* Stats Block */}
              <div className="stats-grid">
                <div className="stat-card revenue">
                  <div className="stat-header">
                    <span>TODAY'S REVENUE</span>
                    <IndianRupee />
                  </div>
                  <h2 className="stat-value">₹{totalRevenue.toFixed(2)}</h2>
                  <div className="stat-meta success">
                    <span>Delivered orders collection</span>
                  </div>
                </div>

                <div className="stat-card pending">
                  <div className="stat-header">
                    <span>INCOMING JOBS</span>
                    <Clock />
                  </div>
                  <h2 className="stat-value">{pendingOrders.length}</h2>
                  <div className="stat-meta warning">
                    <span>Needs approval & action</span>
                  </div>
                </div>

                <div className="stat-card printing">
                  <div className="stat-header">
                    <span>ACTIVE PRINTING</span>
                    <Printer />
                  </div>
                  <h2 className="stat-value">{activeOrders.length}</h2>
                  <div className="stat-meta info">
                    <span>Currently executing</span>
                  </div>
                </div>

                <div className="stat-card completed">
                  <div className="stat-header">
                    <span>COMPLETED TODAY</span>
                    <CheckCircle2 />
                  </div>
                  <h2 className="stat-value">{completedOrders.length}</h2>
                  <div className="stat-meta success">
                    <span>Archived / Handed over</span>
                  </div>
                </div>
              </div>

              {/* Layout Split */}
              <div className="dashboard-layout">
                {/* Recent incoming orders */}
                <div className="dashboard-block">
                  <div className="block-header">
                    <h3>Recent Client Uploads</h3>
                    <button className="text-btn" onClick={() => { setActiveTab('queue'); setOrderFilter('all'); }}>
                      Open Queue List
                    </button>
                  </div>

                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>File Name</th>
                          <th>Pages</th>
                          <th>Copies</th>
                          <th>Print Type</th>
                          <th>Total Cost</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.length === 0 ? (
                          <tr>
                            <td colSpan="8" style={{ textAlign: 'center', color: '#94a3b8', padding: '30px' }}>
                              No orders received today yet. Counter QR is active.
                            </td>
                          </tr>
                        ) : (
                          orders.slice(0, 5).map(order => (
                            <tr key={order.id}>
                              <td><strong>#{order.id}</strong></td>
                              <td style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {order.fileName}
                              </td>
                              <td>{order.pageCount}</td>
                              <td>{order.copies}</td>
                              <td><span style={{ fontSize: '0.8rem' }}>{order.printColor.toUpperCase()} • {order.duplex ? 'DUPLEX' : 'SIMPLEX'}</span></td>
                              <td><strong>₹{order.totalCost.toFixed(2)}</strong></td>
                              <td><span className={`badge-pill ${order.status}`}>{order.status}</span></td>
                              <td>
                                <button 
                                  className="action-btn-sm"
                                  onClick={() => {
                                    setSelectedOrderId(order.id);
                                    setActiveTab('queue');
                                  }}
                                >
                                  Manage
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Dashboard right column: charts & service summary */}
                <div className="dashboard-block" style={{ display: 'flex', flexDirection: 'column' }}>
                  <div className="block-header">
                    <h3>Print Analytics</h3>
                  </div>

                  <div className="mock-chart">
                    <div className="chart-bar-container">
                      <div className="chart-bar" style={{ height: `${Math.min(100, 15 + pendingOrders.length * 15)}%` }}></div>
                      <span className="chart-label">New</span>
                    </div>
                    <div className="chart-bar-container">
                      <div className="chart-bar" style={{ height: `${Math.min(100, 20 + activeOrders.length * 20)}%`, background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)' }}></div>
                      <span className="chart-label">Printing</span>
                    </div>
                    <div className="chart-bar-container">
                      <div className="chart-bar" style={{ height: `${Math.min(100, 10 + completedOrders.length * 8)}%`, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}></div>
                      <span className="chart-label">Ready</span>
                    </div>
                    <div className="chart-bar-container">
                      <div className="chart-bar" style={{ height: `${Math.min(100, 5 + totalRevenue * 0.15)}%`, background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}></div>
                      <span className="chart-label">Revenue</span>
                    </div>
                  </div>

                  <div className="analytics-breakdown">
                    <div className="breakdown-row">
                      <span>B/W Pages Printed</span>
                      <strong>{totalBwPages} pages</strong>
                    </div>
                    <div className="breakdown-row">
                      <span>Color Pages Printed</span>
                      <strong>{totalColorPages} pages</strong>
                    </div>
                    <div className="breakdown-row" style={{ borderBottom: 'none' }}>
                      <span>Active Repair Requests</span>
                      <strong>{services.filter(s => s.status === 'received' || s.status === 'repairing').length} printer{services.filter(s => s.status === 'received' || s.status === 'repairing').length !== 1 ? 's' : ''}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ORDER QUEUE */}
          {activeTab === 'queue' && (
            <div className="split-layout">
              {/* List Pane */}
              <div className="split-list">
                <div className="list-header">
                  <div className="filter-tabs">
                    <button className={`filter-tab ${orderFilter === 'all' ? 'active' : ''}`} onClick={() => setOrderFilter('all')}>All</button>
                    <button className={`filter-tab ${orderFilter === 'submitted' ? 'active' : ''}`} onClick={() => setOrderFilter('submitted')}>
                      New {pendingOrders.length > 0 && <span className="badge">{pendingOrders.length}</span>}
                    </button>
                    <button className={`filter-tab ${orderFilter === 'printing' ? 'active' : ''}`} onClick={() => setOrderFilter('printing')}>Printing</button>
                    <button className={`filter-tab ${orderFilter === 'ready' ? 'active' : ''}`} onClick={() => setOrderFilter('ready')}>Ready</button>
                    <button className={`filter-tab ${orderFilter === 'completed' ? 'active' : ''}`} onClick={() => setOrderFilter('completed')}>Done</button>
                  </div>
                  <input 
                    type="text" 
                    className="search-input" 
                    placeholder="Search by ID or customer..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                  />
                </div>

                <div className="list-scrollable">
                  {filteredOrders.length === 0 ? (
                    <div className="detail-empty">
                      <AlertCircle />
                      <p style={{ fontSize: '0.85rem' }}>No orders match this status filter.</p>
                    </div>
                  ) : (
                    filteredOrders.map(order => {
                      const isSel = selectedOrder && selectedOrder.id === order.id;
                      return (
                        <div 
                          key={order.id} 
                          className={`queue-card-item ${isSel ? 'selected' : ''}`}
                          onClick={() => setSelectedOrderId(order.id)}
                        >
                          <div className="card-row-top">
                            <h4>#{order.id}</h4>
                            <span className={`badge-pill ${order.status}`}>{order.status}</span>
                          </div>
                          <div className="card-row-mid">
                            <FileText />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {order.fileName}
                            </span>
                          </div>
                          <div className="card-row-bottom">
                            <span>Client: {order.customerName}</span>
                            <span className="card-price">₹{order.totalCost.toFixed(2)}</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Detail Pane */}
              <div className="split-detail-pane">
                {!selectedOrder ? (
                  <div className="detail-empty">
                    <Printer />
                    <h3>No Order Selected</h3>
                    <p>Select a print order request from the ledger queue to run verification and trigger printing.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <div className="detail-pane-header">
                      <div className="detail-title-block">
                        <h3>Order #{selectedOrder.id}</h3>
                        <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                          Client: <strong>{selectedOrder.customerName}</strong> • File Type: {selectedOrder.fileType || "text/plain"}
                        </p>
                      </div>
                      <div className="detail-price">
                        ₹{selectedOrder.totalCost.toFixed(2)}
                      </div>
                    </div>

                    <div className="detail-body-grid">
                      {/* Left: Metadata specifications */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div className="detail-specs-grid">
                          <div className="spec-tile">
                            <span>Copies count</span>
                            <strong>{selectedOrder.copies} copy(ies)</strong>
                          </div>
                          <div className="spec-tile">
                            <span>Ink Tone</span>
                            <strong>{selectedOrder.printColor === 'bw' ? 'Black & White' : 'High Color'}</strong>
                          </div>
                          <div className="spec-tile">
                            <span>Page range requested</span>
                            <strong>Pages: {selectedOrder.pagesText}</strong>
                          </div>
                          <div className="spec-tile">
                            <span>Double-Sided (Duplex)</span>
                            <strong>{selectedOrder.duplex ? "Duplex (Double)" : "Simplex (Single)"}</strong>
                          </div>
                          <div className="spec-tile">
                            <span>Payment method</span>
                            <strong>{selectedOrder.paymentMethod.toUpperCase()}</strong>
                          </div>
                          <div className="spec-tile">
                            <span>File size</span>
                            <strong>{selectedOrder.fileSize || "N/A"}</strong>
                          </div>
                        </div>

                        <div className="spec-tile" style={{ flexGrow: 1, justifyContent: 'flex-start' }}>
                          <span>Status Path</span>
                          <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <CheckCircle2 style={{ color: '#10b981', width: '16px', height: '16px' }} />
                              <span style={{ fontSize: '0.8rem', color: '#f8fafc' }}>
                                File received successfully
                              </span>
                            </div>
                            {selectedOrder.status !== 'rejected' ? (
                              <>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <div style={{ 
                                    width: '16px', 
                                    height: '16px', 
                                    borderRadius: '50%', 
                                    border: '2px solid',
                                    borderColor: ['accepted', 'printing', 'ready', 'completed'].includes(selectedOrder.status) ? '#10b981' : '#94a3b8',
                                    background: ['accepted', 'printing', 'ready', 'completed'].includes(selectedOrder.status) ? '#10b981' : 'transparent',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                                  }}>
                                    {['accepted', 'printing', 'ready', 'completed'].includes(selectedOrder.status) && <Check style={{ width: '10px', height: '10px', color: 'white' }} />}
                                  </div>
                                  <span style={{ fontSize: '0.8rem', color: ['accepted', 'printing', 'ready', 'completed'].includes(selectedOrder.status) ? '#f8fafc' : '#94a3b8' }}>
                                    Accepted for production
                                  </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <div style={{ 
                                    width: '16px', 
                                    height: '16px', 
                                    borderRadius: '50%', 
                                    border: '2px solid',
                                    borderColor: ['printing', 'ready', 'completed'].includes(selectedOrder.status) ? '#10b981' : '#94a3b8',
                                    background: ['printing', 'ready', 'completed'].includes(selectedOrder.status) ? '#10b981' : 'transparent',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                                  }}>
                                    {['printing', 'ready', 'completed'].includes(selectedOrder.status) && <Check style={{ width: '10px', height: '10px', color: 'white' }} />}
                                  </div>
                                  <span style={{ fontSize: '0.8rem', color: ['printing', 'ready', 'completed'].includes(selectedOrder.status) ? '#f8fafc' : '#94a3b8' }}>
                                    Spooling / Printing
                                  </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <div style={{ 
                                    width: '16px', 
                                    height: '16px', 
                                    borderRadius: '50%', 
                                    border: '2px solid',
                                    borderColor: ['ready', 'completed'].includes(selectedOrder.status) ? '#10b981' : '#94a3b8',
                                    background: ['ready', 'completed'].includes(selectedOrder.status) ? '#10b981' : 'transparent',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                                  }}>
                                    {['ready', 'completed'].includes(selectedOrder.status) && <Check style={{ width: '10px', height: '10px', color: 'white' }} />}
                                  </div>
                                  <span style={{ fontSize: '0.8rem', color: ['ready', 'completed'].includes(selectedOrder.status) ? '#f8fafc' : '#94a3b8' }}>
                                    Ready at counter
                                  </span>
                                </div>
                              </>
                            ) : (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <AlertTriangle style={{ color: '#ef4444', width: '16px', height: '16px' }} />
                                <span style={{ fontSize: '0.8rem', color: '#ef4444', fontWeight: 600 }}>
                                  Order Rejected
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Simulated Preview / Download */}
                      <div className="preview-card">
                        <div className="preview-card-header">
                          <h4>Document Verification View</h4>
                          {selectedOrder.filePath && (
                            <a 
                              href={`${API_BASE}/orders/${selectedOrder.id}/file`} 
                              target="_blank" 
                              rel="noreferrer"
                              className="action-btn-sm" 
                              style={{ display: 'flex', alignItems: 'center', gap: '6px', textDecoration: 'none' }}
                            >
                              <Download style={{ width: '14px', height: '14px' }} />
                              Download File
                            </a>
                          )}
                        </div>

                        <div className="preview-card-body">
                          {selectedOrder.filePath && selectedOrder.fileType?.startsWith('image/') ? (
                            <img 
                              src={`${API_BASE}/orders/${selectedOrder.id}/file`} 
                              alt="preview" 
                              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: '8px' }}
                            />
                          ) : (
                            <div className="simulated-page">
                              <div className="page-line header"></div>
                              <div className="page-line"></div>
                              <div className="page-line"></div>
                              <div className="page-line short"></div>
                              <div className="page-simulated-content">
                                {selectedOrder.simulatedContent || "DOCUMENT TEXT CONTENT PREVIEW NOT AVAILABLE"}
                              </div>
                              <div className="page-number">Page 1 of {selectedOrder.pageCount}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Bottom: Status modification buttons */}
                    <div className="action-block">
                      <div className="action-btn-row">
                        {selectedOrder.status === 'submitted' && (
                          <>
                            <button 
                              className="action-btn accept"
                              onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'accepted')}
                            >
                              <Check />
                              Accept Print Job
                            </button>
                            <button 
                              className="action-btn reject"
                              onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'rejected')}
                            >
                              ✕ Reject Order
                            </button>
                          </>
                        )}

                        {selectedOrder.status === 'accepted' && (
                          <button 
                            className="action-btn print"
                            onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'printing')}
                          >
                            <Printer />
                            Send to Desktop Printer Spool
                          </button>
                        )}

                        {selectedOrder.status === 'printing' && (
                          <button 
                            className="action-btn ready"
                            onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'ready')}
                          >
                            <Check />
                            Mark Ready for Counter Pickup
                          </button>
                        )}

                        {selectedOrder.status === 'ready' && (
                          <button 
                            className="action-btn complete"
                            onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'completed')}
                          >
                            <CheckCircle2 />
                            Mark Order Delivered & Paid
                          </button>
                        )}

                        {selectedOrder.status === 'completed' && (
                          <p style={{ color: '#10b981', fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px', width: '100%', justifyContent: 'center' }}>
                            <CheckCircle2 /> This print order has been delivered and archived.
                          </p>
                        )}

                        {selectedOrder.status === 'rejected' && (
                          <p style={{ color: '#ef4444', fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px', width: '100%', justifyContent: 'center' }}>
                            ✕ This print order was rejected.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: PRINTER REPAIR LEDGER */}
          {activeTab === 'servicing' && (
            <div className="split-layout">
              {/* List Column */}
              <div className="split-list">
                <div className="list-header">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Service Requests</h3>
                    <button 
                      className="action-btn-sm" 
                      style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#3b82f6' }}
                      onClick={() => setShowServiceModal(true)}
                    >
                      <Plus style={{ width: '14px', height: '14px' }} /> Log Job
                    </button>
                  </div>
                  <div className="filter-tabs">
                    <button className={`filter-tab ${serviceFilter === 'all' ? 'active' : ''}`} onClick={() => setServiceFilter('all')}>All</button>
                    <button className={`filter-tab ${serviceFilter === 'received' ? 'active' : ''}`} onClick={() => setServiceFilter('received')}>New</button>
                    <button className={`filter-tab ${serviceFilter === 'repairing' ? 'active' : ''}`} onClick={() => setServiceFilter('repairing')}>Active</button>
                    <button className={`filter-tab ${serviceFilter === 'ready' ? 'active' : ''}`} onClick={() => setServiceFilter('ready')}>Ready</button>
                    <button className={`filter-tab ${serviceFilter === 'delivered' ? 'active' : ''}`} onClick={() => setServiceFilter('delivered')}>Done</button>
                  </div>
                  <input 
                    type="text" 
                    className="search-input" 
                    placeholder="Search model, customer..."
                    value={serviceSearch}
                    onChange={(e) => setServiceSearch(e.target.value)}
                  />
                </div>

                <div className="list-scrollable">
                  {filteredServices.length === 0 ? (
                    <div className="detail-empty">
                      <AlertCircle />
                      <p style={{ fontSize: '0.85rem' }}>No service sheets logged.</p>
                    </div>
                  ) : (
                    filteredServices.map(job => {
                      const isSel = selectedService && selectedService.id === job.id;
                      return (
                        <div 
                          key={job.id} 
                          className={`queue-card-item ${isSel ? 'selected' : ''}`}
                          onClick={() => setSelectedServiceId(job.id)}
                        >
                          <div className="card-row-top">
                            <h4>{job.id}</h4>
                            <span className={`badge-pill ${job.status}`}>{job.status}</span>
                          </div>
                          <div className="card-row-mid">
                            <ClipboardList />
                            <span style={{ fontWeight: 600 }}>{job.printerModel}</span>
                          </div>
                          <div className="card-row-bottom">
                            <span>Client: {job.customerName}</span>
                            <span className="card-price">₹{job.estimatedCost.toFixed(2)}</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Detail Column */}
              <div className="split-detail-pane">
                {!selectedService ? (
                  <div className="detail-empty">
                    <ClipboardList />
                    <h3>No Servicing Job Selected</h3>
                    <p>Select a diagnostic sheet to update notes, record repair statuses, or print service counter invoices.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    {/* Invoice visual print template container */}
                    <div id="receipt-printable-container" className="receipt-printable" style={{ color: '#0f172a' }}>
                      <div className="receipt-header">
                        <div>
                          <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>{shopSettings.name}</h3>
                          <p style={{ fontSize: '0.75rem', color: '#475569' }}>{shopSettings.address}</p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#2563eb' }}>PRINTER SERVICE RECEIPT</h4>
                          <p style={{ fontSize: '0.75rem', color: '#475569' }}>Sheet ID: {selectedService.id}</p>
                        </div>
                      </div>

                      <div className="form-group-row" style={{ gridTemplateColumns: '1.2fr 0.8fr', gap: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', marginBottom: '16px' }}>
                        <div>
                          <p style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.02em' }}>Customer Info</p>
                          <strong style={{ fontSize: '0.9rem' }}>{selectedService.customerName}</strong>
                          <p style={{ fontSize: '0.8rem', color: '#334155' }}>Tel: {selectedService.customerPhone}</p>
                        </div>
                        <div>
                          <p style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.02em' }}>Ticket Info</p>
                          <p style={{ fontSize: '0.8rem', color: '#334155' }}>Date Logged: {selectedService.timestamp}</p>
                          <p style={{ fontSize: '0.8rem', color: '#334155' }}>Status: <strong style={{ textTransform: 'uppercase' }}>{selectedService.status}</strong></p>
                        </div>
                      </div>

                      <div style={{ marginBottom: '16px' }}>
                        <p style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.02em', marginBottom: '4px' }}>Asset Details</p>
                        <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>{selectedService.printerModel}</strong>
                        <p style={{ fontSize: '0.8rem', color: '#334155', marginTop: '4px' }}><strong>Issue:</strong> {selectedService.issueDescription}</p>
                      </div>

                      <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                        <p style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Technician Diagnostic Notes Log</p>
                        <p style={{ fontSize: '0.8rem', color: '#334155', marginTop: '4px', whiteSpace: 'pre-wrap' }}>
                          {selectedService.notes || "No custom logs entered."}
                        </p>
                      </div>

                      <div className="receipt-row total">
                        <span>Total Estimated Cost</span>
                        <span>₹{selectedService.estimatedCost.toFixed(2)}</span>
                      </div>

                      <div className="receipt-footer">
                        <p>Thank you for choosing {shopSettings.name}!</p>
                        <p style={{ marginTop: '2px' }}>This document acts as your repair claim ticket.</p>
                      </div>
                    </div>

                    {/* Action buttons (invisible on print) */}
                    <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }} className="no-print">
                      <button 
                        className="action-btn-sm" 
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#3b82f6' }}
                        onClick={() => {
                          window.print();
                        }}
                      >
                        <Printer style={{ width: '14px', height: '14px' }} />
                        Print Claim Receipt
                      </button>

                      <button 
                        className="action-btn-sm" 
                        style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                        onClick={() => {
                          setServiceForm(selectedService);
                          setShowEditServiceModal(true);
                        }}
                      >
                        <Edit3 style={{ width: '14px', height: '14px' }} />
                        Edit Specifications
                      </button>

                      {selectedService.status === 'received' && (
                        <button 
                          className="action-btn-sm" 
                          style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', borderColor: 'rgba(139, 92, 246, 0.2)' }}
                          onClick={() => handleUpdateServiceStatus(selectedService.id, 'repairing')}
                        >
                          <Play style={{ width: '14px', height: '14px' }} /> Start Repair
                        </button>
                      )}

                      {selectedService.status === 'repairing' && (
                        <button 
                          className="action-btn-sm" 
                          style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.2)' }}
                          onClick={() => handleUpdateServiceStatus(selectedService.id, 'ready')}
                        >
                          <Check style={{ width: '14px', height: '14px' }} /> Repair Done
                        </button>
                      )}

                      {selectedService.status === 'ready' && (
                        <button 
                          className="action-btn-sm" 
                          style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.2)' }}
                          onClick={() => handleUpdateServiceStatus(selectedService.id, 'delivered')}
                        >
                          <CheckCircle2 style={{ width: '14px', height: '14px' }} /> Deliver to Client
                        </button>
                      )}

                      <button 
                        className="action-btn-sm" 
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)', marginLeft: 'auto' }}
                        onClick={() => handleDeleteServiceJob(selectedService.id)}
                      >
                        <Trash2 style={{ width: '14px', height: '14px' }} /> Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: TEMPLATES LIBRARY */}
          {activeTab === 'templates' && (
            <div>
              <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '24px' }}>
                Quickly print standard documents, forms, and templates hosted directly in the shop. Selecting a document lets you instantly queue a client order without scanning counter uploads.
              </p>
              
              <div className="templates-grid">
                {templates.map(tmpl => (
                  <div key={tmpl.id} className="template-card">
                    <span className="template-badge">{tmpl.category}</span>
                    <h4>{tmpl.name}</h4>
                    <p className="template-desc">
                      {tmpl.simulatedContent ? tmpl.simulatedContent.substring(0, 100) + "..." : "No preview text available."}
                    </p>
                    <div className="template-meta-row">
                      <span>Length: {tmpl.pageCount} page(s)</span>
                      <span>Est. Size: {tmpl.fileSize}</span>
                    </div>

                    <button 
                      className="action-btn accept" 
                      style={{ marginTop: 'auto', padding: '10px', fontSize: '0.85rem' }}
                      onClick={() => {
                        setSelectedTemplate(tmpl);
                        setShowPrintModal(true);
                      }}
                    >
                      <Printer style={{ width: '16px', height: '16px' }} /> Print for Client
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: COUNTER QR CODE */}
          {activeTab === 'qrcode' && (
            <div className="qr-container">
              <div className="qr-printable-board" style={{ border: '2px solid #e2e8f0' }}>
                <div className="qr-shop-header">
                  <h2>{shopSettings.name}</h2>
                  <p>SCAN TO PRINT INSTANTLY</p>
                </div>
                
                <div className="qr-code-wrapper">
                  {/* Custom desk sign SVG QR */}
                  <svg viewBox="0 0 100 100" className="shop-qr-svg">
                    <rect x="0" y="0" width="25" height="25" fill="#0f172a" />
                    <rect x="3" y="3" width="19" height="19" fill="white" />
                    <rect x="7" y="7" width="11" height="11" fill="#0f172a" />
                    
                    <rect x="75" y="0" width="25" height="25" fill="#0f172a" />
                    <rect x="78" y="3" width="19" height="19" fill="white" />
                    <rect x="82" y="7" width="11" height="11" fill="#0f172a" />
                    
                    <rect x="0" y="75" width="25" height="25" fill="#0f172a" />
                    <rect x="3" y="78" width="19" height="19" fill="white" />
                    <rect x="7" y="82" width="11" height="11" fill="#0f172a" />

                    <rect x="35" y="5" width="5" height="15" fill="#0f172a" />
                    <rect x="45" y="0" width="10" height="5" fill="#0f172a" />
                    <rect x="60" y="10" width="5" height="5" fill="#0f172a" />
                    
                    <rect x="10" y="35" width="15" height="5" fill="#0f172a" />
                    <rect x="0" y="45" width="5" height="10" fill="#0f172a" />
                    <rect x="20" y="50" width="5" height="15" fill="#0f172a" />

                    <rect x="35" y="35" width="30" height="30" fill="#0f172a" />
                    <rect x="40" y="40" width="20" height="20" fill="white" />
                    <rect x="48" y="48" width="4" height="4" fill="#0f172a" />

                    <rect x="75" y="35" width="10" height="5" fill="#0f172a" />
                    <rect x="90" y="45" width="5" height="15" fill="#0f172a" />
                    <rect x="80" y="60" width="15" height="5" fill="#0f172a" />

                    <rect x="35" y="75" width="15" height="5" fill="#0f172a" />
                    <rect x="45" y="85" width="5" height="10" fill="#0f172a" />
                    <rect x="60" y="90" width="15" height="5" fill="#0f172a" />
                    
                    <rect x="75" y="75" width="5" height="5" fill="#0f172a" />
                    <rect x="85" y="85" width="10" height="10" fill="#0f172a" />
                  </svg>
                </div>

                <div className="qr-shop-footer">
                  <span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
                    Access code: suneel-xerox
                  </span>
                  <p style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '6px' }}>
                    Place this counter QR on your front desk so customers can directly upload PDFs.
                  </p>
                  <button 
                    className="action-btn-sm" 
                    style={{ background: '#0f172a', color: 'white', marginTop: '16px', width: '100%' }}
                    onClick={() => window.print()}
                  >
                    Print Shop Board
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: SHOP SETTINGS */}
          {activeTab === 'settings' && (
            <div className="dashboard-block" style={{ maxWidth: '800px', margin: '0 auto' }}>
              <div className="block-header">
                <h3>Price Rates & Shop Configuration</h3>
              </div>

              <form onSubmit={saveShopSettings} className="settings-form">
                <div className="form-group-row">
                  <div className="form-group">
                    <label>Shop Name</label>
                    <input 
                      type="text" 
                      value={settingsForm.name} 
                      onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Shop Address Details</label>
                    <input 
                      type="text" 
                      value={settingsForm.address} 
                      onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-group-row">
                  <div className="form-group">
                    <label>B/W Print Rate per Page (₹)</label>
                    <input 
                      type="number" 
                      step="0.1"
                      value={settingsForm.priceBw} 
                      onChange={(e) => setSettingsForm({ ...settingsForm, priceBw: parseFloat(e.target.value) })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Color Print Rate per Page (₹)</label>
                    <input 
                      type="number" 
                      step="0.1"
                      value={settingsForm.priceColor} 
                      onChange={(e) => setSettingsForm({ ...settingsForm, priceColor: parseFloat(e.target.value) })}
                      required
                    />
                  </div>
                </div>

                <div className="form-group-row">
                  <div className="form-group">
                    <label>Double-Sided (Duplex) Discount per page (₹)</label>
                    <input 
                      type="number" 
                      step="0.05"
                      value={settingsForm.discountDuplex} 
                      onChange={(e) => setSettingsForm({ ...settingsForm, discountDuplex: parseFloat(e.target.value) })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Minimum Order Constraint (₹)</label>
                    <input 
                      type="number" 
                      step="1"
                      value={settingsForm.minOrder} 
                      onChange={(e) => setSettingsForm({ ...settingsForm, minOrder: parseFloat(e.target.value) })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
                  <button type="submit" className="form-btn">
                    Save Shop configurations
                  </button>
                </div>
              </form>
            </div>
          )}

        </div>
      </main>

      {/* MODAL 1: LOG NEW SERVICE REPAIR */}
      {showServiceModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Log Printer Repair Request</h3>
              <button className="close-btn" onClick={() => setShowServiceModal(false)}>✕</button>
            </div>

            <form onSubmit={handleLogServiceJob}>
              <div className="form-group">
                <label>Customer Name</label>
                <input 
                  type="text" 
                  value={serviceForm.customerName}
                  onChange={(e) => setServiceForm({ ...serviceForm, customerName: e.target.value })}
                  placeholder="e.g. Ramesh Kumar"
                  required
                />
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label>Customer Phone Number</label>
                  <input 
                    type="tel" 
                    value={serviceForm.customerPhone}
                    onChange={(e) => setServiceForm({ ...serviceForm, customerPhone: e.target.value })}
                    placeholder="10-digit mobile"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Printer Model / Asset Name</label>
                  <input 
                    type="text" 
                    value={serviceForm.printerModel}
                    onChange={(e) => setServiceForm({ ...serviceForm, printerModel: e.target.value })}
                    placeholder="e.g. Epson L3150"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Issue Description</label>
                <textarea 
                  value={serviceForm.issueDescription}
                  onChange={(e) => setServiceForm({ ...serviceForm, issueDescription: e.target.value })}
                  placeholder="Describe paper jam, ink leaks, motherboard faults, etc."
                  rows="3"
                  required
                />
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label>Estimated Charge (₹)</label>
                  <input 
                    type="number" 
                    value={serviceForm.estimatedCost}
                    onChange={(e) => setServiceForm({ ...serviceForm, estimatedCost: parseFloat(e.target.value) })}
                    min="0"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Initial Diagnostic Notes</label>
                  <input 
                    type="text" 
                    value={serviceForm.notes}
                    onChange={(e) => setServiceForm({ ...serviceForm, notes: e.target.value })}
                    placeholder="Initial technical diagnostic"
                  />
                </div>
              </div>

              <button type="submit" className="form-btn" style={{ width: '100%', marginTop: '10px' }}>
                Submit Repair Ticket
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT SERVICE REPAIR DETAILS */}
      {showEditServiceModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Edit Ticket specifications</h3>
              <button className="close-btn" onClick={() => setShowEditServiceModal(false)}>✕</button>
            </div>

            <form onSubmit={handleUpdateServiceJob}>
              <div className="form-group">
                <label>Customer Name</label>
                <input 
                  type="text" 
                  value={serviceForm.customerName}
                  onChange={(e) => setServiceForm({ ...serviceForm, customerName: e.target.value })}
                  required
                />
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label>Customer Phone Number</label>
                  <input 
                    type="tel" 
                    value={serviceForm.customerPhone}
                    onChange={(e) => setServiceForm({ ...serviceForm, customerPhone: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Printer Model</label>
                  <input 
                    type="text" 
                    value={serviceForm.printerModel}
                    onChange={(e) => setServiceForm({ ...serviceForm, printerModel: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Issue Description</label>
                <textarea 
                  value={serviceForm.issueDescription}
                  onChange={(e) => setServiceForm({ ...serviceForm, issueDescription: e.target.value })}
                  rows="2"
                  required
                />
              </div>

              <div className="form-group">
                <label>Technician Service Notes log</label>
                <textarea 
                  value={serviceForm.notes}
                  onChange={(e) => setServiceForm({ ...serviceForm, notes: e.target.value })}
                  rows="3"
                  placeholder="Update repair progress details, spare parts used, etc."
                />
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label>Estimated Charge (₹)</label>
                  <input 
                    type="number" 
                    value={serviceForm.estimatedCost}
                    onChange={(e) => setServiceForm({ ...serviceForm, estimatedCost: parseFloat(e.target.value) })}
                    min="0"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Ticket Status</label>
                  <select 
                    value={serviceForm.status}
                    onChange={(e) => setServiceForm({ ...serviceForm, status: e.target.value })}
                  >
                    <option value="received">Received (New)</option>
                    <option value="diagnostic">Diagnostic Phase</option>
                    <option value="repairing">In Repair</option>
                    <option value="ready">Ready for pickup</option>
                    <option value="delivered">Delivered & Closed</option>
                  </select>
                </div>
              </div>

              <button type="submit" className="form-btn" style={{ width: '100%', marginTop: '10px' }}>
                Save specifications changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: QUICK PRINT FROM SHOP TEMPLATE */}
      {showPrintModal && selectedTemplate && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Print Template: {selectedTemplate.name}</h3>
              <button className="close-btn" onClick={() => setShowPrintModal(false)}>✕</button>
            </div>

            <form onSubmit={handlePrintTemplateOrder}>
              <div className="form-group">
                <label>Client Name / Label</label>
                <input 
                  type="text" 
                  value={printOrderForm.customerName}
                  onChange={(e) => setPrintOrderForm({ ...printOrderForm, customerName: e.target.value })}
                  placeholder="Enter customer reference"
                  required
                />
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label>Copies Count</label>
                  <input 
                    type="number" 
                    value={printOrderForm.copies}
                    onChange={(e) => setPrintOrderForm({ ...printOrderForm, copies: parseInt(e.target.value) })}
                    min="1"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Ink Tone</label>
                  <select 
                    value={printOrderForm.printColor}
                    onChange={(e) => setPrintOrderForm({ ...printOrderForm, printColor: e.target.value })}
                  >
                    <option value="bw">Black & White (₹{shopSettings.priceBw.toFixed(2)})</option>
                    <option value="color">Full Color (₹{shopSettings.priceColor.toFixed(2)})</option>
                  </select>
                </div>
              </div>

              <div className="form-group-row">
                <div className="form-group">
                  <label>Double-Sided Layout</label>
                  <select 
                    value={printOrderForm.isDuplex ? "true" : "false"}
                    onChange={(e) => setPrintOrderForm({ ...printOrderForm, isDuplex: e.target.value === "true" })}
                  >
                    <option value="false">Single Sided (Simplex)</option>
                    <option value="true">Double Sided (Duplex - ₹{shopSettings.discountDuplex.toFixed(2)} discount)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Payment Method</label>
                  <select 
                    value={printOrderForm.paymentMethod}
                    onChange={(e) => setPrintOrderForm({ ...printOrderForm, paymentMethod: e.target.value })}
                  >
                    <option value="cash">Counter Cash</option>
                    <option value="upi">UPI Digital Scan</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Pages Range Choice</label>
                <input 
                  type="text" 
                  value={printOrderForm.pagesText}
                  onChange={(e) => setPrintOrderForm({ ...printOrderForm, pagesText: e.target.value })}
                  placeholder="e.g. all, 1-2, 1,3"
                  required
                />
              </div>

              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color)', marginBottom: '20px' }}>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <strong>Simulated Cost Estimate:</strong> ₹
                  {Math.max(
                    shopSettings.minOrder,
                    (
                      ((printOrderForm.printColor === 'bw' ? shopSettings.priceBw : shopSettings.priceColor) - 
                      (printOrderForm.isDuplex ? shopSettings.discountDuplex : 0.0)) * 
                      parsePageRangeCount(printOrderForm.pagesText, selectedTemplate.pageCount)
                    ) * printOrderForm.copies
                  ).toFixed(2)} (Applied minimum order constraint of ₹{shopSettings.minOrder.toFixed(2)} if less)
                </p>
              </div>

              <button type="submit" className="form-btn" style={{ width: '100%' }}>
                Queue Print Order to Server
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
