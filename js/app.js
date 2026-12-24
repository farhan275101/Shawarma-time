/* =========================================================
   SHOWARMA TIME — MAIN APP CONTROLLER & PWA INSTALL
========================================================= */

window.App = (function () {
  let deferredPrompt = null;

  function beep(freq) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq || 640;
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch (e) {}
  }

  function registerPWA() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.log('SW register failed:', err);
      });
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      const btn = document.getElementById('installPosBtn');
      if (btn) btn.style.display = 'inline-block';
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      const btn = document.getElementById('installPosBtn');
      if (btn) btn.style.display = 'none';
    });
  }

  function installPosApp() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(() => {
      deferredPrompt = null;
      const btn = document.getElementById('installPosBtn');
      if (btn) btn.style.display = 'none';
    });
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  function openPinModal() {
    beep(540);
    const input = document.getElementById('pinInput');
    if (input) {
      input.value = '';
      document.getElementById('pinModal').classList.add('open');
      setTimeout(() => input.focus(), 120);
    }
  }

  function verifyPin() {
    const entered = (document.getElementById('pinInput').value || '').trim();
    const settings = Storage.getSettings();
    const validPin = settings.pin || '1234';

    if (entered === validPin) {
      beep(860);
      closeModal('pinModal');
      switchToOwner();
    } else {
      beep(300);
      alert('Galat PIN! Default PIN: 1234');
      document.getElementById('pinInput').value = '';
    }
  }

  function switchToOwner() {
    document.getElementById('counterView').classList.remove('active');
    document.getElementById('ownerView').classList.add('active');
    openOwnerTab('hisab');
  }

  function switchToCounter() {
    beep(520);
    document.getElementById('ownerView').classList.remove('active');
    document.getElementById('counterView').classList.add('active');

    if (window.MenuModule) {
      MenuModule.renderSidebar();
      MenuModule.renderStage();
    }
  }

  function openOwnerTab(tabName) {
    beep(560);

    document.querySelectorAll('#ownerTabs .owner-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    document.querySelectorAll('.owner-tab-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.id === `tab-${tabName}`);
    });

    if (tabName === 'hisab' && window.HisabModule) {
      HisabModule.render();
    } else if (tabName === 'sales' && window.SalesModule) {
      SalesModule.render();
    } else if (tabName === 'expense' && window.ExpenseModule) {
      ExpenseModule.render();
    } else if (tabName === 'salary' && window.SalaryModule) {
      SalaryModule.render();
    } else if (tabName === 'menu' && window.MenuModule) {
      MenuModule.renderOwnerManager();
    }
  }

  function changePin() {
    const newPin = (document.getElementById('newPinInput').value || '').trim();
    if (!/^\d{4}$/.test(newPin)) {
      alert('4 digit ka number PIN likhein (e.g. 4580)');
      return;
    }
    const settings = Storage.getSettings();
    settings.pin = newPin;
    Storage.saveSettings(settings);
    document.getElementById('newPinInput').value = '';
    beep(880);
    alert('Naya Owner PIN save ho gaya!');
  }

  function init() {
    registerPWA();

    const pinInput = document.getElementById('pinInput');
    if (pinInput) {
      pinInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') verifyPin();
      });
    }

    Storage.ready().then(() => {
      if (window.MenuModule) {
        MenuModule.renderSidebar();
        MenuModule.renderStage();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    beep,
    installPosApp,
    closeModal,
    openPinModal,
    verifyPin,
    switchToOwner,
    switchToCounter,
    openOwnerTab,
    changePin
  };
})();
