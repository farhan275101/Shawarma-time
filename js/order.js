/* =========================================================
   SHOWARMA TIME — ORDER TAKING, BILLING & LIVE KITCHEN SYNC
========================================================= */

window.OrderModule = (function () {
  let orderType = 'Eat In';
  let payMode = 'Cash';
  let cart = [];

  function startOrder(type) {
    if (window.App) App.beep(600);
    orderType = type || 'Eat In';
    document.getElementById('footerModeTag').innerText = orderType;
    document.getElementById('welcomeScreen').style.display = 'none';
    document.getElementById('kioskScreen').classList.add('active');

    if (window.MenuModule) {
      MenuModule.resetToHome();
      MenuModule.renderSidebar();
      MenuModule.renderStage();
    }
    updateFooter();
  }

  function startOver() {
    if (window.App) App.beep(420);
    cart = [];
    document.getElementById('kioskScreen').classList.remove('active');
    document.getElementById('welcomeScreen').style.display = 'flex';
    updateFooter();
  }

  function getItemQty(itemId) {
    return cart
      .filter((c) => c.id === itemId)
      .reduce((sum, c) => sum + c.qty, 0);
  }

  function findCategoryOfItem(itemId) {
    const cats = Storage.getCategories();
    for (const c of cats) {
      if (c.items.some((i) => i.id === itemId)) {
        return { catId: c.id, catName: c.name };
      }
    }
    return { catId: 'others', catName: "Other's" };
  }

  function addItem(item, variantLabel, price) {
    if (window.App) App.beep(760);
    const key = variantLabel ? `${item.id}__${variantLabel}` : `${item.id}`;
    const existing = cart.find((c) => c.key === key);

    if (existing) {
      existing.qty += 1;
    } else {
      const catInfo = findCategoryOfItem(item.id);
      cart.push({
        key: key,
        id: item.id,
        name: item.name,
        variant: variantLabel || '',
        price: Number(price),
        qty: 1,
        img: item.img,
        catId: catInfo.catId,
        catName: catInfo.catName
      });
    }

    updateFooter();
    if (window.MenuModule) MenuModule.renderStage();
  }

  function updateFooter() {
    const count = cart.reduce((s, c) => s + c.qty, 0);
    const total = cart.reduce((s, c) => s + c.qty * c.price, 0);

    document.getElementById('bagCount').innerText = count;
    document.getElementById('footerTotal').innerText = Storage.formatMoney(total);
    document.getElementById('viewOrderBtn').disabled = count === 0;
  }

  function openCartModal() {
    if (cart.length === 0) return;
    if (window.App) App.beep(580);
    document.getElementById('cartOrderType').innerText = orderType;

    document.querySelectorAll('#cartModal [data-pay]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.pay === payMode);
    });

    renderCartList();
    document.getElementById('cartModal').classList.add('open');
  }

  function renderCartList() {
    const wrap = document.getElementById('cartItemsWrap');
    const total = cart.reduce((s, c) => s + c.qty * c.price, 0);

    document.getElementById('cartModalTotal').innerText = Storage.formatMoney(total);

    wrap.innerHTML = cart
      .map(
        (c) => `
      <div class="cart-row">
        <img class="cart-img" src="${c.img}" alt="${c.name}" />
        <div class="cart-info">
          <div class="cart-name">${c.name}${c.variant ? ` (${c.variant})` : ''}</div>
          <div class="cart-sub">${Storage.formatMoney(c.price)} x ${c.qty} = ${Storage.formatMoney(c.price * c.qty)}</div>
        </div>
        <div class="stepper">
          <button class="step-btn" onclick="OrderModule.stepQty('${c.key}', -1)">-</button>
          <span style="font-weight:700; min-width:18px; text-align:center;">${c.qty}</span>
          <button class="step-btn" onclick="OrderModule.stepQty('${c.key}', 1)">+</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  function stepQty(key, delta) {
    if (window.App) App.beep(delta > 0 ? 740 : 440);
    const idx = cart.findIndex((c) => c.key === key);
    if (idx === -1) return;

    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) {
      cart.splice(idx, 1);
    }

    if (cart.length === 0) {
      if (window.App) App.closeModal('cartModal');
    } else {
      renderCartList();
    }

    updateFooter();
    if (window.MenuModule) MenuModule.renderStage();
  }

  function clearCart() {
    if (window.App) App.beep(400);
    cart = [];
    if (window.App) App.closeModal('cartModal');
    updateFooter();
    if (window.MenuModule) MenuModule.renderStage();
  }

  function setPayMode(mode, btn) {
    if (window.App) App.beep(520);
    payMode = mode;
    document.querySelectorAll('#cartModal [data-pay]').forEach((b) => {
      b.classList.remove('active');
    });
    if (btn) btn.classList.add('active');
  }

  function buildSlipHTML(order) {
    return `
      <div style="text-align:center; margin-bottom:10px;">
        <div style="font-size:16px; font-weight:800;">SHOWARMA TIME</div>
        <div style="font-size:20px; font-weight:800; margin:4px 0;">TOKEN #${order.token}</div>
        <div style="font-size:12px; color:#555;">${order.date} • ${order.time}</div>
        <div style="font-size:12px; font-weight:700; margin-top:2px;">${order.type} | ${order.pay}</div>
      </div>
      <hr style="border:none; border-top:1px dashed #999; margin:8px 0;" />
      ${order.items
        .map(
          (i) => `
        <div class="slip-line">
          <span>${i.qty}x ${i.name}${i.variant ? ' (' + i.variant + ')' : ''}</span>
          <span>Rs ${i.total}</span>
        </div>
      `
        )
        .join('')}
      <hr style="border:none; border-top:1px dashed #999; margin:8px 0;" />
      <div class="slip-line" style="font-size:15px; font-weight:800;">
        <span>TOTAL</span>
        <span>Rs ${order.total}</span>
      </div>
      <div style="text-align:center; font-size:11px; color:#666; margin-top:10px;">
        Thank you! Visit again.
      </div>
    `;
  }

  function confirmOrder() {
    if (cart.length === 0) return;
    if (window.App) App.beep(920);

    const settings = Storage.getSettings();
    const token = settings.nextToken || 101;
    settings.nextToken = token + 1;
    Storage.saveSettings(settings);

    const total = cart.reduce((s, c) => s + c.qty * c.price, 0);
    const timeStr = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const newOrder = {
      id: 'ord-' + Date.now(),
      token: token,
      date: Storage.todayISO(),
      time: timeStr,
      type: orderType,
      pay: payMode,
      items: cart.map((c) => ({
        id: c.id,
        name: c.name,
        variant: c.variant,
        price: c.price,
        qty: c.qty,
        total: c.price * c.qty,
        img: c.img,
        catId: c.catId,
        catName: c.catName
      })),
      total: total
    };

    const orders = Storage.getOrders();
    orders.unshift(newOrder);
    Storage.saveOrders(orders);

    // LIVE KITCHEN SYNC
    if (window.SyncModule) {
      SyncModule.pushOrder(newOrder);
    }

    document.getElementById('printSlipArea').innerHTML = buildSlipHTML(newOrder);

    cart = [];
    if (window.App) App.closeModal('cartModal');
    updateFooter();
    if (window.MenuModule) MenuModule.renderStage();

    document.getElementById('slipModal').classList.add('open');
  }

  function finishReceipt() {
    if (window.App) App.closeModal('slipModal');
    startOver();
  }

  return {
    startOrder,
    startOver,
    getItemQty,
    addItem,
    openCartModal,
    stepQty,
    clearCart,
    setPayMode,
    buildSlipHTML,
    confirmOrder,
    finishReceipt
  };
})();
