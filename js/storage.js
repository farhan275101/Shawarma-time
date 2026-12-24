/* =========================================================
   SHOWARMA TIME — CENTRAL STORAGE & REAL MENU MODULE
========================================================= */

window.Storage = (function () {
  const KEYS = {
    categories: 'st_pos_categories_v2',
    orders: 'st_pos_orders_v1',
    expenses: 'st_pos_expenses_v1',
    staff: 'st_pos_staff_v1',
    salaries: 'st_pos_salaries_v1',
    settings: 'st_pos_settings_v1'
  };

  const IMG = {
    shawarma: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=400&auto=format&fit=crop&q=80',
    shawarmaCheese: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=400&auto=format&fit=crop&q=80',
    pizzaVeg: 'https://images.unsplash.com/photo-1664309641932-0e03e0771b97?w=400&auto=format&fit=crop&q=80',
    pizzaChicken: 'https://images.unsplash.com/photo-1682264788192-9abdec90c425?w=400&auto=format&fit=crop&q=80',
    pizzaPaneer: 'https://images.unsplash.com/photo-1606674727310-6d55b6960d8f?w=400&auto=format&fit=crop&q=80',
    burgerChicken: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&auto=format&fit=crop&q=80',
    burgerDouble: 'https://images.unsplash.com/photo-1607013251379-e6eecfffe234?w=400&auto=format&fit=crop&q=80',
    burgerVeg: 'https://images.unsplash.com/photo-1551782450-a2132b4ba21d?w=400&auto=format&fit=crop&q=80',
    nuggets: 'https://plus.unsplash.com/premium_photo-1775617412626-452ab080f82e?w=400&auto=format&fit=crop&q=80',
    crispyChicken: 'https://plus.unsplash.com/premium_photo-1683657860186-6afce5df3c0a?w=400&auto=format&fit=crop&q=80',
    biryani: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=400&auto=format&fit=crop&q=80',
    fries: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=400&auto=format&fit=crop&q=80',
    juice: 'https://images.unsplash.com/photo-1661832069381-548d1972eacb?w=400&auto=format&fit=crop&q=80',
    drink: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=400&auto=format&fit=crop&q=80'
  };

  const DEFAULT_CATEGORIES = [
    {
      id: 'shawarma',
      name: 'Shawarma',
      img: IMG.shawarma,
      items: [
        { id: 'sh1', name: 'Shawarma', diet: 'nonveg', img: IMG.shawarma, variants: [{ label: 'Small', price: 60 }, { label: 'Large', price: 90 }] },
        { id: 'sh2', name: 'Shawarma With Cheese', diet: 'nonveg', img: IMG.shawarmaCheese, variants: [{ label: 'Small', price: 70 }, { label: 'Large', price: 100 }] },
        { id: 'sh3', name: 'Shawarma Arabic', diet: 'nonveg', price: 120, img: IMG.shawarma },
        { id: 'sh4', name: 'Extra Cheese', diet: 'veg', price: 10, img: IMG.shawarmaCheese }
      ]
    },
    {
      id: 'pizza',
      name: 'Pizza',
      img: IMG.pizzaVeg,
      items: [
        { id: 'pz1', name: 'Paneer Pizza', diet: 'veg', img: IMG.pizzaPaneer, variants: [{ label: 'Small', price: 150 }, { label: 'Large', price: 210 }] },
        { id: 'pz2', name: 'Chicken Pizza', diet: 'nonveg', img: IMG.pizzaChicken, variants: [{ label: 'Small', price: 160 }, { label: 'Large', price: 230 }] },
        { id: 'pz3', name: 'Maxicon Pizza', diet: 'veg', img: IMG.pizzaPaneer, variants: [{ label: 'Small', price: 170 }, { label: 'Large', price: 240 }] },
        { id: 'pz4', name: 'Italian Pizza', diet: 'veg', img: IMG.pizzaVeg, variants: [{ label: 'Small', price: 210 }, { label: 'Large', price: 290 }] },
        { id: 'pz5', name: 'Veg Pizza', diet: 'veg', img: IMG.pizzaVeg, variants: [{ label: 'Small', price: 130 }, { label: 'Large', price: 190 }] },
        { id: 'pz6', name: 'Corn Pizza', diet: 'veg', img: IMG.pizzaPaneer, variants: [{ label: 'Small', price: 150 }, { label: 'Large', price: 210 }] },
        { id: 'pz7', name: 'Extra Cheese (Pizza)', diet: 'veg', price: 20, img: IMG.pizzaVeg }
      ]
    },
    {
      id: 'burger',
      name: 'Burger',
      img: IMG.burgerChicken,
      items: [
        { id: 'bg1', name: 'Chicken Crispy Burger', diet: 'nonveg', price: 80, img: IMG.burgerDouble },
        { id: 'bg2', name: 'Chicken Burger', diet: 'nonveg', price: 70, img: IMG.burgerChicken },
        { id: 'bg3', name: 'Veg Burger', diet: 'veg', price: 60, img: IMG.burgerVeg },
        { id: 'bg4', name: 'Egg Burger', diet: 'nonveg', price: 50, img: IMG.burgerChicken }
      ]
    },
    {
      id: 'others',
      name: "Other's",
      img: IMG.biryani,
      items: [
        { id: 'ot1', name: 'Chicken Nuggets', diet: 'nonveg', price: 200, img: IMG.nuggets },
        { id: 'ot2', name: 'Crispy Chicken', diet: 'nonveg', price: 60, img: IMG.crispyChicken },
        { id: 'ot3', name: 'Chicken Biryani', diet: 'nonveg', img: IMG.biryani, variants: [{ label: 'Half', price: 90 }, { label: 'Full', price: 150 }] },
        { id: 'ot4', name: 'French Fries', diet: 'veg', price: 50, img: IMG.fries },
        { id: 'ot5', name: 'Juice Araisi', diet: 'veg', price: 60, img: IMG.juice },
        { id: 'ot6', name: 'Ketchup Box', diet: 'veg', price: 5, img: IMG.fries },
        { id: 'ot7', name: 'Garlic Sauce', diet: 'veg', price: 5, img: IMG.drink }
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

  function getCategories() {
    return read(KEYS.categories, DEFAULT_CATEGORIES);
  }
  function saveCategories(list) {
    write(KEYS.categories, list);
  }

  function getOrders() {
    return read(KEYS.orders, []);
  }
  function saveOrders(list) {
    write(KEYS.orders, list);
  }

  function getExpenses() {
    return read(KEYS.expenses, []);
  }
  function saveExpenses(list) {
    write(KEYS.expenses, list);
  }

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

  function getSettings() {
    return read(KEYS.settings, { pin: '1234', nextToken: 101 });
  }
  function saveSettings(obj) {
    write(KEYS.settings, obj);
  }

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
