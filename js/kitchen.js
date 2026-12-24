/* =========================================================
   SHOWARMA TIME — KITCHEN PWA, LOUD BELL & NOTIFICATIONS
========================================================= */

window.KitchenApp = (function () {
  const STATION_KEY = 'st_kitchen_station_v1';
  let selectedStation = localStorage.getItem(STATION_KEY) || 'all';
  let soundOn = true;
  let allOrders = [];
  let knownOrderIds = new Set();
  let firstSnapshot = true;
  let deferredPrompt = null;
  let bellAudio = null;

  // Build crisp dual-tone WAV chime in memory (works reliably on Android)
  function createBellAudio() {
    try {
      const sampleRate = 22050;
      const duration = 0.7;
      const numSamples = Math.floor(sampleRate * duration);
      const dataSize = numSamples * 2;
      const buffer = new ArrayBuffer(44 + dataSize);
      const view = new DataView(buffer);

      function writeStr(offset, str) {
        for (let i = 0; i < str.length; i++) {
          view.setUint8(offset + i, str.charCodeAt(i));
        }
      }

      writeStr(0, 'RIFF');
      view.setUint32(4, 36 + dataSize, true);
      writeStr(8, 'WAVE');
      writeStr(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      writeStr(36, 'data');
      view.setUint32(40, dataSize, true);

      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        let sample = 0;

        if (t < 0.28) {
          const env1 = Math.exp(-t * 8);
          sample += Math.sin(2 * Math.PI * 880 * t) * env1 * 0.6;
        }
        if (t >= 0.18) {
          const t2 = t - 0.18;
          const env2 = Math.exp(-t2 * 6);
          sample += Math.sin(2 * Math.PI * 1174.66 * t2) * env2 * 0.7;
        }

        const clamped = Math.max(-1, Math.min(1, sample));
        view.setInt16(44 + i * 2, clamped * 32767, true);
      }

      const blob = new Blob([buffer], { type: 'audio/wav' });
      const audio = new Audio(URL.createObjectURL(blob));
      audio.preload = 'auto';
      return audio;
    } catch (e) {
      return null;
    }
  }

  function unlockAudio() {
    if (!bellAudio) bellAudio = createBellAudio();
    if (!bellAudio) return;
    try {
      bellAudio.muted = true;
      const p = bellAudio.play();
      if (p && p.then) {
        p.then(() => {
          bellAudio.pause();
          bellAudio.currentTime = 0;
          bellAudio.muted = false;
        }).catch(() => {
          bellAudio.muted = false;
        });
      }
    } catch (e) {}
  }

  function playBell() {
    if (!soundOn) return;
    if (!bellAudio) bellAudio = createBellAudio();
    if (!bellAudio) return;
    try {
      bellAudio.muted = false;
      bellAudio.currentTime = 0;
      const p = bellAudio.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }

  function toggleSound() {
    soundOn = !soundOn;
    const btn = document.getElementById('soundBtn');
    btn.classList.toggle('on', soundOn);
    btn.innerText = soundOn ? 'Sound ON' : 'Sound OFF';
    if (soundOn) {
      if (!bellAudio) bellAudio = createBellAudio();
      playBell();
    }
  }

  // =========================================================
  // PWA INSTALL & ANDROID NOTIFICATIONS
  // =========================================================

  function registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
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
    if (!bellAudio) bellAudio = createBellAudio();
    if (!('Notification' in window)) {
      alert('Is browser me notification support nahi hai. Chrome use karein.');
      return;
    }

    if (Notification.permission === 'denied') {
      alert('Notification blocked hai. Phone Settings -> Apps -> ST Kitchen / Chrome me Notifications Allow karein.');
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
        navigator.vibrate([400, 150, 400]);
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
            vibrate: [400, 150, 400],
            tag: tag || 'st-order',
            renotify: true,
            requireInteraction: true
          });
        })
        .catch(() => {});
    }
  }

  async function keepScreenAwake() {
    try {
      if ('wakeLock' in navigator && document.visibilityState === 'visible') {
        await navigator.wakeLock.request('screen');
      }
    } catch (e) {}
  }

  // Keep Firebase alive if mobile network flickers
  function startConnectionWatchdog() {
    setInterval(() => {
      if (typeof firebase !== 'undefined' && firebase.apps.length) {
        try {
          firebase.database().goOnline();
        } catch (e) {}
      }
    }, 15000);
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
    startConnectionWatchdog();

    // Unlock audio on first touch anywhere
    document.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });

    document.addEventListener('visibilitychange', () => {
      keepScreenAwake();
      if (document.visibilityState === 'visible' && typeof firebase !== 'undefined' && firebase.apps.length) {
        try {
          firebase.database().goOnline();
        } catch (e) {}
      }
    });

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
