// ==========================================
// SHOP OWNER APPLICATION STATE
// ==========================================
const state = {
  shop: {
    id: 'suneel-xerox',
    name: 'Suneel Xerox',
    address: 'Sector 4, Main Road, Counter A',
    priceBw: 2.00,
    priceColor: 10.00,
    discountDuplex: 0.50,
    minOrder: 5.00,
    open: true
  },
  orders: [],
  selectedOrderId: null,
  activeFilter: 'all'
};

const API_BASE = "http://localhost:8080/api";

// Initialize merchant dashboard
async function initApp() {
  await refreshData();
  
  // Set up periodic sync polling
  setInterval(refreshData, 3000);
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
    }
  } catch (e) {
    console.warn("Backend API unreachable. Ensure Spring Boot is running at port 8080.", e);
  }
  
  // Re-render UI views
  renderAll();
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
// PORTAL TABS SWITCHER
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
        <td colspan="8" class="empty-state">No orders received yet. Waiting for customer uploads...</td>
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
  
  const previewBody = document.getElementById('document-preview-body');
  
  if (order.filePath) {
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
      
      renderQueueDetails(updated);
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

// Helpers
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

function renderAll() {
  renderShopDashboard();
  renderShopQueue();
  
  document.getElementById('shop-open-checkbox').checked = state.shop.open !== undefined ? state.shop.open : state.shop.isOpen;
  document.getElementById('sidebar-shop-name').innerText = state.shop.name;
  document.getElementById('qr-shop-header-title').innerText = state.shop.name;
  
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
