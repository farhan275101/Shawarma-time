/* =========================================================
   SHOWARMA TIME — PURA HISAB-KITAB (PROFIT & LOSS) MODULE
========================================================= */

window.HisabModule = (function () {
  let initialized = false;

  function init() {
    if (initialized) return;
    initialized = true;
    const today = Storage.todayISO();
    const fromEl = document.getElementById('hisabFrom');
    const toEl = document.getElementById('hisabTo');
    if (fromEl) fromEl.value = today;
    if (toEl) toEl.value = today;
  }

  function setPreset(mode, btn) {
    if (window.App) App.beep(520);
    initialized = true;

    document.querySelectorAll('#tab-hisab .preset-btn').forEach((b) => {
      b.classList.remove('active');
    });
    if (btn) btn.classList.add('active');

    const fromEl = document.getElementById('hisabFrom');
    const toEl = document.getElementById('hisabTo');
    const today = Storage.todayISO();

    if (mode === 'today') {
      fromEl.value = today;
      toEl.value = today;
    } else if (mode === 'month') {
      fromEl.value = Storage.monthStartISO();
      toEl.value = today;
    } else {
      fromEl.value = '';
      toEl.value = '';
    }

    render();
  }

  function render() {
    init();

    const from = document.getElementById('hisabFrom').value;
    const to = document.getElementById('hisabTo').value;

    const orders = Storage.getOrders().filter((o) =>
      Storage.inDateRange(o.date, from, to)
    );
    const expenses = Storage.getExpenses().filter((e) =>
      Storage.inDateRange(e.date, from, to)
    );
    const salaries = Storage.getSalaries().filter((s) =>
      Storage.inDateRange(s.date, from, to)
    );

    const totalSale = orders.reduce((s, o) => s + Number(o.total || 0), 0);
    const cashSale = orders
      .filter((o) => o.pay === 'Cash')
      .reduce((s, o) => s + Number(o.total || 0), 0);
    const upiSale = orders
      .filter((o) => o.pay === 'UPI')
      .reduce((s, o) => s + Number(o.total || 0), 0);

    const totalExpense = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const cashExpense = expenses
      .filter((e) => e.pay === 'Cash')
      .reduce((s, e) => s + Number(e.amount || 0), 0);

    const totalSalary = salaries.reduce((s, p) => s + Number(p.amount || 0), 0);
    const cashSalary = salaries
      .filter((p) => p.pay === 'Cash')
      .reduce((s, p) => s + Number(p.amount || 0), 0);

    const totalOutflow = totalExpense + totalSalary;
    const netProfit = totalSale - totalOutflow;
    const cashInDrawer = cashSale - (cashExpense + cashSalary);

    // 1. Summary Cards
    document.getElementById('hisabSummaryCards').innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total Sale</div>
        <div class="stat-value green">${Storage.formatMoney(totalSale)}</div>
        <div class="stat-sub">${orders.length} Bills</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">Net Bachat (Profit)</div>
        <div class="stat-value ${netProfit >= 0 ? 'green' : 'red'}">${Storage.formatMoney(netProfit)}</div>
        <div class="stat-sub">Sale - (Kharch + Salary)</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">Saman Kharch</div>
        <div class="stat-value red">${Storage.formatMoney(totalExpense)}</div>
        <div class="stat-sub">${expenses.length} Entries</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">Staff Salary Di</div>
        <div class="stat-value red">${Storage.formatMoney(totalSalary)}</div>
        <div class="stat-sub">${salaries.length} Payments</div>
      </div>
    `;

    // 2. Top Items Sold in Date Range
    const itemMap = {};
    orders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const key = it.variant ? `${it.name} (${it.variant})` : it.name;
        if (!itemMap[key]) itemMap[key] = { qty: 0, amount: 0 };
        itemMap[key].qty += Number(it.qty || 0);
        itemMap[key].amount += Number(it.total || 0);
      });
    });

    const topItems = Object.entries(itemMap)
      .sort((a, b) => b[1].qty - a[1].qty)
      .slice(0, 6);

    const topItemsHTML =
      topItems.length > 0
        ? topItems
            .map(
              ([name, data]) => `
            <div class="list-row">
              <div class="list-title">${name}</div>
              <div class="list-right">
                <span class="list-sub">${data.qty} pcs</span>
                <span class="badge-green">${Storage.formatMoney(data.amount)}</span>
              </div>
            </div>
          `
            )
            .join('')
        : '<div class="list-sub">Is date me koi item sell nahi hua.</div>';

    // 3. Detailed Ledger Breakdown
    document.getElementById('hisabBreakdown').innerHTML = `
      <h3 class="card-heading">Cash / UPI &amp; Galla Hisab</h3>
      <div class="list-row">
        <div class="list-title">Cash Sale</div>
        <div class="badge-green">${Storage.formatMoney(cashSale)}</div>
      </div>
      <div class="list-row">
        <div class="list-title">UPI / Online Sale</div>
        <div class="badge-green">${Storage.formatMoney(upiSale)}</div>
      </div>
      <div class="list-row">
        <div class="list-title">Cash Kharch + Cash Salary</div>
        <div class="badge-red">- ${Storage.formatMoney(cashExpense + cashSalary)}</div>
      </div>
      <div class="list-row">
        <div class="list-title">Galle me Cash Bacha</div>
        <div class="badge-${cashInDrawer >= 0 ? 'green' : 'red'}">${Storage.formatMoney(cashInDrawer)}</div>
      </div>

      <h3 class="card-heading" style="margin-top:16px;">Sabse Zyada Bika (Top Items)</h3>
      ${topItemsHTML}
    `;
  }

  return {
    init,
    setPreset,
    render
  };
})();
