// ==========================================
// CUSTOMER APPLICATION STATE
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
    isOpen: true
  },
  customer: {
    selectedShopId: 'suneel-xerox',
    selectedFile: null, // { name, size, type, rawFile, pageCount }
    copies: 1,
    printColor: 'bw',
    isDuplex: false,
    pages: '',
    totalCost: 0.00,
    activeOrder: null, // Track submitted order
    paymentMethod: 'upi',
    upiId: '',
    cardNum: '',
    cardExpiry: '',
    cardCvv: ''
  }
};

const API_BASE = "http://localhost:8080/api";

// Initialize customer app
async function initApp() {
  await fetchShopSettings();
  renderNearbyShops();
  initDragAndDrop();
  
  // Set up polling for order status tracking if active order exists
  setInterval(trackOrderStatus, 3000);
}

// Fetch rates from Spring Boot API
async function fetchShopSettings() {
  try {
    const response = await fetch(`${API_BASE}/shop`);
    if (response.ok) {
      state.shop = await response.json();
      document.getElementById('active-shop-title').innerText = state.shop.name;
      
      const badge = document.querySelector('.shop-status-badge');
      if (badge) {
        const isOpen = state.shop.open !== undefined ? state.shop.open : state.shop.isOpen;
        badge.innerText = isOpen ? "Open" : "Closed";
        badge.style.background = isOpen ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)";
        badge.style.color = isOpen ? "var(--success-color)" : "var(--danger-color)";
      }
    }
  } catch (e) {
    console.warn("Could not reach Spring Boot API, using local defaults.", e);
  }
}

// Track active status timeline
async function trackOrderStatus() {
  if (!state.customer.activeOrder) return;
  
  try {
    const response = await fetch(`${API_BASE}/orders/${state.customer.activeOrder.id}`);
    if (response.ok) {
      const order = await response.json();
      state.customer.activeOrder = order;
      updateCustomerStatusTimeline(order);
    }
  } catch (e) {
    console.error("Failed to fetch active order status", e);
  }
}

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

// Drag & Drop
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
  
  document.getElementById('file-card').style.display = 'flex';
  document.getElementById('drop-area').style.display = 'none';
  document.getElementById('file-name-text').innerText = file.name;
  document.getElementById('file-size-text').innerText = `${fileSizeStr} • ${pageCount} page${pageCount > 1 ? 's' : ''}`;
  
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
      throw new Error(`HTTP Error ${response.status}`);
    }
    
    const order = await response.json();
    state.customer.activeOrder = order;
    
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
  if (state.customer.paymentMethod === 'upi') {
    const upiVal = document.getElementById('upi-id').value.trim();
    if (!upiVal || !upiVal.includes('@')) {
      alert('Please enter a valid UPI ID (e.g. name@okaxis).');
      return;
    }
  } else {
    const cardNum = document.getElementById('card-num').value.trim();
    const expiry = document.getElementById('card-expiry').value.trim();
    const cvv = document.getElementById('card-cvv').value.trim();
    if (cardNum.length < 15 || expiry.length < 5 || cvv.length < 3) {
      alert('Please check all Credit Card fields.');
      return;
    }
  }
  
  const payBtnLabel = document.getElementById('pay-btn-label');
  const spinner = document.getElementById('pay-btn-spinner');
  payBtnLabel.innerText = "Authorizing...";
  spinner.style.display = "inline-block";
  document.querySelector('.confirm-pay-btn').disabled = true;
  
  try {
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
      throw new Error(`HTTP Error ${response.status}`);
    }
    
    const order = await response.json();
    state.customer.activeOrder = order;
    
    payBtnLabel.innerText = "Confirm Payment";
    spinner.style.display = "none";
    document.querySelector('.confirm-pay-btn').disabled = false;
    
    document.getElementById('lbl-status-order-id').innerText = `Order ID: #${order.id}`;
    updateCustomerStatusTimeline(order);
    goToScreen('status');
    
  } catch (error) {
    console.error("Order failed to upload", error);
    alert("Connection error: Spring Boot API is not reachable.");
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

function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

window.addEventListener('DOMContentLoaded', initApp);
