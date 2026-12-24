/* =========================================================
   SHOWARMA TIME — CENTRAL STORAGE & BACKUP MODULE
========================================================= */

window.Storage = (function () {
  const KEYS = {
    categories: 'st_pos_categories_v1',
    orders: 'st_pos_orders_v1',
    expenses: 'st_pos_expenses_v1',
    staff: 'st_pos_staff_v1',
    salaries: 'st_pos_salaries_v1',
    settings: 'st_pos_settings_v1'
  };

  const DEFAULT_CATEGORIES = [
    {
      id: 'burgers',
      name: 'Burgers',
      img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&auto=format&fit=crop&q=80',
      items: [
        { id: 'bg1', name: 'Crispy Zinger Burger', price: 120, diet: 'nonveg', isNew: true, img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&auto=format&fit=crop&q=80' },
        { id: 'bg2', name: 'Double Patty Cheese Burger', price: 165, diet: 'nonveg', isNew: false, img: 'https://images.unsplash.com/photo-1607013251379-e6eecfffe234?w=400&auto=format&fit=crop&q=80' },
        { id: 'bg3', name: 'Veg Aloo Tikki Burger', price: 69, diet: 'veg', isNew: false, img: 'https://images.unsplash.com/photo-1551782450-a2132b4ba21d?w=400&auto=format&fit=crop&q=80' }
      ]
    },
    {
      id: 'shawarma',
      name: 'Shawarma Rolls',
      img: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=400&auto=format&fit=crop&q=80',
      items: [
        { id: 'sh1', name: 'Classic Chicken Shawarma', price: 110, diet: 'nonveg', isNew: true, img: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=400&auto=format&fit=crop&q=80' },
        { id: 'sh2', name: 'Peri-Peri Cheese Shawarma', price: 145, diet: 'nonveg', isNew: false, img: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=400&auto=format&fit=crop&q=80' }
      ]
    },
    {
      id: 'pizza',
      name: 'Pizza',
      img: 'https://images.unsplash.com/photo-1664309641932-0e03e0771b97?w=400&auto=format&fit=crop&q=80',
      items: [
        { id: 'pz1', name: 'Margherita Cheese Pizza', price: 199, diet: 'veg', isNew: false, img: 'https://images.unsplash.com/photo-1664309641932-0e03e0771b97?w=400&auto=format&fit=crop&q=80' },
        { id: 'pz2', name: 'Smoked Chicken Pizza', price: 279, diet: 'nonveg', isNew: true, img: 'https://images.unsplash.com/photo-1682264788192-9abdec90c425?w=400&auto=format&fit=crop&q=80' }
      ]
    },
    {
      id: 'biryani',
      name: 'Biryani',
      img: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=400&auto=format&fit=crop&q=80',
      items: [
        { id: 'br1', name: 'Chicken Biryani (Half)', price: 140, diet: 'nonveg', isNew: false, img: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=400&auto=format&fit=crop&q=80' },
        { id: 'br2', name: 'Chicken Biryani (Full)', price: 230, diet: 'nonveg', isNew: false, img: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=400&auto=format&fit=crop&q=80' }
      ]
    },
    {
      id: 'beverages',
      name: 'Beverages',
      img: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400&auto=format&fit=crop&q=80',
      items: [
        { id: 'bv1', name: 'Chilled Coca-Cola', price: 45, diet: 'veg', isNew: false, img: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400&auto=format&fit=crop&q=80' },
        { id: 'bv2', name: 'Fresh Mint Lime Cooler', price: 60, diet: 'veg', isNew: false, img: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=400&auto=format&fit=crop&q=80' }
      ]
    },
    {
      id: 'sides',
      name: 'Sides',
      img: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=400&auto=format&fit=crop&q=80',
      items: [
        { id: 'sd1', name: 'Salted French Fries', price: 89, diet: 'veg', isNew: false, img: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=400&auto=format&fit=crop&q=80' }
      ]
    }
  ];

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(fallback));
    } catch (e) {
      return JSON.parse(JSON.stringify(fallback));
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  // Local YYYY-MM-DD (India timezone safe)
  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function monthStartISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}-01`;
  }

  function inDateRange(dateStr, fromStr, toStr) {
    if (!dateStr) return false;
    if (fromStr && dateStr < fromStr) return false;
    if (toStr && dateStr > toStr) return false;
    return true;
  }

  function formatMoney(num) {
    const val = Number(num) || 0;
    return 'Rs ' + val.toLocaleString('en-IN');
  }

  // Categories
  function getCategories() {
    return read(KEYS.categories, DEFAULT_CATEGORIES);
  }
  function saveCategories(list) {
    write(KEYS.categories, list);
  }

  // Orders / Sales
  function getOrders() {
    return read(KEYS.orders, []);
  }
  function saveOrders(list) {
    write(KEYS.orders, list);
  }

  // Expenses (Saman Kharch)
  function getExpenses() {
    return read(KEYS.expenses, []);
  }
  function saveExpenses(list) {
    write(KEYS.expenses, list);
  }

  // Staff & Salary
  function getStaff() {
    return read(KEYS.staff, []);
  }
  function saveStaff(list) {
    write(KEYS.staff, list);
  }

  function getSalaries() {
    return read(KEYS.salaries, []);
  }
  function saveSalaries(list) {
    write(KEYS.salaries, list);
  }

  // Settings (PIN & Token counter)
  function getSettings() {
    return read(KEYS.settings, { pin: '1234', nextToken: 101 });
  }
  function saveSettings(obj) {
    write(KEYS.settings, obj);
  }

  // Export JSON Backup
  function exportBackup() {
    const data = {
      app: 'Showarma Time POS',
      exportedAt: new Date().toISOString(),
      categories: getCategories(),
      orders: getOrders(),
      expenses: getExpenses(),
      staff: getStaff(),
      salaries: getSalaries(),
      settings: getSettings()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `showarma-time-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Restore JSON Backup
  function importBackup(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const data = JSON.parse(e.target.result);
        if (data.categories) saveCategories(data.categories);
        if (data.orders) saveOrders(data.orders);
        if (data.expenses) saveExpenses(data.expenses);
        if (data.staff) saveStaff(data.staff);
        if (data.salaries) saveSalaries(data.salaries);
        if (data.settings) saveSettings(data.settings);
        alert('Backup successfully restore ho gaya!');
        location.reload();
      } catch (err) {
        alert('Galat backup file hai!');
      }
    };
    reader.readAsText(file);
  }

  return {
    todayISO,
    monthStartISO,
    inDateRange,
    formatMoney,
    getCategories,
    saveCategories,
    getOrders,
    saveOrders,
    getExpenses,
    saveExpenses,
    getStaff,
    saveStaff,
    getSalaries,
    saveSalaries,
    getSettings,
    saveSettings,
    exportBackup,
    importBackup
  };
})();
