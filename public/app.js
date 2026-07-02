const socket = io();

// ── Éléments ──
const scene = document.getElementById('scene');
const wrapper = document.getElementById('mascotte-wrapper');
const ring1 = document.getElementById('ring1');
const ring2 = document.getElementById('ring2');
const bubble = document.getElementById('reply-bubble');
const clickCount = document.getElementById('click-count');
const globalEl = document.getElementById('global-count');
const rageBar = document.getElementById('rage-bar');
const hint = document.getElementById('hint');
const mouth = document.getElementById('mouth');
const glowL = document.getElementById('glow-l');
const glowR = document.getElementById('glow-r');
const streakEl = document.getElementById('streak');
const feed = document.getElementById('feed');
const confessionForm = document.getElementById('confession-form');
const confessionText = document.getElementById('confession-text');
const submitButton = document.getElementById('submit-confession');
const moderationMessage = document.getElementById('moderation-message');
const confessionsFeed = document.getElementById('confessions-feed');
const toastContainer = document.getElementById('toast-container');

let clicks = 0;
let lastClickTime = 0;
let streakCount = 0;
let streakTimer = null;
let bubbleTimer = null;
let typeTimer = null;
let lastMsgIdx = -1;
const MAX_TOASTS = 3;

// ── Toast notifications ──
function showToast(message) {
  while (toastContainer.children.length >= MAX_TOASTS) {
    toastContainer.removeChild(toastContainer.firstChild);
  }
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = message;
  toastContainer.appendChild(t);

  setTimeout(() => {
    t.classList.add('removing');
    t.addEventListener('animationend', () => t.remove());
  }, 3000);
}

// ── Audio (Web Audio API) ──
let audioCtx = null;
function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}
function playThud(intensity) {
  try {
    initAudio();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const freq = 120 - Math.min(intensity * 2, 60);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, audioCtx.currentTime);
    o.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.08);
    g.gain.setValueAtTime(0.18, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
    o.start(audioCtx.currentTime);
    o.stop(audioCtx.currentTime + 0.12);
  } catch(e) {}
}

// ── Messages ──
const stages = [
  { min:1,  max:3,  msgs:["...","ok.","noted.","mm."] },
  { min:4,  max:8,  msgs:[
    "That all you got ?",
    "My grandma hits harder.",
    "Still here.",
    "Interesting.",
    "Keep going."
  ]},
  { min:9,  max:15, msgs:[
    "I think your boss is calling you 📞",
    "Your WiFi is probably fine.",
    "Have you tried turning yourself off and on again ?",
    "Bold of you to assume I care.",
    "Please. Continue.",
    "Is this about the group chat ?"
  ]},
  { min:16, max:22, msgs:[
    "Your ex is doing great btw 😊",
    "Just saying — breathing exists.",
    "You seem fun at parties.",
    "I've seen worse. Barely.",
    "This is getting personal.",
    "Monday did this to you, didn't it."
  ]},
  { min:23, max:29, msgs:[
    "Have you tried being less annoying ?",
    "I'm not a therapist. But also — therapy ?",
    "Sir / Ma'am. Please.",
    "At this point I'm concerned.",
    "You really needed this huh.",
    "Ok I'll admit — you've got stamina.",
    "Is it work ? It's work isn't it."
  ]},
  { min:30, max:Infinity, msgs:[
    "Ok ok... what happened ?",
    "I'm listening. For real this time.",
    "Tell me everything.",
    "You've earned it. Speak.",
    "I won't judge. Probably."
  ]}
];

function getMsg(n) {
  for (let i = 0; i < stages.length; i++) {
    const s = stages[i];
    if (n >= s.min && n <= s.max) {
      let idx;
      do { idx = Math.floor(Math.random() * s.msgs.length); }
      while (s.msgs.length > 1 && idx === lastMsgIdx);
      lastMsgIdx = idx;
      return s.msgs[idx];
    }
  }
  return "...";
}

// ── Typewriter ──
function showBubble(text) {
  if (bubbleTimer) clearTimeout(bubbleTimer);
  if (typeTimer) clearInterval(typeTimer);
  bubble.textContent = '';
  bubble.classList.add('visible');
  let i = 0;
  typeTimer = setInterval(() => {
    bubble.textContent += text[i];
    i++;
    if (i >= text.length) {
      clearInterval(typeTimer);
      if (clicks < 30) {
        bubbleTimer = setTimeout(() => {
          bubble.classList.remove('visible');
        }, 3200);
      }
    }
  }, 32);
}

// ── Visage ──
function updateFace(n) {
  let curve;
  if (n < 10)       curve = 60;
  else if (n < 25)  curve = 54;
  else              curve = 67;
  mouth.setAttribute('d', 'M36,60 Q50,' + curve + ' 64,60');

  const eyeColor = n < 20 ? '#7c6af7' : '#f778ba';
  const eyeOp = Math.min(0.5 + (n / 40) * 0.5, 1);
  glowL.setAttribute('fill', eyeColor);
  glowR.setAttribute('fill', eyeColor);
  glowL.setAttribute('opacity', eyeOp);
  glowR.setAttribute('opacity', eyeOp);

  if (n >= 25) {
    document.body.classList.remove('page-shaking');
    void document.body.offsetWidth;
    document.body.classList.add('page-shaking');
    document.body.addEventListener('animationend', function handler() {
      document.body.classList.remove('page-shaking');
      document.body.removeEventListener('animationend', handler);
    });
  }

  const pct = Math.min((n / 35) * 100, 100);
  rageBar.style.width = pct + '%';
  rageBar.style.background = pct > 70
    ? 'linear-gradient(90deg,#f778ba,#ff6b6b)'
    : 'linear-gradient(90deg,#7c6af7,#f778ba)';
}

// ── Particules ──
const particles = ['⚡','💥','✖','·','○','•','✦'];
function spawnParticles(ex, ey) {
  const rect = scene.getBoundingClientRect();
  const count = Math.min(3 + Math.floor(clicks / 8), 9);
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'particle';
    const angle = Math.random() * Math.PI * 2;
    const dist = 45 + Math.random() * 55;
    el.style.setProperty('--dx', (Math.cos(angle) * dist) + 'px');
    el.style.setProperty('--dy', (Math.sin(angle) * dist) + 'px');
    el.style.left = (ex - rect.left - 10) + 'px';
    el.style.top = (ey - rect.top - 10) + 'px';
    el.textContent = particles[Math.floor(Math.random() * particles.length)];
    el.style.color = clicks > 20 ? '#f778ba' : '#7c6af7';
    scene.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
  }
}

// ── Anneaux ──
function fireRings() {
  ring1.classList.remove('ring-fire');
  void ring1.offsetWidth;
  ring1.classList.add('ring-fire');
  if (clicks % 5 === 0) {
    ring2.classList.remove('ring-fire');
    void ring2.offsetWidth;
    ring2.classList.add('ring-fire');
  }
}

// ── Streak ──
function updateStreak() {
  const now = Date.now();
  const diff = now - lastClickTime;
  lastClickTime = now;
  if (diff < 500) {
    streakCount++;
  } else {
    streakCount = 1;
  }
  if (streakTimer) clearTimeout(streakTimer);
  if (streakCount >= 3) {
    streakEl.textContent = '×' + streakCount + ' COMBO';
    streakEl.classList.add('visible');
    streakTimer = setTimeout(() => {
      streakEl.classList.remove('visible');
      streakCount = 0;
    }, 900);
  } else {
    streakEl.classList.remove('visible');
  }
}

// ── Feed items ──
function addFeedItem(text, time) {
  const item = document.createElement('div');
  item.className = 'feed-item';
  item.innerHTML = '<span class="feed-dot">▪</span>' + text + '<span class="feed-time">' + time + '</span>';
  feed.insertBefore(item, feed.firstChild);
  while (feed.children.length > 3) {
    feed.removeChild(feed.lastChild);
  }
}

// ── Click principal ──
scene.addEventListener('click', async (e) => {
  clicks++;
  if (clicks === 1) hint.style.display = 'none';

  updateStreak();
  playThud(clicks);
  showBubble(getMsg(clicks));
  updateFace(clicks);

  wrapper.classList.remove('do-glitch');
  void wrapper.offsetWidth;
  wrapper.classList.add('do-glitch');

  spawnParticles(e.clientX, e.clientY);
  fireRings();

  clickCount.textContent = clicks + (clicks === 1 ? ' RAGE' : ' RAGES');

  // Send to server
  try {
    await fetch('/click', { method: 'POST' });
  } catch (error) {
    console.error('Error sending click:', error);
  }

  if (clicks >= 30) {
    confessionForm.classList.remove('hidden');
  }
});

wrapper.addEventListener('animationend', () => {
  wrapper.classList.remove('do-glitch');
});

// ── Socket.io events ──
socket.on('click_update', (total) => {
  globalEl.textContent = '⚡ ' + (total).toLocaleString() + ' rages worldwide';
  globalEl.classList.add('bump');
  setTimeout(() => globalEl.classList.remove('bump'), 150);
});


socket.on('new_confession', (confession) => {
  showToast('🗿 New confession just dropped');
  addConfessionToFeed(confession);
  addFeedItem(confession.content, 'just now');
});

// ── Confession submission ──
submitButton.addEventListener('click', async () => {
  const content = confessionText.value.trim();
  
  if (!content) return;

  moderationMessage.textContent = '';

  try {
    const response = await fetch('/confessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });

    const data = await response.json();

    if (data.ok) {
      confessionText.value = '';
      moderationMessage.textContent = 'Confession envoyée 🗿';
      moderationMessage.style.color = '#f778ba';
      setTimeout(() => moderationMessage.textContent = '', 3000);
    } else {
      moderationMessage.textContent = data.message;
      moderationMessage.style.color = '#f778ba';
    }
  } catch (error) {
    console.error('Error submitting confession:', error);
    moderationMessage.textContent = 'Error submitting confession';
    moderationMessage.style.color = '#f778ba';
  }
});

// ── Load confessions ──
function addConfessionToFeed(confession) {
  const confessionElement = document.createElement('div');
  confessionElement.className = 'confession';
  
  const contentElement = document.createElement('div');
  contentElement.className = 'confession-content';
  contentElement.textContent = confession.content;
  
  const timeElement = document.createElement('div');
  timeElement.className = 'confession-time';
  const date = new Date(confession.created_at);
  timeElement.textContent = date.toLocaleString();
  
  confessionElement.appendChild(contentElement);
  confessionElement.appendChild(timeElement);
  confessionsFeed.insertBefore(confessionElement, confessionsFeed.firstChild);
}

async function loadConfessions() {
  try {
    const response = await fetch('/confessions');
    const confessions = await response.json();
    
    confessions.forEach(confession => {
      addConfessionToFeed(confession);
    });
  } catch (error) {
    console.error('Error loading confessions:', error);
  }
}

loadConfessions();
