// Small helpers shared by all games.

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem('mg:' + key);
      return v === null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try { localStorage.setItem('mg:' + key, JSON.stringify(value)); } catch { /* storage unavailable */ }
  },
};

export function shuffle(arr, rnd = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function toast(parent, text, color = 'var(--accent)') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  el.style.color = color;
  parent.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

/**
 * Show a modal dialog. `buttons` is a list of {label, primary, value}.
 * Resolves with the chosen button's value.
 */
export function dialog({ title, html = '', buttons = [{ label: 'OK', primary: true, value: true }] }) {
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'overlay';
    const box = document.createElement('div');
    box.className = 'dialog';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML = `<h2></h2><div class="body">${html}</div>`;
    box.querySelector('h2').textContent = title;
    for (const b of buttons) {
      const btn = document.createElement('button');
      btn.className = 'btn' + (b.primary ? ' primary' : '');
      btn.textContent = b.label;
      btn.onclick = () => { ov.remove(); resolve(b.value); };
      box.appendChild(btn);
    }
    // Clickable choices inside html: elements with data-value resolve too.
    box.querySelectorAll('[data-value]').forEach((el) => {
      el.addEventListener('click', () => { ov.remove(); resolve(el.dataset.value); });
    });
    ov.appendChild(box);
    document.body.appendChild(ov);
    const first = box.querySelector('.btn.primary, [data-value], .btn');
    if (first) first.focus();
  });
}

export function formatTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ---- installing as an app --------------------------------------------------
// The hub and each game install as their own app (each has its own manifest). One service worker,
// sw.js at the root, keeps all of them playable offline. Never inside another site's frame (the
// Wavedash and itch.io builds run in one): no worker, no install item there.

const topWindow = (() => { try { return window.top === window; } catch { return false; } })();

export function registerSW(path) {
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && topWindow) {
    navigator.serviceWorker.register(path).catch(() => {});
  }
}

const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// iPhones and iPads have no install prompt; Safari's Share menu does it instead.
const appleDevice = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  document.querySelectorAll('.install-slot').forEach((el) => { el.innerHTML = installHtml(true); });
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  document.querySelectorAll('.install-slot').forEach((el) => { el.innerHTML = ''; });
});
document.addEventListener('click', async (e) => {
  if (!e.target.closest?.('.install-btn') || !installPrompt) return;
  const p = installPrompt;
  installPrompt = null;
  await p.prompt();
  await p.userChoice.catch(() => {});
  document.querySelectorAll('.install-slot').forEach((el) => { el.innerHTML = installHtml(true); });
});

/** An "Install the app" item for a menu or help dialog: empty when installed or not installable. */
export function installHtml(inner = false) {
  let html = '';
  if (installed() || !topWindow) html = '';
  else if (installPrompt) {
    html = `<div class="choices"><button class="choice install-btn" type="button"><b>⤓ Install the app</b>
<span>Its own icon on your home screen, full screen, plays offline.</span></button></div>`;
  } else if (appleDevice) {
    html = '<p class="install-hint">To install: tap <b>Share</b> then <b>Add to Home Screen</b>.</p>';
  }
  return inner ? html : `<div class="install-slot">${html}</div>`;
}

// A game installed on its own opens without the hub: its "All games" link would leave the app,
// so it goes. In the hub's app (which sets the flag for its window) it stays.
if (installed()) {
  try {
    if (document.querySelector('.hub')) sessionStorage.setItem('mg:hub', '1');
    else if (!sessionStorage.getItem('mg:hub')) {
      const back = document.querySelector('.topbar a.icon-btn[href="../"]');
      if (back) back.style.visibility = 'hidden';
    }
  } catch { /* storage unavailable */ }
}
