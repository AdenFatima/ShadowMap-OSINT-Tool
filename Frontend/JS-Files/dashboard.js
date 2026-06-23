/* ============================================================
   ShadowMap Dashboard — dashboard.js
   Covers: Custom Cursor, Sidebar Toggle, Calendar, Network
   Graph (Canvas), Visitor Chart (Canvas), History Table
============================================================ */

// ─── STAR CONSTELLATION CURSOR ───────────────────────────────
(function initStars() {
  const canvas = document.getElementById('starCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W, H, stars = [], mouse = { x: -999, y: -999 };
  const STAR_COUNT = 35;
  const CONNECT_DIST = 130;
  const MOUSE_RADIUS = 160;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function Star() {
    this.reset = function () {
      this.x = Math.random() * W;
      this.y = Math.random() * H;
      this.vx = (Math.random() - 0.5) * 0.35;
      this.vy = (Math.random() - 0.5) * 0.35;
      this.r = Math.random() * 1.5 + 0.5;
      this.base = Math.random() * 0.6 + 0.3; // base opacity
      this.opacity = this.base;
      this.twinkleSpeed = Math.random() * 0.02 + 0.005;
      this.twinkleDir = Math.random() > 0.5 ? 1 : -1;
    };
    this.update = function () {
      this.x += this.vx;
      this.y += this.vy;
      // Wrap around edges
      if (this.x < 0) this.x = W;
      if (this.x > W) this.x = 0;
      if (this.y < 0) this.y = H;
      if (this.y > H) this.y = 0;
      // Twinkle
      this.opacity += this.twinkleSpeed * this.twinkleDir;
      if (this.opacity >= this.base + 0.3 || this.opacity <= this.base - 0.2) this.twinkleDir *= -1;
      this.opacity = Math.max(0.05, Math.min(1, this.opacity));
      // Mouse attraction — gentle drift toward cursor
      const dx = mouse.x - this.x, dy = mouse.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < MOUSE_RADIUS) {
        const force = (MOUSE_RADIUS - dist) / MOUSE_RADIUS * 0.018;
        this.vx += dx / dist * force;
        this.vy += dy / dist * force;
      }
      // Speed cap
      const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
      if (speed > 1.2) { this.vx = (this.vx / speed) * 1.2; this.vy = (this.vy / speed) * 1.2; }
    };
    this.draw = function () {
      // Mouse proximity glow boost
      const dx = mouse.x - this.x, dy = mouse.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const glowBoost = dist < MOUSE_RADIUS ? (1 - dist / MOUSE_RADIUS) : 0;
      const r = this.r + glowBoost * 2;
      const opa = Math.min(1, this.opacity + glowBoost * 0.5);

      if (glowBoost > 0.1) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, r + 4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(114,47,55,${glowBoost * 0.3})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,200,210,${opa})`;
      ctx.fill();
    };
    this.reset();
  }

  function init() {
    resize();
    stars = Array.from({ length: STAR_COUNT }, () => new Star());
  }

  function drawLines() {
    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const dx = stars[i].x - stars[j].x;
        const dy = stars[i].y - stars[j].y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < CONNECT_DIST) {
          const alpha = (1 - d / CONNECT_DIST) * 0.35;
          ctx.beginPath();
          ctx.moveTo(stars[i].x, stars[i].y);
          ctx.lineTo(stars[j].x, stars[j].y);
          ctx.strokeStyle = `rgba(180,80,100,${alpha})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
      // Lines from star to mouse
      const mx = stars[i].x - mouse.x, my = stars[i].y - mouse.y;
      const md = Math.sqrt(mx * mx + my * my);
      if (md < MOUSE_RADIUS) {
        const alpha = (1 - md / MOUSE_RADIUS) * 0.6;
        ctx.beginPath();
        ctx.moveTo(stars[i].x, stars[i].y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.strokeStyle = `rgba(220,100,120,${alpha})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
  }

  // Mouse cursor dot
  function drawMouseDot() {
    if (mouse.x < 0) return;
    const pulse = Date.now() / 600;
    const pulseR = 4 + Math.sin(pulse) * 1.5;
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, pulseR + 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(114,47,55,0.15)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, pulseR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220,80,100,0.9)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
  }

  function animate() {
    ctx.clearRect(0, 0, W, H);
    drawLines();
    stars.forEach(s => { s.update(); s.draw(); });
    drawMouseDot();
    requestAnimationFrame(animate);
  }

  window.addEventListener('resize', resize);
  document.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  document.addEventListener('mouseleave', () => { mouse.x = -999; mouse.y = -999; });

  init();
  animate();
})();




// ─── SIDEBAR TOGGLE ──────────────────────────────────────────
function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const main = document.getElementById('mainContent');
  sb.classList.toggle('collapsed');
  main.classList.toggle('expanded');
}


// ─── MODAL HELPERS ───────────────────────────────────────────
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
});

function scrollToHistory(e) {
  if (e) e.preventDefault();
  document.getElementById('history-section').scrollIntoView({ behavior: 'smooth' });
}

function handleLogout() {
  if (confirm('Are you sure you want to logout?')) window.location.href = '/login.html';
}


// ─── SECTION 1: WEEKLY ACTIVITY CALENDAR ────────────────────
(function buildCalendar() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = ['12am', '2am', '4am', '6am', '8am', '10am', '12pm', '2pm', '4pm', '6pm', '8pm', '10pm'];

  // Build X-axis (days)
  const xAxis = document.getElementById('calXAxis');
  if (!xAxis) return;
  days.forEach(d => {
    const s = document.createElement('span');
    s.textContent = d;
    xAxis.appendChild(s);
  });

  // Build grid rows
  const grid = document.getElementById('calGrid');
  hours.forEach((h, hi) => {
    const row = document.createElement('div');
    row.className = 'cal-body-row';

    const label = document.createElement('div');
    label.className = 'cal-time-label';
    label.textContent = h;
    row.appendChild(label);

    const cells = document.createElement('div');
    cells.className = 'cal-row';
    cells.style.flex = '1';

    days.forEach((_, di) => {
      const cell = document.createElement('div');
      // Weighted random — peak mid-day weekdays
      let base = Math.random();
      if (di < 5 && hi >= 4 && hi <= 8) base = Math.random() * 0.6 + 0.4; // weekday peak
      if (di >= 5) base = Math.random() * 0.4; // weekend lighter
      const lvl = base < 0.25 ? 0 : base < 0.5 ? 1 : base < 0.7 ? 2 : base < 0.88 ? 3 : 4;
      cell.className = `cal-cell l${lvl}`;
      cell.title = `${days[di]} ${h} — Activity: ${['None', 'Low', 'Medium', 'High', 'Peak'][lvl]}`;
      cells.appendChild(cell);
    });

    row.appendChild(cells);
    grid.appendChild(row);
  });
})();


// ─── SECTION 2: SOCIAL NETWORK GRAPH (CANVAS) ───────────────
(function buildNetworkGraph() {
  const canvas = document.getElementById('networkCanvas');
  if (!canvas) return;

  const wrap = canvas.parentElement;
  const resize = () => {
    canvas.width = wrap.clientWidth;
    canvas.height = wrap.clientHeight;
    draw();
  };

  const platforms = [
    { name: 'Instagram', icon: '📸', color: '#E1306C', angle: 0 },
    { name: 'Twitter/X', icon: '🐦', color: '#1da1f2', angle: 51 },
    { name: 'LinkedIn', icon: '💼', color: '#0077b5', angle: 102 },
    { name: 'Facebook', icon: '👤', color: '#1877f2', angle: 153 },
    { name: 'GitHub', icon: '💻', color: '#a371f7', angle: 205 },
    { name: 'Discord', icon: '🎮', color: '#7289DA', angle: 256 },
    { name: 'TikTok', icon: '🎵', color: '#ff0050', angle: 307 },
  ];

  let pulse = 0;
  let hoveredNode = null;

  function draw() {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const cx = W / 2, cy = H / 2;
    const orbitR = Math.min(W, H) * 0.33;
    const hubR = 28;
    const nodeR = 20;

    ctx.clearRect(0, 0, W, H);

    // Background glow
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, orbitR * 1.1);
    bg.addColorStop(0, 'rgba(114,47,55,0.06)');
    bg.addColorStop(1, 'transparent');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Compute node positions
    const nodes = platforms.map(p => {
      const rad = (p.angle * Math.PI) / 180;
      return { ...p, x: cx + Math.cos(rad) * orbitR, y: cy + Math.sin(rad) * orbitR };
    });

    // Draw orbit ring
    ctx.beginPath();
    ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(114,47,55,0.18)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw spokes
    nodes.forEach(n => {
      const grd = ctx.createLinearGradient(cx, cy, n.x, n.y);
      grd.addColorStop(0, 'rgba(114,47,55,0.7)');
      grd.addColorStop(1, n.color + '55');
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(n.x, n.y);
      ctx.strokeStyle = grd;
      ctx.lineWidth = hoveredNode === n.name ? 2.5 : 1.2;
      ctx.stroke();

      // Animate particle along spoke
      const t = ((pulse / 60) % 1);
      const px = cx + (n.x - cx) * t;
      const py = cy + (n.y - cy) * t;
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = n.color;
      ctx.fill();
    });

    // Draw peripheral nodes
    nodes.forEach(n => {
      const isHov = hoveredNode === n.name;
      const r = isHov ? nodeR + 4 : nodeR;

      // Glow
      const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r + 10);
      glow.addColorStop(0, n.color + '44');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r + 10, 0, Math.PI * 2);
      ctx.fill();

      // Circle
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#111114';
      ctx.fill();
      ctx.strokeStyle = n.color;
      ctx.lineWidth = isHov ? 2.5 : 1.5;
      ctx.stroke();

      // Icon text
      ctx.font = `${r * 0.85}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n.icon, n.x, n.y);

      // Label
      const labelY = n.y + r + 14;
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.fillStyle = isHov ? '#fff' : '#aaa';
      ctx.fillText(n.name, n.x, labelY);
    });

    // Central hub
    const hubPulse = 1 + Math.sin(pulse * 0.08) * 0.06;
    const hubGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, hubR * 2);
    hubGlow.addColorStop(0, 'rgba(114,47,55,0.5)');
    hubGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = hubGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, hubR * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, hubR * hubPulse, 0, Math.PI * 2);
    ctx.fillStyle = '#722F37';
    ctx.fill();
    ctx.strokeStyle = '#ff6b7a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TARGET', cx, cy - 6);
    ctx.font = '9px Inter, sans-serif';
    ctx.fillStyle = '#ffaabb';
    ctx.fillText('@user', cx, cy + 7);

    pulse++;
    requestAnimationFrame(draw);
  }

  // Hover detection
  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const cx = canvas.width / 2, cy = canvas.height / 2;
    const orbitR = Math.min(canvas.width, canvas.height) * 0.33;
    hoveredNode = null;
    platforms.forEach(p => {
      const rad = (p.angle * Math.PI) / 180;
      const nx = cx + Math.cos(rad) * orbitR;
      const ny = cy + Math.sin(rad) * orbitR;
      if (Math.hypot(mx - nx, my - ny) < 26) hoveredNode = p.name;
    });
  });
  canvas.addEventListener('mouseleave', () => { hoveredNode = null; });

  window.addEventListener('resize', resize);
  resize();
})();


// ─── SECTION 3: VISITOR CHART (STATIC — CANVAS) ─────────────
(function buildVisitorChart() {
  const canvas = document.getElementById('visitorChart');
  if (!canvas) return;

  const wrap = canvas.parentElement;
  canvas.width = wrap.clientWidth - 20;
  canvas.height = wrap.clientHeight - 20;

  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const padL = 40, padR = 20, padT = 20, padB = 36;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const data = [42, 78, 65, 91, 83, 55, 38];
  const maxVal = 110;

  // Grid lines
  const gridLines = 5;
  for (let i = 0; i <= gridLines; i++) {
    const y = padT + chartH - (i / gridLines) * chartH;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + chartW, y);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#666';
    ctx.font = '10px Inter';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round((i / gridLines) * maxVal), padL - 6, y + 4);
  }

  // Compute points
  const pts = data.map((v, i) => ({
    x: padL + (i / (data.length - 1)) * chartW,
    y: padT + chartH - (v / maxVal) * chartH,
  }));

  // Fill gradient under line
  const fillGrd = ctx.createLinearGradient(0, padT, 0, padT + chartH);
  fillGrd.addColorStop(0, 'rgba(114,47,55,0.45)');
  fillGrd.addColorStop(1, 'rgba(114,47,55,0.0)');
  ctx.beginPath();
  ctx.moveTo(pts[0].x, padT + chartH);
  pts.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length - 1].x, padT + chartH);
  ctx.closePath();
  ctx.fillStyle = fillGrd;
  ctx.fill();

  // Line
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = '#722F37';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Dots & labels
  pts.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#722F37';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ccc';
    ctx.font = '11px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], p.x, padT + chartH + 20);

    ctx.fillStyle = '#ff9aa2';
    ctx.font = 'bold 10px Inter';
    ctx.fillText(data[i], p.x, p.y - 10);
  });

  // Axis
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + chartH);
  ctx.lineTo(padL + chartW, padT + chartH);
  ctx.strokeStyle = 'rgba(114,47,55,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
})();


// ─── SECTION 4: HISTORY (DYNAMIC) ───────────────────────────
const sampleHistory = [
  { query: '@shadow_hunter', type: 'Username', platform: 'Instagram', status: 'found', time: '2026-05-16 00:31' },
  { query: 'john.doe.jpg', type: 'Image', platform: 'TinEye', status: 'partial', time: '2026-05-16 00:28' },
  { query: '+92-300-1234567', type: 'Phone', platform: 'Numverify', status: 'found', time: '2026-05-16 00:21' },
  { query: '@ghost_recon', type: 'Username', platform: 'Twitter/X', status: 'found', time: '2026-05-15 23:55' },
  { query: 'phantom_ops', type: 'Username', platform: 'GitHub', status: 'found', time: '2026-05-15 23:40' },
  { query: 'profile_img.png', type: 'Image', platform: 'Google', status: 'error', time: '2026-05-15 23:12' },
  { query: '@nightwatch_99', type: 'Username', platform: 'Discord', status: 'partial', time: '2026-05-15 22:58' },
  { query: '+1-650-555-0199', type: 'Phone', platform: 'Numverify', status: 'found', time: '2026-05-15 22:44' },
];

let historyData = [...sampleHistory];
let searchTerm = '';

function statusBadge(s) {
  const map = { found: 'badge-found', partial: 'badge-partial', error: 'badge-error' };
  return `<span class="badge ${map[s] || ''}">${s}</span>`;
}
function typeBadge(t) {
  const map = { Username: 'badge-username', Image: 'badge-image', Phone: 'badge-phone' };
  return `<span class="badge ${map[t] || ''}">${t}</span>`;
}

function renderHistory() {
  const tbody = document.getElementById('historyTableBody');
  const empty = document.getElementById('historyEmpty');
  if (!tbody) return;

  const filtered = historyData.filter(r =>
    r.query.toLowerCase().includes(searchTerm) ||
    r.type.toLowerCase().includes(searchTerm) ||
    r.platform.toLowerCase().includes(searchTerm) ||
    r.status.toLowerCase().includes(searchTerm)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'flex';
    return;
  }
  empty.style.display = 'none';
  tbody.innerHTML = filtered.map((r, i) => `
    <tr>
      <td style="color:var(--text-sub)">${i + 1}</td>
      <td style="font-weight:600;color:#fff">${r.query}</td>
      <td>${typeBadge(r.type)}</td>
      <td style="color:var(--text-sub)">${r.platform}</td>
      <td>${statusBadge(r.status)}</td>
      <td style="color:var(--text-sub);font-size:0.75rem">${r.time}</td>
      <td><button class="action-btn" onclick="rerun('${r.query}')"><i class="fa-solid fa-rotate-right"></i> Rerun</button></td>
    </tr>
  `).join('');
}

function filterHistory() {
  searchTerm = document.getElementById('historySearch').value.toLowerCase();
  renderHistory();
}

function clearHistory() {
  if (confirm('Clear all investigation history?')) {
    historyData = [];
    renderHistory();
  }
}

function rerun(query) {
  alert(`Re-running recon for: ${query}`);
}

// Simulate live history additions every 25s
function addLiveEntry() {
  const types = ['Username', 'Image', 'Phone'];
  const platforms = ['Instagram', 'Twitter/X', 'LinkedIn', 'GitHub', 'Discord', 'TikTok'];
  const statuses = ['found', 'found', 'partial', 'error'];
  const queries = ['@new_target', 'scan_result.jpg', '+44-207-946-0958', '@operative_x', 'mystery_user'];

  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

  historyData.unshift({
    query: queries[Math.floor(Math.random() * queries.length)],
    type: types[Math.floor(Math.random() * types.length)],
    platform: platforms[Math.floor(Math.random() * platforms.length)],
    status: statuses[Math.floor(Math.random() * statuses.length)],
    time: ts,
  });
  renderHistory();
}

setInterval(addLiveEntry, 25000);

// Init
renderHistory();
