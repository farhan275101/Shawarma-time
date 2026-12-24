/* =========================================================
   SHOWARMA TIME — KITCHEN PWA, NOTIFICATIONS & STATION APP
========================================================= */

window.KitchenApp = (function () {
  const STATION_KEY = 'st_kitchen_station_v1';
  let selectedStation = localStorage.getItem(STATION_KEY) || 'all';
  let soundOn = true;
  let allOrders = [];
  let knownOrderIds = new Set();
  let firstSnapshot = true;
  let audioCtx = null;
  let deferredPrompt = null;

  function unlockAudio() {
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    } catch (e) {}
  }

  function playBell() {
    if (!soundOn) return;
    try {
      unlockAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;

      const osc1 = audioCtx.createOscillator();
      const g1 = audioCtx.createGain();
      osc1.frequency.value = 880;
      g1.gain.setValueAtTime(0.18, now);
      g1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc1.connect(g1);
      g1.connect(audioCtx.destination);
      osc1.start(now);
      osc1.stop(now + 0.25);

      const osc2 = audioCtx.createOscillator();
      const g2 = audioCtx.createGain();
      osc2.frequency.value = 1174;
      g2.gain.setValueAtTime(0.18, now + 0.18);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc2.connect(g2);
      g2.connect(audioCtx.destination);
      osc2.start(now + 0.18);
      osc2.stop(now + 0.6);
    } catch (e) {}
  }

  function toggleSound() {
    unlockAudio();
    soundOn = !soundOn;
    const btn = document.getElementById('soundBtn');
    btn.classList.toggle('on', soundOn);
    btn.innerText = soundOn ? 'Sound ON' : 'Sound OFF';
    if (soundOn) playBell();
  }

  // =========================================================
  // PWA INSTALL & ANDROID NOTIFICATIONS
  // =========================================================

  function registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.log('SW register failed:', err);
      });
    }
  }

  function setupInstallPrompt() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      const btn = document.getElementById('installBtn');
      if (btn) btn.style.display = 'inline-block';
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      const btn = document.getElementById('installBtn');
      if (btn) btn.style.display = 'none';
    });
  }

  function installApp() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(() => {
      deferredPrompt = null;
      const btn = document.getElementById('installBtn');
      if (btn) btn.style.display = 'none';
    });
  }

  function updateNotifyBtn() {
    const btn = document.getElementById('notifyBtn');
    if (!btn) return;
    if (!('Notification' in window)) {
      btn.style.display = 'none';
      return;
    }

    if (Notification.permission === 'granted') {
      btn.className = 'k-pill-btn on';
      btn.innerText = 'Notify ON';
    } else if (Notification.permission === 'denied') {
      btn.className = 'k-pill-btn warn';
      btn.innerText = 'Notify Blocked';
    } else {
      btn.className = 'k-pill-btn warn';
      btn.innerText = 'Allow Notification';
    }
  }

  function enableNotifications() {
    unlockAudio();
    if (!('Notification' in window)) {
      alert('Is browser me notification support nahi hai. Chrome use karein.');
      return;
    }

    if (Notification.permission === 'denied') {
      alert('Notification blocked hai. Chrome ke top left icon (Site Settings) me jaakar Notifications ko Allow karein.');
      return;
    }

    if (Notification.permission === 'granted') {
      playBell();
      showSystemNotification(
        'Showarma Time Kitchen',
        'Notification test sahi kaam kar raha hai!',
        'test-' + Date.now()
      );
      return;
    }

    Notification.requestPermission().then((perm) => {
      updateNotifyBtn();
      if (perm === 'granted') {
        playBell();
        showSystemNotification(
          'Kitchen Alerts Active',
          'Naye order aate hi yahan notification aayegi!',
          'welcome-' + Date.now()
        );
      }
    });
  }

  function showSystemNotification(title, body, tag) {
    try {
      if (navigator.vibrate) {
        navigator.vibrate([300, 120, 300]);
      }
    } catch (e) {}

    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          return reg.showNotification(title, {
            body: body,
            icon: './kitchen-icon.svg',
            badge: './kitchen-icon.svg',
            vibrate: [300, 120, 300],
            tag: tag || 'st-order',
            renotify: true,
            requireInteraction: true
          });
        })
        .catch(() => {});
    }
  }

  // Keep kitchen screen awake if supported
  async function keepScreenAwake() {
    try {
      if ('wakeLock' in navigator && document.visibilityState === 'visible') {
        await navigator.wakeLock.request('screen');
      }
    } catch (e) {}
  }

  // =========================================================
  // STATIONS & ORDERS
  // =========================================================

  function renderStations() {
    const bar = document.getElementById('stationBar');
    const cats = Storage.getCategories();

    bar.innerHTML =
      `<button class="st-pill ${selectedStation === 'all' ? 'active' : ''}" onclick="KitchenApp.setStation('all')">All Kitchen</button>` +
      cats
        .map(
          (c) =>
            `<button class="st-pill ${selectedStation === c.id ? 'active' : ''}" onclick="KitchenApp.setStation('${c.id}')">${c.name}</button>`
        )
        .join('');
  }

  function setStation(stationId) {
    unlockAudio();
    selectedStation = stationId;
    localStorage.setItem(STATION_KEY, stationId);
    knownOrderIds.clear();
    firstSnapshot = true;
    renderStations();
    renderOrders();
  }

  function getStationItems(order) {
    const items = order.items || [];
    if (selectedStation === 'all') {
      return items.filter((it) => !it.ready);
    }
    return items.filter((it) => !it.ready && it.catId === selectedStation);
  }

  function renderOrders() {
    const grid = document.getElementById('kitchenGrid');
    const visibleOrders = allOrders
      .map((order) => ({
        order: order,
        items: getStationItems(order)
      }))
      .filter((entry) => entry.items.length > 0);

    // Notify on brand new orders
    const currentIds = new Set(visibleOrders.map((v) => v.order.id));
    if (!firstSnapshot) {
      const brandNew = visibleOrders.filter((v) => !knownOrderIds.has(v.order.id));
      if (brandNew.length > 0) {
        playBell();
        brandNew.forEach((entry) => {
          const summary = entry.items
            .map((it) => `${it.qty}x ${it.name}${it.variant ? ' (' + it.variant + ')' : ''}`)
            .join(', ');
          showSystemNotification(
            `New Order • Token #${entry.order.token} (${entry.order.type || 'Eat In'})`,
            summary,
            'order-' + entry.order.id
          );
        });
      }
    }
    knownOrderIds = currentIds;
    firstSnapshot = false;

    if (visibleOrders.length === 0) {
      grid.innerHTML = `
        <div class="k-empty">
          <div style="font-size:18px; font-weight:700; color:#222423; margin-bottom:6px;">
            Abhi koi pending order nahi hai
          </div>
          <div style="font-size:13px;">
            Counter se order aate hi yahan photo ke sath dikhega.
          </div>
        </div>
      `;
      return;
    }

    grid.innerHTML = visibleOrders
      .map(({ order, items }) => {
        const isTakeAway = order.type === 'Take Away';
        return `
          <div class="k-card">
            <div class="k-card-head">
              <div>
                <div class="k-token">Token #${order.token}</div>
                <div class="k-time">${order.time || ''}</div>
              </div>
              <span class="k-type ${isTakeAway ? 'takeaway' : 'eatin'}">
                ${order.type || 'Eat In'}
              </span>
            </div>

            <div class="k-items">
              ${items
                .map(
                  (it) => `
                <div class="k-item-row">
                  <img class="k-item-img" src="${it.img}" alt="${it.name}" />
                  <div style="flex:1; min-width:0;">
                    <div class="k-item-name">${it.name}</div>
                    ${it.variant ? `<div class="k-item-var">${it.variant}</div>` : ''}
                  </div>
                  <div class="k-qty-box">x${it.qty}</div>
                </div>
              `
                )
                .join('')}
            </div>

            <button class="k-ready-btn" onclick="KitchenApp.markReady('${order.id}')">
              TAIYAR HAI (READY)
            </button>
          </div>
        `;
      })
      .join('');
  }

  function markReady(orderId) {
    unlockAudio();
    SyncModule.markStationReady(orderId, selectedStation);
  }

  function init() {
    registerSW();
    setupInstallPrompt();
    updateNotifyBtn();
    renderStations();
    keepScreenAwake();

    document.addEventListener('visibilitychange', keepScreenAwake);

    SyncModule.listenOrders((orders, connected) => {
      const badge = document.getElementById('connBadge');
      if (connected) {
        badge.classList.add('live');
        badge.innerHTML = '<span class="conn-dot"></span><span>Live</span>';
      } else {
        badge.classList.remove('live');
        badge.innerHTML = '<span class="conn-dot"></span><span>Offline</span>';
      }
      allOrders = orders;
      renderOrders();
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    toggleSound,
    installApp,
    enableNotifications,
    setStation,
    markReady
  };
})();
