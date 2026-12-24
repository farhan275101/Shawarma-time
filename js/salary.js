/* =========================================================
   SHOWARMA TIME — STAFF & SALARY PAYMENT MODULE
========================================================= */

window.SalaryModule = (function () {
  function initDates() {
    const today = Storage.todayISO();
    const monthStart = Storage.monthStartISO();

    const salDate = document.getElementById('salDate');
    const salFrom = document.getElementById('salFrom');
    const salTo = document.getElementById('salTo');

    if (salDate && !salDate.value) salDate.value = today;
    if (salFrom && !salFrom.value) salFrom.value = monthStart;
    if (salTo && !salTo.value) salTo.value = today;
  }

  function addStaff() {
    const name = document.getElementById('staffNameInput').value.trim();
    const role = document.getElementById('staffRoleInput').value.trim() || 'Staff';
    const monthly = Number(document.getElementById('staffMonthlyInput').value) || 0;

    if (!name) {
      alert('Staff ka naam likhein');
      return;
    }

    const staff = Storage.getStaff();
    staff.push({
      id: 'stf-' + Date.now(),
      name: name,
      role: role,
      monthly: monthly
    });
    Storage.saveStaff(staff);

    document.getElementById('staffNameInput').value = '';
    document.getElementById('staffRoleInput').value = '';
    document.getElementById('staffMonthlyInput').value = '';

    if (window.App) App.beep(780);
    render();
  }

  function paySalary() {
    initDates();

    const staffId = document.getElementById('salStaffSelect').value;
    const type = document.getElementById('salType').value;
    const date = document.getElementById('salDate').value || Storage.todayISO();
    const amount = Number(document.getElementById('salAmount').value);
    const note = document.getElementById('salNote').value.trim();
    const pay = document.getElementById('salPayMode').value;

    if (!staffId) {
      alert('Pehle upar Staff ka naam add karein ya select karein');
      return;
    }
    if (!amount || amount <= 0) {
      alert('Sahi paisa (Rs) likhein');
      return;
    }

    const staffObj = Storage.getStaff().find((s) => s.id === staffId);
    const staffName = staffObj ? staffObj.name : 'Staff';

    const salaries = Storage.getSalaries();
    salaries.unshift({
      id: 'sal-' + Date.now(),
      staffId: staffId,
      staffName: staffName,
      type: type,
      date: date,
      amount: amount,
      note: note,
      pay: pay
    });
    Storage.saveSalaries(salaries);

    document.getElementById('salAmount').value = '';
    document.getElementById('salNote').value = '';

    if (window.App) App.beep(840);
    render();
    if (window.HisabModule) HisabModule.render();
  }

  function render() {
    initDates();

    const staff = Storage.getStaff();
    const salaries = Storage.getSalaries();
    const from = document.getElementById('salFrom').value;
    const to = document.getElementById('salTo').value;

    // 1. Update Staff Dropdown
    const select = document.getElementById('salStaffSelect');
    if (staff.length === 0) {
      select.innerHTML = '<option value="">Pehle Staff Add Karein</option>';
    } else {
      const prevVal = select.value;
      select.innerHTML = staff
        .map((s) => `<option value="${s.id}">${s.name} (${s.role})</option>`)
        .join('');
      if (prevVal && staff.some((s) => s.id === prevVal)) {
        select.value = prevVal;
      }
    }

    // 2. Filter Payment History by Date Range
    const filtered = salaries
      .filter((p) => Storage.inDateRange(p.date, from, to))
      .sort((a, b) => b.date.localeCompare(a.date));

    const totalPaid = filtered.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    document.getElementById('salTotalBadge').innerText = Storage.formatMoney(totalPaid);

    // 3. Render Staff-Wise Summary
    const summaryEl = document.getElementById('staffSummaryList');
    if (staff.length === 0) {
      summaryEl.innerHTML = `
        <div style="text-align:center; color:#6E7378; padding:16px 8px;">
          Abhi koi staff add nahi hai.
        </div>
      `;
    } else {
      summaryEl.innerHTML = staff
        .map((s) => {
          const paidToStaff = filtered
            .filter((p) => p.staffId === s.id)
            .reduce((sum, p) => sum + Number(p.amount || 0), 0);

          const remaining = s.monthly > 0 ? Math.max(0, s.monthly - paidToStaff) : 0;
          const subParts = [`${s.role}`];
          if (s.monthly > 0) subParts.push(`Monthly: ${Storage.formatMoney(s.monthly)}`);
          if (s.monthly > 0) subParts.push(`Baki: ${Storage.formatMoney(remaining)}`);

          return `
            <div class="list-row">
              <div style="flex:1;">
                <div class="list-title">${s.name}</div>
                <div class="list-sub">${subParts.join(' • ')}</div>
              </div>
              <div class="list-right">
                <span class="badge-green">Diya: ${Storage.formatMoney(paidToStaff)}</span>
                <button class="del-sm-btn" title="Remove Staff" onclick="SalaryModule.deleteStaff('${s.id}')">✕</button>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // 4. Render Payment History
    const histEl = document.getElementById('salaryHistoryList');
    if (filtered.length === 0) {
      histEl.innerHTML = `
        <div style="text-align:center; color:#6E7378; padding:20px 8px;">
          Is date range me koi salary payment nahi hai.
        </div>
      `;
      return;
    }

    histEl.innerHTML = filtered
      .map(
        (p) => `
      <div class="list-row">
        <div style="flex:1; min-width:0;">
          <div class="list-title">${p.staffName} • ${p.type}</div>
          <div class="list-sub">${p.date} • ${p.pay}${p.note ? ' • ' + p.note : ''}</div>
        </div>
        <div class="list-right">
          <span class="badge-red">${Storage.formatMoney(p.amount)}</span>
          <button class="del-sm-btn" title="Delete Entry" onclick="SalaryModule.deletePayment('${p.id}')">✕</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  function deleteStaff(staffId) {
    if (!confirm('Kya is staff ko list se hatana hai?')) return;
    const updated = Storage.getStaff().filter((s) => s.id !== staffId);
    Storage.saveStaff(updated);
    render();
  }

  function deletePayment(payId) {
    if (!confirm('Kya ye salary payment entry delete karni hai?')) return;
    const updated = Storage.getSalaries().filter((p) => p.id !== payId);
    Storage.saveSalaries(updated);
    render();
    if (window.HisabModule) HisabModule.render();
  }

  return {
    initDates,
    addStaff,
    paySalary,
    render,
    deleteStaff,
    deletePayment
  };
})();
