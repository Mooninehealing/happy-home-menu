const storageKey = "happy-home-menu-dishes-v3";
const categoryStorageKey = "happy-home-menu-categories-v2";
const receiptStorageKey = "happy-home-menu-receipts-v2";
const deletedReceiptStorageKey = "happy-home-menu-deleted-receipts-v1";
const backupVersion = 1;
const starterDishes = [];
const defaultCategories = ["肉类", "鱼类", "菜类", "快餐"];

let dishes = loadDishes();
let foodCategories = loadCategories();
let activeCategory = "";
let showFavoritesOnly = false;
let order = [];
let receipts = loadReceipts();
let pendingReceipt = null;
let croppedPhoto = "";
let cropImage = null;
let cropState = {
  zoom: 1,
  x: 0,
  y: 0
};

const dishGrid = document.querySelector("#dishGrid");
const categoryTabs = document.querySelector("#categoryTabs");
const searchInput = document.querySelector("#searchInput");
const orderList = document.querySelector("#orderList");
const orderEmpty = document.querySelector("#orderEmpty");
const orderCount = document.querySelector("#orderCount");
const clearOrder = document.querySelector("#clearOrder");
const placeOrder = document.querySelector("#placeOrder");
const exportBackup = document.querySelector("#exportBackup");
const importBackup = document.querySelector("#importBackup");
const backupStatus = document.querySelector("#backupStatus");
const noResults = document.querySelector("#noResults");
const dishDialog = document.querySelector("#dishDialog");
const dishForm = document.querySelector("#dishForm");
const openDishDialog = document.querySelector("#openDishDialog");
const closeDishDialog = document.querySelector("#closeDishDialog");
const categoryOptions = document.querySelector("#categoryOptions");
const newCategoryInput = document.querySelector("#newCategoryInput");
const addCategoryButton = document.querySelector("#addCategoryButton");
const photoPreview = document.querySelector("#photoPreview");
const cropDialog = document.querySelector("#cropDialog");
const cropCanvas = document.querySelector("#cropCanvas");
const cropZoom = document.querySelector("#cropZoom");
const cropX = document.querySelector("#cropX");
const cropY = document.querySelector("#cropY");
const applyCrop = document.querySelector("#applyCrop");
const cancelCrop = document.querySelector("#cancelCrop");
const receiptDialog = document.querySelector("#receiptDialog");
const closeReceipt = document.querySelector("#closeReceipt");
const receiptDate = document.querySelector("#receiptDate");
const receiptTime = document.querySelector("#receiptTime");
const receiptStamp = document.querySelector("#receiptStamp");
const receiptItems = document.querySelector("#receiptItems");
const receiptTotal = document.querySelector("#receiptTotal");
const saveReceipt = document.querySelector("#saveReceipt");
const themeToggle = document.querySelector("#themeToggle");

function loadDishes() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return starterDishes;

  try {
    return JSON.parse(saved);
  } catch {
    return starterDishes;
  }
}

function saveDishes() {
  localStorage.setItem(storageKey, JSON.stringify(dishes));
}

function loadReceipts() {
  const saved = localStorage.getItem(receiptStorageKey);
  if (!saved) return [];

  try {
    const parsedReceipts = JSON.parse(saved);
    return Array.isArray(parsedReceipts) ? parsedReceipts : [];
  } catch {
    return [];
  }
}

function loadDeletedReceipts() {
  const saved = localStorage.getItem(deletedReceiptStorageKey);
  if (!saved) return [];

  try {
    const parsedReceipts = JSON.parse(saved);
    return Array.isArray(parsedReceipts) ? parsedReceipts : [];
  } catch {
    return [];
  }
}

function saveReceipts() {
  localStorage.setItem(receiptStorageKey, JSON.stringify(receipts));
}

function saveDeletedReceipts(deletedReceipts) {
  localStorage.setItem(deletedReceiptStorageKey, JSON.stringify(deletedReceipts));
}

function loadCategories() {
  const saved = localStorage.getItem(categoryStorageKey);
  if (!saved) return defaultCategories;

  try {
    const categories = JSON.parse(saved);
    return Array.isArray(categories) && categories.length ? categories : defaultCategories;
  } catch {
    return defaultCategories;
  }
}

function saveCategories() {
  localStorage.setItem(categoryStorageKey, JSON.stringify(foodCategories));
}

function getCategories() {
  return foodCategories;
}

function renderTabs() {
  const categoryButtons = getCategories()
    .map((category) => `
      <button class="tab" type="button" aria-pressed="${activeCategory === category}" data-category="${escapeHtml(category)}">
        ${escapeHtml(category)}
      </button>
    `)
    .join("");

  categoryTabs.innerHTML = `
    <button class="tab" type="button" aria-pressed="${!showFavoritesOnly && !activeCategory}" data-clear-filters>
      全部
    </button>
    <button class="tab" type="button" aria-pressed="${showFavoritesOnly}" data-favorites-filter>
      收藏
    </button>
    ${categoryButtons}
  `;
}

function renderCategoryOptions(selectedCategories = getSelectedFormCategories()) {
  categoryOptions.innerHTML = foodCategories
    .map((category) => `
      <div class="check-card">
        <label>
          <input name="categories" type="checkbox" value="${escapeHtml(category)}" ${selectedCategories.includes(category) ? "checked" : ""}>
          <span>${escapeHtml(category)}</span>
        </label>
        ${defaultCategories.includes(category) ? "" : `<button class="category-delete" type="button" aria-label="删除分类${escapeHtml(category)}" data-delete-category="${escapeHtml(category)}">删除</button>`}
      </div>
    `)
    .join("");
}

function getFilteredDishes() {
  const search = searchInput.value.trim().toLowerCase();

  return dishes.filter((dish) => {
    const dishCategories = normalizeCategories(dish);
    const categoryMatch = !activeCategory || dishCategories.includes(activeCategory);

    const favoriteMatch = !showFavoritesOnly || dish.favorite;

    const searchable = [
      dish.name,
      ...dishCategories,
      dish.description,
      dish.time,
      dish.price,
      ...(dish.tags || [])
    ].join(" ").toLowerCase();

    return categoryMatch && favoriteMatch && searchable.includes(search);
  });
}

function renderDishes() {
  const filteredDishes = getFilteredDishes();

  dishGrid.innerHTML = filteredDishes
    .map((dish) => `
      <article class="dish-card">
        ${dish.photo ? `<img class="dish-card__photo" src="${escapeHtml(dish.photo)}" alt="${escapeHtml(dish.name)}">` : ""}
        <div class="dish-card__top">
          <div class="dish-card__categories">
            ${renderCategoryBadges(dish)}
          </div>
          <div class="dish-card__actions">
            <button class="favorite" type="button" aria-label="切换${escapeHtml(dish.name)}的收藏状态" data-favorite="${escapeHtml(dish.id)}">
              ${dish.favorite ? "★" : "☆"}
            </button>
            <button class="delete-dish" type="button" aria-label="删除${escapeHtml(dish.name)}" data-delete="${escapeHtml(dish.id)}">删除</button>
          </div>
        </div>
        <div>
          <h3>${escapeHtml(dish.name)}</h3>
          ${dish.description ? `<p>${escapeHtml(dish.description)}</p>` : ""}
          <div class="dish-meta">
            ${dish.time ? `<span>${escapeHtml(dish.time)}</span>` : ""}
            ${(dish.tags || []).slice(0, 2).map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}
          </div>
        </div>
        <div class="dish-card__footer ${dish.price ? "" : "dish-card__footer--no-price"}">
          ${dish.price ? `<span class="price">${formatPrice(dish.price)}</span>` : ""}
          <button class="button" type="button" data-add="${escapeHtml(dish.id)}">加入</button>
        </div>
      </article>
    `)
    .join("");

  noResults.textContent = dishes.length
    ? "暂时没有符合条件的菜。换个筛选试试，或者添加一道新菜。"
    : "菜单还是空的。添加第一道菜吧。";
  noResults.style.display = filteredDishes.length ? "none" : "block";
}

function formatPrice(price) {
  const normalizedPrice = String(price).trim();
  if (!normalizedPrice) return "";
  return normalizedPrice.startsWith("¥") ? normalizedPrice : `¥${normalizedPrice}`;
}

function renderOrder() {
  orderList.innerHTML = order
    .map((dishId) => {
      const dish = dishes.find((item) => item.id === dishId);
      if (!dish) return "";

      return `
        <li>
          <span>${escapeHtml(dish.name)}</span>
          <button class="remove-item" type="button" aria-label="移除${escapeHtml(dish.name)}" data-remove="${escapeHtml(dish.id)}">×</button>
        </li>
      `;
    })
    .join("");

  orderEmpty.style.display = order.length ? "none" : "block";
  orderCount.textContent = order.length;
  placeOrder.disabled = !order.length;
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "dish";
}

function normalizeCategories(dish) {
  if (Array.isArray(dish.categories)) return dish.categories;
  if (dish.category) return [dish.category];
  return [];
}

function renderCategoryBadges(dish) {
  const categories = normalizeCategories(dish);

  if (!categories.length) {
    return `<span class="dish-card__category">未分类</span>`;
  }

  return categories
    .map((category) => `<span class="dish-card__category">${escapeHtml(category)}</span>`)
    .join("");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

categoryTabs.addEventListener("click", (event) => {
  const clearButton = event.target.closest("[data-clear-filters]");
  const favoritesButton = event.target.closest("[data-favorites-filter]");
  const categoryButton = event.target.closest("[data-category]");

  if (clearButton) {
    activeCategory = "";
    showFavoritesOnly = false;
  }

  if (favoritesButton) {
    showFavoritesOnly = !showFavoritesOnly;
  }

  if (categoryButton) {
    const category = categoryButton.dataset.category;
    activeCategory = activeCategory === category ? "" : category;
    showFavoritesOnly = false;
  }

  renderTabs();
  renderDishes();
});

searchInput.addEventListener("input", renderDishes);

dishGrid.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add]");
  const favoriteButton = event.target.closest("[data-favorite]");
  const deleteButton = event.target.closest("[data-delete]");

  if (addButton) {
    order.push(addButton.dataset.add);
    renderOrder();
  }

  if (favoriteButton) {
    const dish = dishes.find((item) => item.id === favoriteButton.dataset.favorite);
    dish.favorite = !dish.favorite;
    saveDishes();
    renderTabs();
    renderDishes();
  }

  if (deleteButton) {
    const dishId = deleteButton.dataset.delete;
    dishes = dishes.filter((dish) => dish.id !== dishId);
    order = order.filter((orderedDishId) => orderedDishId !== dishId);
    saveDishes();
    renderOrder();
    renderTabs();
    renderDishes();
  }
});

orderList.addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-remove]");
  if (!removeButton) return;
  const index = order.indexOf(removeButton.dataset.remove);
  order.splice(index, 1);
  renderOrder();
});

clearOrder.addEventListener("click", () => {
  order = [];
  renderOrder();
});

exportBackup.addEventListener("click", () => {
  const backup = {
    app: "快乐小家",
    version: backupVersion,
    exportedAt: new Date().toISOString(),
    dishes,
    categories: foodCategories,
    receipts,
    deletedReceipts: loadDeletedReceipts()
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `快乐小家-备份-${getTodayInputValue()}.json`;
  link.click();
  URL.revokeObjectURL(url);
  setBackupStatus("备份已导出。");
});

importBackup.addEventListener("change", async () => {
  const file = importBackup.files[0];
  if (!file) return;

  try {
    const backup = JSON.parse(await file.text());
    restoreBackup(backup);
    setBackupStatus("备份已导入。");
  } catch {
    setBackupStatus("导入失败：请选择有效的备份文件。");
  } finally {
    importBackup.value = "";
  }
});

placeOrder.addEventListener("click", () => {
  const receipt = buildReceiptFromOrder();
  if (!receipt.items.length) return;

  pendingReceipt = receipt;
  receiptDate.value = getTodayInputValue();
  receiptTime.value = "";
  renderReceiptPreview(pendingReceipt);
  receiptDialog.showModal();
});

closeReceipt.addEventListener("click", () => {
  receiptDialog.close();
  pendingReceipt = null;
});

receiptDate.addEventListener("change", () => {
  if (!pendingReceipt) return;
  pendingReceipt.date = receiptDate.value;
  renderReceiptPreview(pendingReceipt);
});

receiptTime.addEventListener("change", () => {
  if (!pendingReceipt) return;
  pendingReceipt.time = receiptTime.value;
  renderReceiptPreview(pendingReceipt);
});

saveReceipt.addEventListener("click", () => {
  if (!pendingReceipt) return;

  const receipt = {
    ...pendingReceipt,
    date: receiptDate.value || getTodayInputValue(),
    time: receiptTime.value,
    savedAt: new Date().toISOString()
  };

  receipts = [receipt, ...receipts];
  saveReceipts();
  order = [];
  pendingReceipt = null;
  receiptDialog.close();
  renderOrder();
});

openDishDialog.addEventListener("click", () => {
  dishDialog.showModal();
});

closeDishDialog.addEventListener("click", () => {
  dishDialog.close();
  dishForm.reset();
  resetPhotoPreview();
});

dishForm.photo.addEventListener("change", async () => {
  const file = dishForm.photo.files[0];
  if (!file) {
    resetPhotoPreview();
    return;
  }

  photoPreview.textContent = "正在准备裁剪...";
  const image = await loadImageFromFile(file);
  openCropper(image);
});

addCategoryButton.addEventListener("click", () => {
  addCategory(newCategoryInput.value);
});

categoryOptions.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete-category]");
  if (!deleteButton) return;

  deleteCategory(deleteButton.dataset.deleteCategory);
});

newCategoryInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;

  event.preventDefault();
  addCategory(newCategoryInput.value);
});

cropZoom.addEventListener("input", updateCropState);
cropX.addEventListener("input", updateCropState);
cropY.addEventListener("input", updateCropState);

cancelCrop.addEventListener("click", () => {
  cropDialog.close();
  dishForm.photo.value = "";
  resetPhotoPreview();
});

applyCrop.addEventListener("click", () => {
  croppedPhoto = cropCanvas.toDataURL("image/jpeg", 0.84);
  cropDialog.close();
  photoPreview.textContent = "照片已裁剪";
});

dishForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(dishForm);
  const name = formData.get("name").trim();

  if (!name) return;

  const dish = {
    id: `${slugify(name)}-${Date.now()}`,
    name,
    categories: formData.getAll("categories"),
    description: formData.get("description").trim(),
    time: formData.get("time").trim(),
    price: formData.get("price").trim(),
    tags: formData.get("tags").split(",").map((tag) => tag.trim()).filter(Boolean),
    photo: croppedPhoto,
    favorite: false
  };

  dishes = [dish, ...dishes];
  activeCategory = "";
  showFavoritesOnly = false;
  saveDishes();
  dishForm.reset();
  resetPhotoPreview();
  dishDialog.close();
  renderTabs();
  renderDishes();
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dim");
});

function resetPhotoPreview() {
  photoPreview.textContent = "未选择照片";
  croppedPhoto = "";
}

function imageFileToDataUrl(file, options = {}) {
  const maxSize = options.maxSize || 900;
  const quality = options.quality || 0.82;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.addEventListener("load", () => {
      const image = new Image();

      image.addEventListener("load", () => {
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const width = Math.round(image.width * scale);
        const height = Math.round(image.height * scale);
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        canvas.width = width;
        canvas.height = height;
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      });

      image.addEventListener("error", reject);
      image.src = reader.result;
    });

    reader.addEventListener("error", reject);
    reader.readAsDataURL(file);
  });
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.addEventListener("load", () => {
      const image = new Image();
      image.addEventListener("load", () => resolve(image));
      image.addEventListener("error", reject);
      image.src = reader.result;
    });

    reader.addEventListener("error", reject);
    reader.readAsDataURL(file);
  });
}

function openCropper(image) {
  cropImage = image;
  cropState = {
    zoom: 1,
    x: 0,
    y: 0
  };
  cropZoom.value = cropState.zoom;
  cropX.value = cropState.x;
  cropY.value = cropState.y;
  cropDialog.showModal();
  drawCropPreview();
}

function drawCropPreview() {
  if (!cropImage) return;

  const context = cropCanvas.getContext("2d");
  const canvasWidth = cropCanvas.width;
  const canvasHeight = cropCanvas.height;
  const coverScale = Math.max(canvasWidth / cropImage.width, canvasHeight / cropImage.height);
  const scale = coverScale * cropState.zoom;
  const drawWidth = cropImage.width * scale;
  const drawHeight = cropImage.height * scale;
  const maxX = Math.max(0, (drawWidth - canvasWidth) / 2);
  const maxY = Math.max(0, (drawHeight - canvasHeight) / 2);
  const offsetX = (cropState.x / 100) * maxX;
  const offsetY = (cropState.y / 100) * maxY;
  const drawX = (canvasWidth - drawWidth) / 2 + offsetX;
  const drawY = (canvasHeight - drawHeight) / 2 + offsetY;

  context.clearRect(0, 0, canvasWidth, canvasHeight);
  context.fillStyle = "#f7f1e6";
  context.fillRect(0, 0, canvasWidth, canvasHeight);
  context.drawImage(cropImage, drawX, drawY, drawWidth, drawHeight);
}

function updateCropState() {
  cropState = {
    zoom: Number(cropZoom.value),
    x: Number(cropX.value),
    y: Number(cropY.value)
  };
  drawCropPreview();
}

function addCategory(category) {
  const normalizedCategory = category.trim();
  if (!normalizedCategory) return;
  const selectedCategories = getSelectedFormCategories();

  const exists = foodCategories.some((item) => item === normalizedCategory);
  if (exists) {
    newCategoryInput.value = "";
    renderCategoryOptions(selectedCategories);
    return;
  }

  foodCategories = [...foodCategories, normalizedCategory];
  saveCategories();
  newCategoryInput.value = "";
  renderTabs();
  renderCategoryOptions([...selectedCategories, normalizedCategory]);
}

function deleteCategory(category) {
  if (defaultCategories.includes(category)) return;

  foodCategories = foodCategories.filter((item) => item !== category);
  activeCategory = activeCategory === category ? "" : activeCategory;
  dishes = dishes.map((dish) => ({
    ...dish,
    categories: normalizeCategories(dish).filter((item) => item !== category)
  }));

  saveCategories();
  saveDishes();
  renderTabs();
  renderCategoryOptions(getSelectedFormCategories().filter((item) => item !== category));
  renderDishes();
}

function getSelectedFormCategories() {
  return Array.from(dishForm.querySelectorAll('input[name="categories"]:checked')).map((input) => input.value);
}

function buildReceiptFromOrder() {
  const items = order
    .map((dishId) => dishes.find((dish) => dish.id === dishId))
    .filter(Boolean)
    .map((dish) => ({
      id: dish.id,
      name: dish.name,
      price: dish.price || "",
      categories: normalizeCategories(dish)
    }));

  return {
    id: `receipt-${Date.now()}`,
    date: getTodayInputValue(),
    time: "",
    items
  };
}

function renderReceiptPreview(receipt) {
  receiptStamp.textContent = formatReceiptDateTime(receipt);
  receiptItems.innerHTML = getReceiptLines(receipt.items)
    .map((line) => `
      <li>
        <span>${escapeHtml(line.name)}${line.quantity > 1 ? ` × ${line.quantity}` : ""}</span>
        ${line.price ? `<strong>${escapeHtml(formatPrice(line.price))}</strong>` : "<strong></strong>"}
      </li>
    `)
    .join("");

  const total = calculateReceiptTotal(receipt.items);
  receiptTotal.textContent = total === null ? "合计：未填写价格" : `合计：¥${total}`;
}

function getReceiptLines(items) {
  const lineMap = new Map();

  items.forEach((item) => {
    const key = `${item.name}-${item.price}`;
    const existingLine = lineMap.get(key);

    if (existingLine) {
      existingLine.quantity += 1;
      return;
    }

    lineMap.set(key, {
      name: item.name,
      price: item.price,
      quantity: 1
    });
  });

  return Array.from(lineMap.values());
}

function calculateReceiptTotal(items) {
  const pricedItems = items
    .map((item) => parsePrice(item.price))
    .filter((price) => price !== null);

  if (!pricedItems.length) return null;

  return pricedItems.reduce((sum, price) => sum + price, 0).toFixed(2).replace(/\.00$/, "");
}

function parsePrice(price) {
  const normalizedPrice = String(price || "").replace(/[¥￥,\s]/g, "");
  if (!normalizedPrice) return null;

  const parsedPrice = Number(normalizedPrice);
  return Number.isFinite(parsedPrice) ? parsedPrice : null;
}

function getTodayInputValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatReceiptDateTime(receipt) {
  const date = receipt.date || getTodayInputValue();
  return receipt.time ? `${date} ${receipt.time}` : date;
}

function restoreBackup(backup) {
  if (!backup || !Array.isArray(backup.dishes) || !Array.isArray(backup.categories)) {
    throw new Error("Invalid backup");
  }

  dishes = backup.dishes;
  foodCategories = backup.categories.length ? backup.categories : defaultCategories;
  receipts = Array.isArray(backup.receipts) ? backup.receipts : [];
  activeCategory = "";
  showFavoritesOnly = false;
  order = [];

  saveDishes();
  saveCategories();
  saveReceipts();
  saveDeletedReceipts(Array.isArray(backup.deletedReceipts) ? backup.deletedReceipts : []);
  renderTabs();
  renderCategoryOptions();
  renderDishes();
  renderOrder();
}

function setBackupStatus(message) {
  backupStatus.textContent = message;
}

renderTabs();
renderCategoryOptions();
renderDishes();
renderOrder();
