let TOKEN = null;
let currentPage = 1;
let currentFlagged = 'all';
let statsInterval = null;

// ── Elements ──
const loginScreen = document.getElementById('login-screen');
const dashboard = document.getElementById('dashboard');
const pwdInput = document.getElementById('pwd-input');
const loginBtn = document.getElementById('login-btn');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');

const statTotalClicks = document.getElementById('stat-total-clicks');
const statTotalConfessions = document.getElementById('stat-total-confessions');
const statFlagged = document.getElementById('stat-flagged');
const statTodayClicks = document.getElementById('stat-today-clicks');
const statTodayConfessions = document.getElementById('stat-today-confessions');

const chartCanvas = document.getElementById('chart');
const confTableBody = document.getElementById('conf-table-body');
const filterButtons = document.querySelectorAll('.filter-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const pageInfo = document.getElementById('page-info');

// ── Login ──
loginBtn.addEventListener('click', login);
pwdInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') login();
});

function login() {
  const pwd = pwdInput.value;
  
  fetch('/api/admin/stats', { 
    headers: { 'x-admin-token': pwd } 
  })
    .then(r => {
      if (r.ok) {
        TOKEN = pwd;
        showDashboard();
        loadStats();
        loadConfessions(1, 'all');
        statsInterval = setInterval(loadStats, 30000); // Refresh stats every 30 seconds
      } else {
        loginError.textContent = 'Wrong password.';
      }
    })
    .catch(err => {
      console.error('Login error:', err);
      loginError.textContent = 'Connection error.';
    });
}

// ── Logout ──
logoutBtn.addEventListener('click', logout);

function logout() {
  TOKEN = null;
  if (statsInterval) clearInterval(statsInterval);
  showLogin();
}

function showLogin() {
  loginScreen.classList.remove('hidden');
  dashboard.classList.add('hidden');
  pwdInput.value = '';
  loginError.textContent = '';
}

function showDashboard() {
  loginScreen.classList.add('hidden');
  dashboard.classList.remove('hidden');
}

// ── Stats ──
function loadStats() {
  fetch('/api/admin/stats', { 
    headers: { 'x-admin-token': TOKEN } 
  })
    .then(r => r.json())
    .then(data => {
      statTotalClicks.textContent = data.total_clicks.toLocaleString();
      statTotalConfessions.textContent = data.total_confessions.toLocaleString();
      statFlagged.textContent = data.flagged_count.toLocaleString();
      statTodayClicks.textContent = data.today_clicks.toLocaleString();
      statTodayConfessions.textContent = data.today_confessions.toLocaleString();
      
      drawChart(data.last_7_days);
    })
    .catch(err => console.error('Stats error:', err));
}

// ── Chart (Canvas 2D API) ──
function drawChart(days) {
  const ctx = chartCanvas.getContext('2d');
  const width = chartCanvas.width;
  const height = chartCanvas.height;
  
  ctx.clearRect(0, 0, width, height);
  
  if (!days || days.length === 0) {
    ctx.fillStyle = '#8b949e';
    ctx.font = '14px Share Tech Mono';
    ctx.textAlign = 'center';
    ctx.fillText('No data available', width / 2, height / 2);
    return;
  }
  // Calculate chart dimensions
  const padding = 40;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const barWidth = chartWidth / days.length / 2.5;
  const gap = barWidth / 2;
  
  const maxClicks = Math.max(...days.map(d => d.clicks || 0), 1);
  const maxConfessions = Math.max(...days.map(d => d.confessions || 0), 1);
  const maxValue = Math.max(maxClicks, maxConfessions);
  
  // Draw axes
  ctx.strokeStyle = '#21262d';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, height - padding);
  ctx.lineTo(width - padding, height - padding);
  ctx.stroke();
  
  // Draw bars
  days.forEach((day, i) => {
    const x = padding + (i * (barWidth * 2 + gap)) + barWidth / 2;
    
    // Clicks bar (purple)
    const clicksHeight = (day.clicks / maxValue) * chartHeight;
    ctx.fillStyle = '#7c6af7';
    ctx.fillRect(x - barWidth, height - padding - clicksHeight, barWidth, clicksHeight);
    
    // Clicks value
    ctx.fillStyle = '#e6edf3';
    ctx.font = '10px Share Tech Mono';
    ctx.textAlign = 'center';
    if (day.clicks > 0) {
      ctx.fillText(day.clicks, x - barWidth / 2, height - padding - clicksHeight - 5);
    }
    
    // Confessions bar (pink)
    const confHeight = (day.confessions / maxValue) * chartHeight;
    ctx.fillStyle = '#f778ba';
    ctx.fillRect(x, height - padding - confHeight, barWidth, confHeight);
    
    // Confessions value
    ctx.fillStyle = '#e6edf3';
    if (day.confessions > 0) {
      ctx.fillText(day.confessions, x + barWidth / 2, height - padding - confHeight - 5);
    }
    
    // Date label
    ctx.fillStyle = '#8b949e';
    ctx.font = '10px Share Tech Mono';
    const date = new Date(day.date);
    const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    ctx.fillText(label, x + barWidth / 2, height - padding + 15);
  });
  
  // Legend
  ctx.fillStyle = '#7c6af7';
  ctx.fillRect(padding, 10, 15, 15);
  ctx.fillStyle = '#e6edf3';
  ctx.textAlign = 'left';
  ctx.fillText('Clicks', padding + 20, 22);
  
  ctx.fillStyle = '#f778ba';
  ctx.fillRect(padding + 80, 10, 15, 15);
  ctx.fillStyle = '#e6edf3';
  ctx.fillText('Confessions', padding + 100, 22);
}

// ── Confessions ──
filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFlagged = btn.dataset.flagged;
    loadConfessions(1, currentFlagged);
  });
});

// Previous page
prevBtn.addEventListener('click', () => {
  if (currentPage > 1) loadConfessions(currentPage - 1, currentFlagged);
});

// Next page
nextBtn.addEventListener('click', () => {
  loadConfessions(currentPage + 1, currentFlagged);
});

// Load confessions
function loadConfessions(page, flagged) {
  currentPage = page;
  currentFlagged = flagged;
  
  let url = `/api/admin/confessions?page=${page}`;
  if (flagged !== 'all') {
    url += `&flagged=${flagged}`;
  }
  
  fetch(url, { 
    headers: { 'x-admin-token': TOKEN } 
  })
    .then(r => r.json())
    .then(data => {
      renderTable(data.confessions);
      renderPagination(data.page, data.pages);
    })
    .catch(err => console.error('Confessions error:', err));
}

// Render confessions table
function renderTable(confessions) {
  confTableBody.innerHTML = '';
  
  confessions.forEach(conf => {
    const row = document.createElement('tr');
    
    const contentCell = document.createElement('td');
    const contentDiv = document.createElement('div');
    contentDiv.className = 'conf-content';
    contentDiv.textContent = conf.content;
    contentCell.appendChild(contentDiv);
    
    const dateCell = document.createElement('td');
    const date = new Date(conf.created_at);
    dateCell.textContent = date.toLocaleString();
    
    const flagCell = document.createElement('td');
    const flagBtn = document.createElement('button');
    flagBtn.className = 'flag-btn' + (conf.flagged ? ' flagged' : '');
    flagBtn.textContent = conf.flagged ? 'UNFLAG' : 'FLAG';
    flagBtn.addEventListener('click', () => flagConfession(conf.id));
    flagCell.appendChild(flagBtn);
    
    const deleteCell = document.createElement('td');
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'DELETE';
    deleteBtn.addEventListener('click', () => deleteConfession(conf.id));
    deleteCell.appendChild(deleteBtn);
    
    row.appendChild(contentCell);
    row.appendChild(dateCell);
    row.appendChild(flagCell);
    row.appendChild(deleteCell);
    
    confTableBody.appendChild(row);
  });
}

// Render pagination
function renderPagination(page, pages) {
  pageInfo.textContent = `Page ${page}/${pages}`;
  prevBtn.disabled = page <= 1;
  nextBtn.disabled = page >= pages;
}

// Flag confession
function flagConfession(id) {
  fetch(`/api/admin/confessions/${id}/flag`, {
    method: 'PATCH',
    headers: { 'x-admin-token': TOKEN }
  })
    .then(r => r.json())
    .then(() => loadConfessions(currentPage, currentFlagged))
    .catch(err => console.error('Flag error:', err));
}

// Delete confession
  function deleteConfession(id) {
  if (!confirm('Delete this confession?')) return;
  
  fetch(`/api/admin/confessions/${id}`, {
    method: 'DELETE',
    headers: { 'x-admin-token': TOKEN }
  })
    .then(r => r.json())
    .then(() => loadConfessions(currentPage, currentFlagged))
    .catch(err => console.error('Delete error:', err));
}
