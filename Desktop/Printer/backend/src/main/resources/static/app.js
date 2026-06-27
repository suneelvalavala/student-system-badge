// ==========================================
// APPLICATION STATE
// ==========================================
const state = {
  activeView: 'split', // 'split', 'customer', 'shop'
  shop: {
    id: 'suneel-xerox',
    name: 'Suneel Xerox',
    address: 'Sector 4, Main Road, Counter A',
    priceBw: 2.00,
    priceColor: 10.00,
    discountDuplex: 0.50,
    minOrder: 5.00,
    isOpen: true
  },
  orders: [],
  selectedOrderId: null,
  activeFilter: 'all',
  customer: {
    selectedShopId: 'suneel-xerox',
    selectedFile: null, // { name, size, type, rawFile, pageCount }
    copies: 1,
    printColor: 'bw', // 'bw' or 'color'
    isDuplex: false,
    pages: '',
    totalCost: 0.00,
    activeOrder: null, // Currently submitted order tracking
    paymentMethod: 'upi',
    upiId: '',
    cardNum: '',
    cardExpiry: '',
    cardCvv: ''
  }
};

const API_BASE = "http://localhost:8080/api";

// Initialize app and connect to Spring Boot
async function initApp() {
  // Try loading settings and orders from Spring Boot API
  await refreshData();
  
  // Set up polling for mock real-time syncing
  setInterval(refreshData, 3000);
  
  // Initialize drag & drop triggers
  initDragAndDrop();
}

async function refreshData() {
  try {
    // 1. Fetch settings
    const settingsRes = await fetch(`${API_BASE}/shop`);
    if (settingsRes.ok) {
      state.shop = await settingsRes.json();
    }
    
    // 2. Fetch orders
    const ordersRes = await fetch(`${API_BASE}/orders`);
    if (ordersRes.ok) {
      const serverOrders = await ordersRes.json();
      
      // Determine if a new order arrived to trigger alert sound
      const oldSubmittedCount = state.orders.filter(o => o.status === 'submitted').length;
      const newSubmittedCount = serverOrders.filter(o => o.status === 'submitted').length;
      
      state.orders = serverOrders;
      
      if (newSubmittedCount > oldSubmittedCount) {
        playNotificationSound();
      }
      
      // Keep active tracking order in sync
      if (state.customer.activeOrder) {
        const matching = serverOrders.find(o => o.id === state.customer.activeOrder.id);
        if (matching) {
          state.customer.activeOrder = matching;
          updateCustomerStatusTimeline(matching);
        }
      }
    }
  } catch (e) {
    console.warn("Backend API unreachable. Ensure Spring Boot is running at port 8080.", e);
  }
  
  // Re-render UI views
  renderAll();
}

// ==========================================
// VIEW SWITCHER (SANDBOX LEVEL)
// ==========================================
function switchView(view) {
  state.activeView = view;
  const root = document.getElementById('sandbox-root');
  root.className = 'sandbox-container ' + view;
  
  // Update button active state
  document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
  document.getElementById(`btn-${view}`).classList.add('active');
}

// ==========================================
// AUDIO NOTIFICATION GENERATOR
// ==========================================
function playNotificationSound() {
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
}

// ==========================================
// CUSTOMER MOBILE LOGIC
// ==========================================

function renderNearbyShops() {
  const container = document.getElementById('customer-shop-list');
  container.innerHTML = `
    <div class="shop-card-item" onclick="selectShop('${state.shop.id}')">
      <div class="shop-card-info">
        <h4>${state.shop.name}</h4>
        <p>${state.shop.address} • B/W: ₹${state.shop.priceBw.toFixed(2)}/pg • Color: ₹${state.shop.priceColor.toFixed(2)}/pg</p>
      </div>
      <svg class="chevron-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
    </div>
  `;
}

function selectShop(shopId) {
  const scanner = document.querySelector('.scanner-camera');
  scanner.style.boxShadow = '0 0 40px #10b981';
  scanner.style.borderColor = '#10b981';
  
  setTimeout(() => {
    scanner.style.boxShadow = '';
    scanner.style.borderColor = '';
    
    state.customer.selectedShopId = shopId;
    document.getElementById('active-shop-title').innerText = state.shop.name;
    goToScreen('configure');
  }, 600);
}

function goToScreen(screenId) {
  document.querySelectorAll('.phone-content .app-screen').forEach(scr => {
    if (scr.classList.contains('active')) {
      scr.classList.remove('active');
      scr.classList.add('prev');
    } else {
      scr.classList.remove('prev');
    }
  });
  
  const target = document.getElementById(`screen-${screenId}`);
  target.classList.add('active');
  target.classList.remove('prev');
}

// File Drag & Drop
function initDragAndDrop() {
  const dropArea = document.getElementById('drop-area');
  
  ['dragenter', 'dragover'].forEach(eventName => {
    dropArea.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropArea.style.borderColor = '#6366f1';
      dropArea.style.background = 'rgba(99, 102, 241, 0.05)';
    }, false);
  });
  
  ['dragleave', 'drop'].forEach(eventName => {
    dropArea.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropArea.style.borderColor = '';
      dropArea.style.background = '';
    }, false);
  });

  dropArea.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) {
      processSelectedFile(files[0]);
    }
  });
}

function handleFileSelect(e) {
  const files = e.target.files;
  if (files.length > 0) {
    processSelectedFile(files[0]);
  }
}

function processSelectedFile(file) {
  const isPdf = file.type === 'application/pdf';
  const isImage = file.type.startsWith('image/');
  
  if (!isPdf && !isImage) {
    alert("Please upload a PDF or an Image file.");
    return;
  }
  
  const fileSizeStr = formatBytes(file.size);
  
  let pageCount = 1;
  if (isPdf) {
    pageCount = Math.max(1, Math.floor(file.size / (1024 * 100)));
    if (pageCount > 50) pageCount = 15;
  }

  state.customer.selectedFile = {
    name: file.name,
    size: fileSizeStr,
    type: file.type,
    rawFile: file,
    pageCount: pageCount
  };
  
  // Display file card
  document.getElementById('file-card').style.display = 'flex';
  document.getElementById('drop-area').style.display = 'none';
  document.getElementById('file-name-text').innerText = file.name;
  document.getElementById('file-size-text').innerText = `${fileSizeStr} • ${pageCount} page${pageCount > 1 ? 's' : ''}`;
  
  // Enable forms
  const optionsSection = document.getElementById('print-options-section');
  optionsSection.style.opacity = '1';
  optionsSection.style.pointerEvents = 'auto';
  
  document.getElementById('opt-pages').value = `1-${pageCount}`;
  
  calculateTotalCost();
}

function removeSelectedFile() {
  state.customer.selectedFile = null;
  document.getElementById('file-card').style.display = 'none';
  document.getElementById('drop-area').style.display = 'flex';
  document.getElementById('file-input').value = '';
  
  const optionsSection = document.getElementById('print-options-section');
  optionsSection.style.opacity = '0.5';
  optionsSection.style.pointerEvents = 'none';
  
  document.getElementById('cost-summary-card').style.display = 'none';
}

function changeCopies(amount) {
  const copiesInput = document.getElementById('opt-copies');
  let currentVal = parseInt(copiesInput.value);
  currentVal = Math.max(1, currentVal + amount);
  copiesInput.value = currentVal;
  state.customer.copies = currentVal;
  calculateTotalCost();
}

function setPrintColor(color) {
  state.customer.printColor = color;
  document.getElementById('seg-bw').classList.toggle('active', color === 'bw');
  document.getElementById('seg-color').classList.toggle('active', color === 'color');
  calculateTotalCost();
}

function setLayoutDuplex(isDuplex) {
  state.customer.isDuplex = isDuplex;
  document.getElementById('seg-single').classList.toggle('active', !isDuplex);
  document.getElementById('seg-double').classList.toggle('active', isDuplex);
  calculateTotalCost();
}

function parsePageRange(rangeStr, totalPages) {
  if (!rangeStr || rangeStr.trim().toLowerCase() === 'all') {
    return totalPages;
  }
  
  let pagesCount = 0;
  const parts = rangeStr.split(',');
  
  for (let part of parts) {
    part = part.trim();
    if (part.includes('-')) {
      const limits = part.split('-');
      const start = parseInt(limits[0]);
      const end = parseInt(limits[1]);
      if (!isNaN(start) && !isNaN(end) && start <= end) {
        pagesCount += (Math.min(end, totalPages) - Math.max(1, start) + 1);
      }
    } else {
      const page = parseInt(part);
      if (!isNaN(page) && page >= 1 && page <= totalPages) {
        pagesCount += 1;
      }
    }
  }
  
  return pagesCount > 0 ? pagesCount : totalPages;
}

function calculateTotalCost() {
  if (!state.customer.selectedFile) return;
  
  const copies = state.customer.copies;
  const isColor = state.customer.printColor === 'color';
  const isDuplex = state.customer.isDuplex;
  const pageRangeVal = document.getElementById('opt-pages').value;
  
  const totalFilePages = state.customer.selectedFile.pageCount;
  const selectedPagesCount = parsePageRange(pageRangeVal, totalFilePages);
  
  const baseRate = isColor ? state.shop.priceColor : state.shop.priceBw;
  let duplexDiscount = isDuplex ? state.shop.discountDuplex : 0.00;
  
  let totalCost = Math.max(0, (baseRate - duplexDiscount) * selectedPagesCount) * copies;
  
  if (totalCost < state.shop.minOrder && totalCost > 0) {
    totalCost = state.shop.minOrder;
  }
  
  state.customer.totalCost = totalCost;
  
  // Summary calculations UI
  document.getElementById('cost-summary-card').style.display = 'block';
  document.getElementById('lbl-unit-calc').innerText = `${selectedPagesCount} page${selectedPagesCount > 1 ? 's' : ''} × ${copies} cop${copies > 1 ? 'ies' : 'y'} (${isColor ? 'Color' : 'B/W'})`;
  document.getElementById('val-unit-cost').innerText = `₹${(baseRate * selectedPagesCount * copies).toFixed(2)}`;
  
  const discountRow = document.getElementById('duplex-discount-row');
  if (isDuplex && duplexDiscount > 0) {
    discountRow.style.display = 'flex';
    document.getElementById('val-discount-cost').innerText = `-₹${(duplexDiscount * selectedPagesCount * copies).toFixed(2)}`;
  } else {
    discountRow.style.display = 'none';
  }
  
  document.getElementById('val-total-cost').innerText = `₹${totalCost.toFixed(2)}`;
}

async function processDirectPrintSubmit() {
  const btn = document.getElementById('btn-send-print');
  const spinner = document.getElementById('send-btn-spinner');
  
  if (btn) btn.disabled = true;
  if (spinner) spinner.style.display = 'inline-block';
  
  try {
    const formData = new FormData();
    formData.append("file", state.customer.selectedFile.rawFile);
    formData.append("customerName", `Customer #${Math.floor(1000 + Math.random() * 9000)}`);
    formData.append("copies", state.customer.copies);
    formData.append("printColor", state.customer.printColor);
    formData.append("isDuplex", state.customer.isDuplex);
    formData.append("pagesText", document.getElementById('opt-pages').value || "All");
    formData.append("paymentMethod", "direct");
    
    const response = await fetch(`${API_BASE}/orders`, {
      method: "POST",
      body: formData
    });
    
    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }
    
    const order = await response.json();
    state.customer.activeOrder = order;
    
    // Refresh backend state
    await refreshData();
    
    if (btn) btn.disabled = false;
    if (spinner) spinner.style.display = 'none';
    
    document.getElementById('lbl-status-order-id').innerText = `Order ID: #${order.id}`;
    updateCustomerStatusTimeline(order);
    goToScreen('status');
  } catch (error) {
    console.error("Order failed to upload", error);
    alert("Connection error: Spring Boot API is not reachable.");
    if (btn) btn.disabled = false;
    if (spinner) spinner.style.display = 'none';
  }
}

function setPaymentMethod(method) {
  state.customer.paymentMethod = method;
  document.getElementById('pm-upi').classList.toggle('active', method === 'upi');
  document.getElementById('pm-card').classList.toggle('active', method === 'card');
  document.getElementById('form-upi').classList.toggle('active', method === 'upi');
  document.getElementById('form-card').classList.toggle('active', method === 'card');
}

async function processMockPayment() {
  // Validate details
  if (state.customer.paymentMethod === 'upi') {
    const upiVal = document.getElementById('upi-id').value.trim();
    if (!upiVal || !upiVal.includes('@')) {
      alert('Please enter a valid UPI ID.');
      return;
    }
    state.customer.upiId = upiVal;
  } else {
    const cardNum = document.getElementById('card-num').value.trim();
    const expiry = document.getElementById('card-expiry').value.trim();
    const cvv = document.getElementById('card-cvv').value.trim();
    if (cardNum.length < 15 || expiry.length < 5 || cvv.length < 3) {
      alert('Please enter card details correctly.');
      return;
    }
  }
  
  // Show authorization spinner
  const payBtnLabel = document.getElementById('pay-btn-label');
  const spinner = document.getElementById('pay-btn-spinner');
  payBtnLabel.innerText = "Authorizing...";
  spinner.style.display = "inline-block";
  document.querySelector('.confirm-pay-btn').disabled = true;
  
  try {
    // Pack parameters into a Multipart Request for the Spring Boot API
    const formData = new FormData();
    formData.append("file", state.customer.selectedFile.rawFile);
    formData.append("customerName", `Customer #${Math.floor(1000 + Math.random() * 9000)}`);
    formData.append("copies", state.customer.copies);
    formData.append("printColor", state.customer.printColor);
    formData.append("isDuplex", state.customer.isDuplex);
    formData.append("pagesText", document.getElementById('opt-pages').value || "All");
    formData.append("paymentMethod", state.customer.paymentMethod);
    
    const response = await fetch(`${API_BASE}/orders`, {
      method: "POST",
      body: formData
    });
    
    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }
    
    const createdOrder = await response.json();
    state.customer.activeOrder = createdOrder;
    
    // Refresh backend state
    await refreshData();
    
    // UI clean loaders
    payBtnLabel.innerText = "Confirm Payment";
    spinner.style.display = "none";
    document.querySelector('.confirm-pay-btn').disabled = false;
    
    document.getElementById('lbl-status-order-id').innerText = `Order ID: #${createdOrder.id}`;
    updateCustomerStatusTimeline(createdOrder);
    
    goToScreen('status');
  } catch (error) {
    console.error("Payment submission failed", error);
    alert("Server error: Could not complete transaction. Make sure Spring Boot is running.");
    payBtnLabel.innerText = "Confirm Payment";
    spinner.style.display = "none";
    document.querySelector('.confirm-pay-btn').disabled = false;
  }
}

function updateCustomerStatusTimeline(order) {
  const steps = ['submitted', 'accepted', 'printing', 'ready', 'completed'];
  const activeIdx = steps.indexOf(order.status);
  
  steps.forEach((step, idx) => {
    const el = document.getElementById(`step-${step}`);
    el.className = 'timeline-step';
    
    if (idx < activeIdx) {
      el.classList.add('active');
      el.querySelector('.step-icon').innerText = '✓';
    } else if (idx === activeIdx) {
      el.classList.add('current');
      el.querySelector('.step-icon').innerText = idx + 1;
    } else {
      el.querySelector('.step-icon').innerText = idx + 1;
    }
  });
}

function resetCustomerFlow() {
  removeSelectedFile();
  state.customer.copies = 1;
  document.getElementById('opt-copies').value = 1;
  
  setPrintColor('bw');
  setLayoutDuplex(false);
  
  document.getElementById('opt-pages').value = '';
  document.getElementById('upi-id').value = '';
  document.getElementById('card-num').value = '';
  document.getElementById('card-expiry').value = '';
  document.getElementById('card-cvv').value = '';
  
  state.customer.activeOrder = null;
  goToScreen('scan');
}

// ==========================================
// MERCHANT SHIELD / SHOP OWNER LOGIC
// ==========================================

function switchShopTab(tabId) {
  document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => item.classList.remove('active'));
  document.querySelectorAll('.shop-main .tab-content').forEach(content => content.classList.remove('active'));
  
  let navBtnId = 'nav-dash';
  if (tabId === 'queue') navBtnId = 'nav-queue';
  else if (tabId === 'qrcode') navBtnId = 'nav-qr';
  else if (tabId === 'settings') navBtnId = 'nav-settings';
  
  document.getElementById(navBtnId).classList.add('active');
  document.getElementById(`tab-${tabId}`).classList.add('active');
}

async function toggleShopOpen(e) {
  state.shop.open = e.target.checked;
  await saveShopSettingsToServer();
}

function renderShopDashboard() {
  const pendingOrders = state.orders.filter(o => o.status === 'submitted');
  const activeOrders = state.orders.filter(o => o.status === 'printing');
  const completedOrders = state.orders.filter(o => o.status === 'completed');
  
  const todayRevenueVal = completedOrders.reduce((sum, o) => sum + o.totalCost, 0);
  
  document.getElementById('stat-revenue').innerText = `₹${todayRevenueVal.toFixed(2)}`;
  document.getElementById('stat-pending').innerText = pendingOrders.length;
  document.getElementById('stat-printing').innerText = activeOrders.length;
  document.getElementById('stat-completed').innerText = completedOrders.length;

  const badgeEl = document.getElementById('pending-badge-count');
  if (pendingOrders.length > 0) {
    badgeEl.style.display = 'block';
    badgeEl.innerText = pendingOrders.length;
  } else {
    badgeEl.style.display = 'none';
  }

  // Dashboard table
  const tbody = document.getElementById('recent-orders-tbody');
  const sortedOrders = [...state.orders].sort((a,b) => b.timestamp.localeCompare(a.timestamp));
  const recentOrders = sortedOrders.slice(0, 5);
  
  if (recentOrders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-state">No orders received yet. Try printing a document from the customer phone mockup on the left!</td>
      </tr>
    `;
    return;
  }
  
  tbody.innerHTML = recentOrders.map(order => `
    <tr>
      <td><strong>#${order.id}</strong></td>
      <td>
        <span class="card-filename" style="max-width: 150px; display: inline-block;">${order.fileName}</span>
      </td>
      <td>${order.pageCount}</td>
      <td>${order.copies}</td>
      <td>${order.printColor.toUpperCase()}</td>
      <td><strong>₹${order.totalCost.toFixed(2)}</strong></td>
      <td><span class="badge-pill ${order.status}">${order.status.toUpperCase()}</span></td>
      <td>
        <button class="table-btn" onclick="selectOrderFromTable('${order.id}')">Manage</button>
      </td>
    </tr>
  `).join('');

  let bwPagesCount = 0;
  let colorPagesCount = 0;
  state.orders.forEach(o => {
    if (o.status === 'completed') {
      const pgCount = parsePageRange(o.pagesText, o.pageCount) * o.copies;
      if (o.printColor === 'bw') bwPagesCount += pgCount;
      else colorPagesCount += pgCount;
    }
  });

  document.getElementById('analytics-bw-count').innerText = `${bwPagesCount} page${bwPagesCount !== 1 ? 's' : ''}`;
  document.getElementById('analytics-color-count').innerText = `${colorPagesCount} page${colorPagesCount !== 1 ? 's' : ''}`;
  
  const bars = document.querySelectorAll('.mock-chart .bar');
  if (bars.length >= 5) {
    bars[0].style.height = `${Math.min(100, 15 + pendingOrders.length * 15)}%`;
    bars[1].style.height = `${Math.min(100, 30 + activeOrders.length * 20)}%`;
    bars[2].style.height = `${Math.min(100, 50 + completedOrders.length * 10)}%`;
    bars[3].style.height = `${Math.min(100, 20 + todayRevenueVal * 0.1)}%`;
    bars[4].style.height = `${Math.min(100, 60 + state.orders.length * 8)}%`;
  }
}

function selectOrderFromTable(orderId) {
  state.selectedOrderId = orderId;
  switchShopTab('queue');
  renderShopQueue();
}

function filterQueue(filter) {
  state.activeFilter = filter;
  document.querySelectorAll('.filter-tabs .filter-tab').forEach(t => t.classList.remove('active'));
  
  let targetId = 'ft-all';
  if (filter === 'submitted') targetId = 'ft-new';
  else if (filter === 'printing') targetId = 'ft-printing';
  else if (filter === 'ready') targetId = 'ft-ready';
  else if (filter === 'completed') targetId = 'ft-completed';
  
  document.getElementById(targetId).classList.add('active');
  renderShopQueue();
}

function renderShopQueue() {
  const container = document.getElementById('queue-list-container');
  
  document.getElementById('count-new').innerText = state.orders.filter(o => o.status === 'submitted').length;
  document.getElementById('count-printing').innerText = state.orders.filter(o => o.status === 'printing').length;
  document.getElementById('count-ready').innerText = state.orders.filter(o => o.status === 'ready').length;
  
  let filtered = state.orders;
  if (state.activeFilter !== 'all') {
    filtered = state.orders.filter(o => o.status === state.activeFilter);
  }
  
  filtered.sort((a, b) => {
    if (a.status === 'submitted' && b.status !== 'submitted') return -1;
    if (b.status === 'submitted' && a.status !== 'submitted') return 1;
    return b.timestamp.localeCompare(a.timestamp);
  });
  
  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state">No orders match this status filter.</div>`;
    renderQueueDetails(null);
    return;
  }
  
  container.innerHTML = filtered.map(order => {
    const isSelected = order.id === state.selectedOrderId;
    return `
      <div class="order-card-item ${isSelected ? 'selected' : ''}" onclick="selectOrder('${order.id}')">
        <div class="card-top-row">
          <h4>#${order.id}</h4>
          <span class="badge-pill ${order.status}">${order.status.toUpperCase()}</span>
        </div>
        <div class="card-mid-row">
          <div class="card-file-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>
          <span class="card-filename">${order.fileName}</span>
        </div>
        <div class="card-bottom-row">
          <span>Customer: ${order.customerName.replace('Customer #', '')}</span>
          <span class="card-price">₹${order.totalCost.toFixed(2)}</span>
        </div>
      </div>
    `;
  }).join('');
  
  const isSelectedValid = filtered.some(o => o.id === state.selectedOrderId);
  if (!state.selectedOrderId || !isSelectedValid) {
    selectOrder(filtered[0].id);
  } else {
    selectOrder(state.selectedOrderId);
  }
}

function selectOrder(orderId) {
  state.selectedOrderId = orderId;
  
  document.querySelectorAll('.queue-list .order-card-item').forEach(item => {
    item.classList.remove('selected');
  });
  
  const clickedOrder = state.orders.find(o => o.id === orderId);
  renderQueueDetails(clickedOrder);
}

function renderQueueDetails(order) {
  const emptyPane = document.querySelector('.queue-detail-pane .detail-empty');
  const contentPane = document.getElementById('detail-card-content');
  
  if (!order) {
    emptyPane.style.display = 'flex';
    contentPane.style.display = 'none';
    return;
  }
  
  emptyPane.style.display = 'none';
  contentPane.style.display = 'flex';
  
  document.getElementById('det-order-id').innerText = `#${order.id}`;
  
  const statusBadge = document.getElementById('det-status');
  statusBadge.innerText = order.status.toUpperCase();
  statusBadge.className = `status-badge badge-pill ${order.status}`;
  
  document.getElementById('det-customer').innerText = `${order.customerName} • Payment: ${order.paymentMethod.toUpperCase()}`;
  document.getElementById('det-amount').innerText = `₹${order.totalCost.toFixed(2)}`;
  document.getElementById('det-filename').innerText = `${order.fileName} (${order.pageCount} pg${order.pageCount > 1 ? 's' : ''})`;
  
  document.getElementById('det-opt-type').innerText = order.printColor === 'bw' ? 'Black & White' : 'Color';
  document.getElementById('det-opt-copies').innerText = `${order.copies} Cop${order.copies > 1 ? 'ies' : 'y'}`;
  document.getElementById('det-opt-pages').innerText = `Range: ${order.pagesText}`;
  document.getElementById('det-opt-layout').innerText = order.isDuplex ? 'Double Sided (Duplex)' : 'Single Sided';
  
  // Document Preview Rendering - Real PDF file stream loading!
  const previewBody = document.getElementById('document-preview-body');
  
  if (order.filePath) {
    // If it is a real file stored on server, stream it!
    const fileUrl = `${API_BASE}/orders/${order.id}/file`;
    
    if (order.fileType && order.fileType.startsWith('image/')) {
      previewBody.innerHTML = `
        <div style="background-image: url('${fileUrl}'); background-size: contain; background-repeat: no-repeat; background-position: center; width: 100%; height: 100%; box-shadow: 0 4px 12px rgba(0,0,0,0.5);"></div>
      `;
    } else {
      // PDF representation
      previewBody.innerHTML = `
        <div class="simulated-pdf-page">
          <div class="pdf-header-sim" style="background-color: #3b82f6; width: 80px;"></div>
          <div class="pdf-line-sim" style="margin-top: 15px;"></div>
          <div class="pdf-line-sim"></div>
          <div class="pdf-line-sim width-70"></div>
          <div style="border: 1px dashed #cbd5e1; height: 60px; margin: 10px 0; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 0.6rem; color: #94a3b8; font-weight: bold; background: #f8fafc; text-align: center; padding: 4px;">
            ${order.fileName.substring(0, 20)}...
          </div>
          <div class="pdf-line-sim"></div>
          <div class="pdf-line-sim width-70"></div>
          <div class="pdf-footer-sim">Page 1 of ${order.pageCount}</div>
        </div>
      `;
    }
  } else {
    // Fallback static seed orders
    previewBody.innerHTML = `
      <div class="simulated-pdf-page">
        <div class="pdf-header-sim" style="background-color: #8b5cf6; width: 70px;"></div>
        <div style="font-size: 0.55rem; color: #334155; line-height: 1.5; font-family: monospace; overflow: hidden; margin-top: 10px; flex: 1;">
          ${order.simulatedContent.replace(/\n/g, '<br>')}
        </div>
        <div class="pdf-footer-sim">Page 1 of ${order.pageCount}</div>
      </div>
    `;
  }

  // Manage Action buttons
  const actionsPanel = document.getElementById('detail-actions-panel');
  actionsPanel.innerHTML = '';
  
  if (order.status === 'submitted') {
    actionsPanel.innerHTML = `
      <button class="action-btn accept" onclick="updateOrderStatus('${order.id}', 'accepted')">
        ✓ Accept Order
      </button>
      <button class="action-btn reject" onclick="updateOrderStatus('${order.id}', 'rejected')">
        ✕ Reject
      </button>
    `;
  } else if (order.status === 'accepted') {
    actionsPanel.innerHTML = `
      <button class="action-btn print" onclick="updateOrderStatus('${order.id}', 'printing')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:16px;height:16px;"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
        Send to Printer
      </button>
    `;
  } else if (order.status === 'printing') {
    actionsPanel.innerHTML = `
      <button class="action-btn ready" onclick="updateOrderStatus('${order.id}', 'ready')">
        ✦ Mark Ready for Pickup
      </button>
    `;
  } else if (order.status === 'ready') {
    actionsPanel.innerHTML = `
      <button class="action-btn complete" onclick="updateOrderStatus('${order.id}', 'completed')">
        ✓ Deliver Order (Complete)
      </button>
    `;
  } else if (order.status === 'completed') {
    actionsPanel.innerHTML = `
      <p style="color: var(--success-color); font-size: 0.85rem; font-weight: 600; text-align: center; width: 100%;">
        ✓ Order delivered and archived successfully.
      </p>
    `;
  } else if (order.status === 'rejected') {
    actionsPanel.innerHTML = `
      <p style="color: var(--danger-color); font-size: 0.85rem; font-weight: 600; text-align: center; width: 100%;">
        ✕ Order rejected.
      </p>
    `;
  }
}

async function updateOrderStatus(orderId, newStatus) {
  try {
    const response = await fetch(`${API_BASE}/orders/${orderId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ status: newStatus })
    });
    
    if (response.ok) {
      const updated = await response.json();
      const idx = state.orders.findIndex(o => o.id === orderId);
      if (idx !== -1) {
        state.orders[idx] = updated;
      }
      
      // Update details
      renderQueueDetails(updated);
      
      // Refresh timeline on customer side if tracking
      if (state.customer.activeOrder && state.customer.activeOrder.id === orderId) {
        state.customer.activeOrder = updated;
        updateCustomerStatusTimeline(updated);
      }
      
      await refreshData();
    }
  } catch (error) {
    console.error("Failed to update status on server", error);
  }
}

async function saveShopSettingsToServer() {
  try {
    const response = await fetch(`${API_BASE}/shop`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(state.shop)
    });
    
    if (response.ok) {
      state.shop = await response.json();
      calculateTotalCost();
      renderAll();
    }
  } catch (error) {
    console.error("Failed to save shop settings to server", error);
  }
}

async function saveShopSettings() {
  const shopNameVal = document.getElementById('set-shop-name').value.trim();
  const addressVal = document.getElementById('set-shop-address').value.trim();
  const priceBwVal = parseFloat(document.getElementById('set-price-bw').value);
  const priceColorVal = parseFloat(document.getElementById('set-price-color').value);
  const discountDuplexVal = parseFloat(document.getElementById('set-discount-duplex').value);
  const minOrderVal = parseFloat(document.getElementById('set-min-order').value);
  
  if (!shopNameVal || isNaN(priceBwVal) || isNaN(priceColorVal) || isNaN(discountDuplexVal)) {
    alert("Please verify all fields are filled out correctly.");
    return;
  }
  
  state.shop.name = shopNameVal;
  state.shop.address = addressVal;
  state.shop.priceBw = priceBwVal;
  state.shop.priceColor = priceColorVal;
  state.shop.discountDuplex = discountDuplexVal;
  state.shop.minOrder = minOrderVal;
  
  await saveShopSettingsToServer();
  
  document.getElementById('sidebar-shop-name').innerText = shopNameVal;
  document.getElementById('qr-shop-header-title').innerText = shopNameVal;
  
  alert("Settings saved successfully!");
  switchShopTab('dashboard');
}

// ==========================================
// UTILITY HELPERS
// ==========================================
function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function renderAll() {
  renderNearbyShops();
  renderShopDashboard();
  renderShopQueue();
  
  document.getElementById('shop-open-checkbox').checked = state.shop.open;
  document.getElementById('sidebar-shop-name').innerText = state.shop.name;
  document.getElementById('qr-shop-header-title').innerText = state.shop.name;
  
  // Set settings form fields if active setting page is not focused
  if (document.activeElement?.id && ['set-shop-name', 'set-shop-address', 'set-price-bw', 'set-price-color', 'set-discount-duplex', 'set-min-order'].includes(document.activeElement.id)) {
    // Avoid resetting input while typing
  } else {
    document.getElementById('set-shop-name').value = state.shop.name;
    document.getElementById('set-shop-address').value = state.shop.address;
    document.getElementById('set-price-bw').value = state.shop.priceBw;
    document.getElementById('set-price-color').value = state.shop.priceColor;
    document.getElementById('set-discount-duplex').value = state.shop.discountDuplex;
    document.getElementById('set-min-order').value = state.shop.minOrder;
  }
}

window.addEventListener('DOMContentLoaded', initApp);
