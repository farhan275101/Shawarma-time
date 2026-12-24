/* =========================================================
   SHOWARMA TIME — MENU, CATEGORIES & PHOTO MODULE
========================================================= */

window.MenuModule = (function () {
  let activeCat = 'home';
  let dietFilter = 'all';
  let addMode = 'item';
  let uploadedPhoto = '';
  let selectedDiet = 'nonveg';

  const DEFAULT_PHOTO =
    'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=400&auto=format&fit=crop&q=80';

  function resetToHome() {
    activeCat = 'home';
    dietFilter = 'all';
  }

  function selectCat(catId) {
    if (window.App) App.beep(520);
    activeCat = catId;
    dietFilter = 'all';
    renderSidebar();
    renderStage();
  }

  function setDietFilter(filter) {
    if (window.App) App.beep(500);
    dietFilter = filter;
    renderStage();
  }

  function renderSidebar() {
    const sb = document.getElementById('kioskSidebar');
    if (!sb) return;
    const cats = Storage.getCategories();

    sb.innerHTML =
      `
      <div class="side-brand">ST</div>
      <button class="side-item ${activeCat === 'home' ? 'active' : ''}" onclick="MenuModule.selectCat('home')">
        <img src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=200&auto=format&fit=crop&q=80" alt="Home" />
        <span>Home</span>
      </button>
    ` +
      cats
        .map(
          (c) => `
      <button class="side-item ${activeCat === c.id ? 'active' : ''}" onclick="MenuModule.selectCat('${c.id}')">
        <img src="${c.img || DEFAULT_PHOTO}" alt="${c.name}" />
        <span>${c.name}</span>
      </button>
    `
        )
        .join('');
  }

  function renderStage() {
    const stage = document.getElementById('kioskStage');
    if (!stage) return;
    const cats = Storage.getCategories();

    if (activeCat === 'home') {
      const popular = cats.flatMap((c) => c.items.slice(0, 2)).slice(0, 6);
      stage.innerHTML = `
        <h2 class="stage-title">Discover our Menu</h2>
        <div class="discover-grid">
          ${cats
            .map(
              (c) => `
            <div class="discover-card" onclick="MenuModule.selectCat('${c.id}')">
              <div class="discover-card-title">${c.name}</div>
              <img src="${c.img || DEFAULT_PHOTO}" alt="${c.name}" />
            </div>
          `
            )
            .join('')}
        </div>

        <h3 style="font-size:16px; font-weight:800; margin-bottom:10px;">Popular Items</h3>
        <div class="items-grid">
          ${popular.map((item) => renderItemTile(item)).join('')}
        </div>
      `;
    } else {
      const cat = cats.find((c) => c.id === activeCat);
      if (!cat) {
        activeCat = 'home';
        renderStage();
        return;
      }

      const items = cat.items.filter(
        (i) => dietFilter === 'all' || i.diet === dietFilter
      );

      stage.innerHTML = `
        <h2 class="stage-title">${cat.name}</h2>
        <div class="sub-caption">Browse between categories below</div>
        <div class="filter-row">
          <button class="filter-pill ${dietFilter === 'all' ? 'active' : ''}" onclick="MenuModule.setDietFilter('all')">All</button>
          <button class="filter-pill ${dietFilter === 'veg' ? 'active' : ''}" onclick="MenuModule.setDietFilter('veg')">Veg</button>
          <button class="filter-pill ${dietFilter === 'nonveg' ? 'active' : ''}" onclick="MenuModule.setDietFilter('nonveg')">Chicken / Non-Veg</button>
        </div>

        <div class="items-grid">
          ${items.map((item) => renderItemTile(item)).join('')}
        </div>
      `;
    }
  }

  function renderItemTile(item) {
    const qty = window.OrderModule ? OrderModule.getItemQty(item.id) : 0;
    const priceLabel = item.variants
      ? item.variants.map((v) => `${v.label[0]}: Rs ${v.price}`).join(' / ')
      : `Rs ${item.price}`;

    return `
      <div class="item-tile ${qty > 0 ? 'in-cart' : ''}" onclick="MenuModule.tapItem('${item.id}')">
        ${qty > 0 ? `<div class="tile-qty">${qty}</div>` : ''}
        <div class="tile-img-wrap">
          <img src="${item.img || DEFAULT_PHOTO}" alt="${item.name}" />
        </div>
        <div class="tile-meta-row">
          <div class="tile-name">${item.name}</div>
          <span class="fssai ${item.diet || 'nonveg'}"></span>
        </div>
        <div class="tile-price">${priceLabel}</div>
      </div>
    `;
  }

  function findItem(itemId) {
    const cats = Storage.getCategories();
    for (const c of cats) {
      const found = c.items.find((i) => i.id === itemId);
      if (found) return { cat: c, item: found };
    }
    return null;
  }

  function tapItem(itemId) {
    const res = findItem(itemId);
    if (!res) return;
    const item = res.item;

    if (item.variants && item.variants.length > 0) {
      if (window.App) App.beep(580);
      openVariantSheet(item);
    } else {
      if (window.OrderModule) {
        OrderModule.addItem(item, '', Number(item.price));
      }
    }
  }

  function openVariantSheet(item) {
    let sheet = document.getElementById('variantDynamicModal');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.id = 'variantDynamicModal';
      sheet.className = 'modal-bg';
      sheet.onclick = function (e) {
        if (e.target === sheet) sheet.classList.remove('open');
      };
      document.body.appendChild(sheet);
    }

    sheet.innerHTML = `
      <div class="modal-sheet">
        <div class="row-between" style="margin-bottom:12px;">
          <h3 class="modal-title" style="margin:0;">${item.name}</h3>
          <button class="btn-soft-sm" onclick="document.getElementById('variantDynamicModal').classList.remove('open')">Close</button>
        </div>
        <p class="modal-sub">Size chunein:</p>
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${item.variants
            .map(
              (v, idx) => `
            <button class="btn-outline row-between" style="width:100%; padding:15px 16px; font-size:15px;"
              onclick="MenuModule.pickVariant('${item.id}', ${idx})">
              <span>${v.label}</span>
              <span style="color:#264F36; font-weight:800;">Rs ${v.price}</span>
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `;
    sheet.classList.add('open');
  }

  function pickVariant(itemId, vIdx) {
    const res = findItem(itemId);
    if (!res) return;
    const v = res.item.variants[vIdx];
    const sheet = document.getElementById('variantDynamicModal');
    if (sheet) sheet.classList.remove('open');
    if (window.OrderModule) {
      OrderModule.addItem(res.item, v.label, Number(v.price));
    }
  }

  // =========================================================
  // OWNER MENU MANAGER (ADD / DELETE CATEGORIES & ITEMS)
  // =========================================================

  function renderOwnerManager() {
    const box = document.getElementById('ownerMenuManager');
    if (!box) return;
    const cats = Storage.getCategories();

    box.innerHTML = cats
      .map(
        (c) => `
      <div style="margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid var(--border);">
        <div class="row-between" style="margin-bottom:8px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <img src="${c.img || DEFAULT_PHOTO}" style="width:36px; height:36px; border-radius:8px; object-fit:cover;" />
            <div>
              <div class="list-title">${c.name}</div>
              <div class="list-sub">${c.items.length} items</div>
            </div>
          </div>
          <button class="del-sm-btn" title="Delete Category" onclick="MenuModule.deleteCategory('${c.id}')">✕</button>
        </div>

        <div style="padding-left:12px;">
          ${c.items
            .map((item) => {
              const rate = item.variants
                ? item.variants.map((v) => `${v.label}: Rs ${v.price}`).join(', ')
                : `Rs ${item.price}`;
              return `
              <div class="list-row">
                <div style="display:flex; align-items:center; gap:10px;">
                  <img src="${item.img || DEFAULT_PHOTO}" style="width:34px; height:34px; border-radius:7px; object-fit:cover;" />
                  <div>
                    <div class="list-title">${item.name}</div>
                    <div class="list-sub">${rate}</div>
                  </div>
                </div>
                <button class="del-sm-btn" onclick="MenuModule.deleteItem('${c.id}', '${item.id}')">✕</button>
              </div>
            `;
            })
            .join('')}
        </div>
      </div>
    `
      )
      .join('');
  }

  function openAddModal(mode) {
    addMode = mode;
    const cats = Storage.getCategories();
    const isCat = mode === 'category';

    if (!isCat && cats.length === 0) {
      alert('Pehle ek Category banayein!');
      return;
    }

    document.getElementById('addMenuTitle').innerText = isCat
      ? 'Nayi Category Add Karein'
      : 'Naya Item Add Karein';
    document.getElementById('addMenuCatRow').style.display = isCat ? 'none' : 'block';
    document.getElementById('addMenuItemFields').style.display = isCat ? 'none' : 'block';

    const select = document.getElementById('addMenuCatSelect');
    select.innerHTML = cats
      .map((c) => `<option value="${c.id}">${c.name}</option>`)
      .join('');

    document.getElementById('addMenuName').value = '';
    document.getElementById('addMenuPrice').value = '';
    uploadedPhoto = DEFAULT_PHOTO;
    document.getElementById('menuPhotoPreview').src = uploadedPhoto;
    setDiet('nonveg');

    document.getElementById('addMenuModal').classList.add('open');
  }

  function setDiet(diet) {
    selectedDiet = diet;
    document.getElementById('menuDietNonVeg').classList.toggle('active', diet === 'nonveg');
    document.getElementById('menuDietVeg').classList.toggle('active', diet === 'veg');
  }

  function handlePhoto(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        const canvas = document.createElement('canvas');
        canvas.width = 240;
        canvas.height = 240;
        const ctx = canvas.getContext('2d');
        const min = Math.min(img.width, img.height);
        ctx.drawImage(
          img,
          (img.width - min) / 2,
          (img.height - min) / 2,
          min,
          min,
          0,
          0,
          240,
          240
        );
        uploadedPhoto = canvas.toDataURL('image/jpeg', 0.8);
        document.getElementById('menuPhotoPreview').src = uploadedPhoto;
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function saveMenuEntry() {
    const name = document.getElementById('addMenuName').value.trim();
    if (!name) {
      alert('Naam zaroor likhein!');
      return;
    }

    const cats = Storage.getCategories();

    if (addMode === 'category') {
      cats.push({
        id: 'cat-' + Date.now(),
        name,
        img: uploadedPhoto,
        items: []
      });
    } else {
      const price = Number(document.getElementById('addMenuPrice').value);
      if (!price || price <= 0) {
        alert('Sahi rate (Rs) likhein!');
        return;
      }
      const catId = document.getElementById('addMenuCatSelect').value;
      const target = cats.find((c) => c.id === catId);
      if (target) {
        target.items.push({
          id: 'item-' + Date.now(),
          name,
          price,
          diet: selectedDiet,
          img: uploadedPhoto
        });
      }
    }

    Storage.saveCategories(cats);
    if (window.App) App.closeModal('addMenuModal');
    renderSidebar();
    renderStage();
    renderOwnerManager();
  }

  function deleteCategory(catId) {
    if (!confirm('Kya ye puri category delete karni hai?')) return;
    const cats = Storage.getCategories().filter((c) => c.id !== catId);
    Storage.saveCategories(cats);
    if (activeCat === catId) activeCat = 'home';
    renderSidebar();
    renderStage();
    renderOwnerManager();
  }

  function deleteItem(catId, itemId) {
    const cats = Storage.getCategories();
    const cat = cats.find((c) => c.id === catId);
    if (!cat) return;
    cat.items = cat.items.filter((i) => i.id !== itemId);
    Storage.saveCategories(cats);
    renderStage();
    renderOwnerManager();
  }

  return {
    resetToHome,
    selectCat,
    setDietFilter,
    renderSidebar,
    renderStage,
    tapItem,
    pickVariant,
    renderOwnerManager,
    openAddModal,
    setDiet,
    handlePhoto,
    saveMenuEntry,
    deleteCategory,
    deleteItem
  };
})();
