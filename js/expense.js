/* =========================================================
   SHOWARMA TIME — SAMAN KHARCH (EXPENSES) MODULE
========================================================= */

window.ExpenseModule = (function () {
  function initDates() {
    const today = Storage.todayISO();
    const monthStart = Storage.monthStartISO();

    const expDate = document.getElementById('expDate');
    const expFrom = document.getElementById('expFrom');
    const expTo = document.getElementById('expTo');

    if (expDate && !expDate.value) expDate.value = today;
    if (expFrom && !expFrom.value) expFrom.value = monthStart;
    if (expTo && !expTo.value) expTo.value = today;
  }

  function addExpense() {
    initDates();

    const date = document.getElementById('expDate').value || Storage.todayISO();
    const category = document.getElementById('expCat').value;
    const title = document.getElementById('expTitle').value.trim();
    const amount = Number(document.getElementById('expAmount').value);
    const pay = document.getElementById('expPay').value;

    if (!title) {
      alert('Saman ka naam ya detail likhein (e.g. 20kg Chicken)');
      return;
    }
    if (!amount || amount <= 0) {
      alert('Sahi paisa (Rs) likhein');
      return;
    }

    const list = Storage.getExpenses();
    list.unshift({
      id: 'exp-' + Date.now(),
      date: date,
      category: category,
      title: title,
      amount: amount,
      pay: pay
    });
    Storage.saveExpenses(list);

    document.getElementById('expTitle').value = '';
    document.getElementById('expAmount').value = '';

    if (window.App) App.beep(800);
    render();
    if (window.HisabModule) HisabModule.render();
  }

  function render() {
    initDates();

    const from = document.getElementById('expFrom').value;
    const to = document.getElementById('expTo').value;

    const filtered = Storage.getExpenses()
      .filter((e) => Storage.inDateRange(e.date, from, to))
      .sort((a, b) => b.date.localeCompare(a.date));

    const total = filtered.reduce((s, e) => s + Number(e.amount || 0), 0);
    document.getElementById('expTotalBadge').innerText = Storage.formatMoney(total);

    const listEl = document.getElementById('expenseList');
    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div style="text-align:center; color:#6E7378; padding:24px 10px;">
          Is date range me koi kharch entry nahi hai.
        </div>
      `;
      return;
    }

    // Category-wise summary tags
    const catTotals = {};
    filtered.forEach((e) => {
      catTotals[e.category] = (catTotals[e.category] || 0) + Number(e.amount || 0);
    });

    const catSummaryHTML = `
      <div class="filter-row" style="margin-bottom:12px;">
        ${Object.keys(catTotals)
          .map(
            (cat) => `
          <span class="badge-red" style="font-weight:700;">
            ${cat}: ${Storage.formatMoney(catTotals[cat])}
          </span>
        `
          )
          .join('')}
      </div>
    `;

    const rowsHTML = filtered
      .map(
        (e) => `
      <div class="list-row">
        <div style="flex:1; min-width:0;">
          <div class="list-title">${e.title}</div>
          <div class="list-sub">${e.date} • ${e.category} • ${e.pay}</div>
        </div>
        <div class="list-right">
          <span class="badge-red">${Storage.formatMoney(e.amount)}</span>
          <button class="del-sm-btn" title="Delete" onclick="ExpenseModule.deleteExpense('${e.id}')">✕</button>
        </div>
      </div>
    `
      )
      .join('');

    listEl.innerHTML = catSummaryHTML + rowsHTML;
  }

  function deleteExpense(id) {
    if (!confirm('Kya ye kharch entry delete karni hai?')) return;
    const updated = Storage.getExpenses().filter((e) => e.id !== id);
    Storage.saveExpenses(updated);
    render();
    if (window.HisabModule) HisabModule.render();
  }

  return {
    initDates,
    addExpense,
    render,
    deleteExpense
  };
})();
