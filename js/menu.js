/* =========================================================
   SHOWARMA TIME — CLEAN MENU, PHOTO & RATE EDIT MODULE
========================================================= */

window.MenuModule = (function () {
  let activeCat = 'home';
  let addMode = 'item'; // 'category' | 'item' | 'edit-item'
  let editTarget = null;
  let uploadedPhoto = '';

  const DEFAULT_PHOTO =
    'https://images.unsplash.com/photo-1666819615040-eff5e52c778a?w=400&auto=format&fit=crop&q=80';

  function resetToHome() {
    activeCat = 'home';
  }

  function selectCat(catId) {
    if (window.App) App.beep(520);
    activeCat = catId;
    renderSidebar();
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
      `;
    } else {
      const cat = cats.find((c) => c.id === activeCat);
      if (!cat) {
        activeCat = 'home';
        renderStage();
        return;
      }

      stage.innerHTML = `
        <h2 class="stage-title">${cat.name}</h2>
        <div class="items-grid">
          ${cat.items.map((item) => renderItemTile(item)).join('')}
        </div>
      `;
    }
  }

  function renderItemTile(item) {
    const qty = window.OrderModule ? OrderModule.getItemQty(item.id) : 0;
    const priceLabel = item.variants
      ? item.variants.map((v) => `${v.label}: Rs ${v.price}`).join(' / ')
      : `Rs ${item.price}`;

    return `
      <div class="item-tile ${qty > 0 ? 'in-cart' : ''}" onclick="MenuModule.tapItem('${item.id}')">
        ${qty > 0 ? `<div class="tile-qty">${qty}</div>` : ''}
        <div class="tile-img-wrap">
          <img src="${item.img || DEFAULT_PHOTO}" alt="${item.name}" />
        </div>
        <div class="tile-name">${item.name}</div>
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
              <span style="color:#264F36; font-weight:700;">Rs ${v.price}</span>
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
  // OWNER MENU & RATE MANAGER (ADD / EDIT RATE / DELETE)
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
            <img src="${c.img || DEFAULT_PHOTO}" style="width:36px; height:36px; border-radius:50%; object-fit:cover;" />
            <div>
              <div class="list-title">${c.name}</div>
              <div class="list-sub">${c.items.length} items</div>
            </div>
          </div>
          <button class="del-sm-btn" title="Delete Category" onclick="MenuModule.deleteCategory('${c.id}')">✕</button>
        </div>

        <div style="padding-left:10px;">
          ${c.items
            .map((item) => {
              const rate = item.variants
                ? item.variants.map((v) => `${v.label}: Rs ${v.price}`).join(' | ')
                : `Rs ${item.price}`;
              return `
              <div class="list-row">
                <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
                  <img src="${item.img || DEFAULT_PHOTO}" style="width:34px; height:34px; border-radius:50%; object-fit:cover; flex-shrink:0;" />
                  <div style="min-width:0;">
                    <div class="list-title">${item.name}</div>
                    <div class="list-sub">${rate}</div>
                  </div>
                </div>
                <div class="list-right">
                  <button class="btn-soft-sm" onclick="MenuModule.openEditItemModal('${c.id}', '${item.id}')">Edit</button>
                  <button class="del-sm-btn" onclick="MenuModule.deleteItem('${c.id}', '${item.id}')">✕</button>
                </div>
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

  function populateCatSelect(selectedCatId) {
    const cats = Storage.getCategories();
    const select = document.getElementById('addMenuCatSelect');
    select.innerHTML = cats
      .map((c) => `<option value="${c.id}">${c.name}</option>`)
      .join('');
    if (selectedCatId) select.value = selectedCatId;
  }

  function openAddModal(mode) {
    addMode = mode;
    editTarget = null;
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

    if (!isCat) populateCatSelect(cats[0].id);

    document.getElementById('addMenuName').value = '';
    uploadedPhoto = DEFAULT_PHOTO;
    document.getElementById('menuPhotoPreview').src = uploadedPhoto;

    const fieldsBox = document.getElementById('addMenuItemFields');
    if (isCat) {
      fieldsBox.innerHTML = '';
    } else {
      fieldsBox.innerHTML = `
        <div class="form-grid">
          <input type="number" id="addMenuPrice" class="input" placeholder="Rate Rs (e.g. 80)" />
          <input type="number" id="addMenuLargePrice" class="input" placeholder="Large Rate (Optional)" />
        </div>
      `;
    }

    document.getElementById('addMenuModal').classList.add('open');
  }

  function openEditItemModal(catId, itemId) {
    const cats = Storage.getCategories();
    const cat = cats.find((c) => c.id === catId);
    const item = cat ? cat.items.find((i) => i.id === itemId) : null;
    if (!item) return;

    addMode = 'edit-item';
    editTarget = { catId, itemId };

    document.getElementById('addMenuTitle').innerText = 'Item & Rate Edit Karein';
    document.getElementById('addMenuCatRow').style.display = 'block';
    populateCatSelect(catId);

    document.getElementById('addMenuName').value = item.name;
    uploadedPhoto = item.img || DEFAULT_PHOTO;
    document.getElementById('menuPhotoPreview').src = uploadedPhoto;

    const fieldsBox = document.getElementById('addMenuItemFields');
    if (item.variants && item.variants.length > 0) {
      fieldsBox.innerHTML = item.variants
        .map(
          (v) => `
          <div class="row-between" style="margin-bottom:10px;">
            <span style="font-size:13px; font-weight:600; min-width:85px;">${v.label} Rate</span>
            <input type="number" class="input variant-edit-price" data-label="${v.label}" value="${v.price}" style="margin-bottom:0;" />
          </div>
        `
        )
        .join('');
    } else {
      fieldsBox.innerHTML = `
        <div class="row-between" style="margin-bottom:12px;">
          <span style="font-size:13px; font-weight:600; min-width:85px;">Rate (Rs)</span>
          <input type="number" id="addMenuPrice" class="input" value="${item.price}" style="margin-bottom:0;" />
        </div>
      `;
    }

    document.getElementById('addMenuModal').classList.add('open');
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
    } else if (addMode === 'item') {
      const price = Number(document.getElementById('addMenuPrice').value);
      const largePrice = Number(document.getElementById('addMenuLargePrice').value);

      if (!price || price <= 0) {
        alert('Sahi rate (Rs) likhein!');
        return;
      }

      const catId = document.getElementById('addMenuCatSelect').value;
      const target = cats.find((c) => c.id === catId);
      if (target) {
        const newItem = {
          id: 'item-' + Date.now(),
          name,
          img: uploadedPhoto
        };
        if (largePrice > 0) {
          newItem.variants = [
            { label: 'Small', price: price },
            { label: 'Large', price: largePrice }
          ];
        } else {
          newItem.price = price;
        }
        target.items.push(newItem);
      }
    } else if (addMode === 'edit-item' && editTarget) {
      const oldCat = cats.find((c) => c.id === editTarget.catId);
      const itemIdx = oldCat ? oldCat.items.findIndex((i) => i.id === editTarget.itemId) : -1;
      if (itemIdx === -1) return;

      const item = oldCat.items[itemIdx];
      item.name = name;
      item.img = uploadedPhoto;

      const variantInputs = document.querySelectorAll('.variant-edit-price');
      if (variantInputs.length > 0) {
        const updatedVars = [];
        for (const inp of variantInputs) {
          const val = Number(inp.value);
          if (!val || val <= 0) {
            alert('Sabhi sizes ka sahi rate likhein!');
            return;
          }
          updatedVars.push({ label: inp.dataset.label, price: val });
        }
        item.variants = updatedVars;
      } else {
        const price = Number(document.getElementById('addMenuPrice').value);
        if (!price || price <= 0) {
          alert('Sahi rate (Rs) likhein!');
          return;
        }
        item.price = price;
      }

      const newCatId = document.getElementById('addMenuCatSelect').value;
      if (newCatId !== editTarget.catId) {
        oldCat.items.splice(itemIdx, 1);
        const newCat = cats.find((c) => c.id === newCatId);
        if (newCat) newCat.items.push(item);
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
    renderSidebar,
    renderStage,
    tapItem,
    pickVariant,
    renderOwnerManager,
    openAddModal,
    openEditItemModal,
    handlePhoto,
    saveMenuEntry,
    deleteCategory,
    deleteItem
  };
})();
