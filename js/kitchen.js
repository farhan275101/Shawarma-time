/* =========================================================
   SHOWARMA TIME — KITCHEN DISPLAY & STATION APP MODULE
========================================================= */

window.KitchenApp = (function () {
  const STATION_KEY = 'st_kitchen_station_v1';
  let selectedStation = localStorage.getItem(STATION_KEY) || 'all';
  let soundOn = true;
  let allOrders = [];
  let knownOrderIds = new Set();
  let firstSnapshot = true;
  let audioCtx = null;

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
      g1.gain.setValueAtTime(0.15, now);
      g1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc1.connect(g1);
      g1.connect(audioCtx.destination);
      osc1.start(now);
      osc1.stop(now + 0.25);

      const osc2 = audioCtx.createOscillator();
      const g2 = audioCtx.createGain();
      osc2.frequency.value = 1174;
      g2.gain.setValueAtTime(0.15, now + 0.18);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc2.connect(g2);
      g2.connect(audioCtx.destination);
      osc2.start(now + 0.18);
      osc2.stop(now + 0.55);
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

    // Check for brand new orders for this station -> ring bell
    const currentIds = new Set(visibleOrders.map((v) => v.order.id));
    if (!firstSnapshot) {
      let hasNew = false;
      currentIds.forEach((id) => {
        if (!knownOrderIds.has(id)) hasNew = true;
      });
      if (hasNew) playBell();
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
    renderStations();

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
    setStation,
    markReady
  };
})();
