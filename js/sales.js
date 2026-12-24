/* =========================================================
   SHOWARMA TIME — DATE-WISE SALE REPORT MODULE
========================================================= */

window.SalesModule = (function () {
  function initDates() {
    const today = Storage.todayISO();
    const fromEl = document.getElementById('salesFrom');
    const toEl = document.getElementById('salesTo');
    if (fromEl && !fromEl.value) fromEl.value = today;
    if (toEl && !toEl.value) toEl.value = today;
  }

  function render() {
    initDates();

    const from = document.getElementById('salesFrom').value;
    const to = document.getElementById('salesTo').value;
    const payFilter = document.getElementById('salesPayFilter').value;

    const allOrders = Storage.getOrders();
    const dateFiltered = allOrders.filter((o) =>
      Storage.inDateRange(o.date, from, to)
    );

    const cashTotal = dateFiltered
      .filter((o) => o.pay === 'Cash')
      .reduce((s, o) => s + Number(o.total || 0), 0);

    const upiTotal = dateFiltered
      .filter((o) => o.pay === 'UPI')
      .reduce((s, o) => s + Number(o.total || 0), 0);

    const filtered =
      payFilter === 'all'
        ? dateFiltered
        : dateFiltered.filter((o) => o.pay === payFilter);

    const totalSale = filtered.reduce((s, o) => s + Number(o.total || 0), 0);

    // Render Stats Cards
    document.getElementById('salesStats').innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total Sale</div>
        <div class="stat-value green">${Storage.formatMoney(totalSale)}</div>
        <div class="stat-sub">${filtered.length} Bills</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Cash / UPI Split</div>
        <div class="stat-value" style="font-size:15px; line-height:1.5;">
          Cash: ${Storage.formatMoney(cashTotal)}<br />
          UPI: ${Storage.formatMoney(upiTotal)}
        </div>
      </div>
    `;

    // Render Bills List
    const listEl = document.getElementById('salesList');
    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="card" style="text-align:center; color:#6E7378; padding:28px 14px;">
          Is date me koi bill nahi mila.
        </div>
      `;
      return;
    }

    listEl.innerHTML = `
      <div class="card">
        <h3 class="card-heading">Bills History (${filtered.length})</h3>
        ${filtered
          .map((o) => {
            const itemsText = o.items
              .map(
                (i) =>
                  `${i.qty}x ${i.name}${i.variant ? ' (' + i.variant + ')' : ''}`
              )
              .join(', ');

            return `
            <div class="list-row">
              <div style="flex:1; min-width:0;">
                <div class="list-title">Token #${o.token} • ${o.type}</div>
                <div class="list-sub">${o.date} ${o.time} • ${o.pay}</div>
                <div class="list-sub" style="color:#1D1F1E;">${itemsText}</div>
              </div>
              <div class="list-right">
                <div>
                  <div class="badge-green">${Storage.formatMoney(o.total)}</div>
                  <button class="btn-soft-sm" style="margin-top:6px;" onclick="SalesModule.reprint('${o.id}')">Slip</button>
                </div>
                <button class="del-sm-btn" title="Delete Bill" onclick="SalesModule.deleteOrder('${o.id}')">✕</button>
              </div>
            </div>
          `;
          })
          .join('')}
      </div>
    `;
  }

  function reprint(orderId) {
    const order = Storage.getOrders().find((o) => o.id === orderId);
    if (!order || !window.OrderModule) return;
    document.getElementById('printSlipArea').innerHTML =
      OrderModule.buildSlipHTML(order);
    document.getElementById('slipModal').classList.add('open');
  }

  function deleteOrder(orderId) {
    if (!confirm('Kya ye bill record delete karna hai?')) return;
    const updated = Storage.getOrders().filter((o) => o.id !== orderId);
    Storage.saveOrders(updated);
    render();
    if (window.HisabModule) HisabModule.render();
  }

  return {
    initDates,
    render,
    reprint,
    deleteOrder
  };
})();
