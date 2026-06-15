const receiptStorageKey = "happy-home-menu-receipts-v2";
const deletedReceiptStorageKey = "happy-home-menu-deleted-receipts-v1";

const receiptArchive = document.querySelector("#receiptArchive");
const deletedReceiptArchive = document.querySelector("#deletedReceiptArchive");
const themeToggle = document.querySelector("#themeToggle");

function loadReceipts() {
  return loadReceiptList(receiptStorageKey);
}

function loadDeletedReceipts() {
  return loadReceiptList(deletedReceiptStorageKey);
}

function loadReceiptList(storageKey) {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return [];

  try {
    const parsedReceipts = JSON.parse(saved);
    return Array.isArray(parsedReceipts) ? parsedReceipts : [];
  } catch {
    return [];
  }
}

function saveReceipts(receipts) {
  localStorage.setItem(receiptStorageKey, JSON.stringify(receipts));
}

function saveDeletedReceipts(receipts) {
  localStorage.setItem(deletedReceiptStorageKey, JSON.stringify(receipts));
}

function renderReceiptArchive() {
  const receipts = loadReceipts();

  receiptArchive.innerHTML = receipts.length
    ? receipts
        .map((receipt) => {
          const total = calculateReceiptTotal(receipt.items);

          return `
            ${renderReceiptCard(receipt, total, "active")}
          `;
        })
        .join("")
    : `
      <div class="receipt-archive__empty">
        <p class="panel-label">暂无单据</p>
        <h3>还没有保存过单据。</h3>
        <p>在点菜单里加入菜品，点击“下单”，保存后就会出现在这里。</p>
      </div>
    `;
}

function renderDeletedReceiptArchive() {
  const deletedReceipts = loadDeletedReceipts();

  deletedReceiptArchive.innerHTML = deletedReceipts.length
    ? deletedReceipts
        .map((receipt) => renderReceiptCard(receipt, calculateReceiptTotal(receipt.items), "deleted"))
        .join("")
    : `
      <div class="receipt-archive__empty">
        <p class="panel-label">干干净净</p>
        <h3>最近删除是空的。</h3>
        <p>删除的单据会先放到这里。</p>
      </div>
    `;
}

function renderReceiptCard(receipt, total, state) {
  const isDeleted = state === "deleted";

  return `
    <article class="receipt-card ${isDeleted ? "receipt-card--deleted" : ""}">
      <div class="receipt-card__head">
        <div>
          <p class="panel-label">${isDeleted ? "已删除单据" : "点菜单据"}</p>
          <h3>${escapeHtml(formatReceiptDateTime(receipt))}</h3>
        </div>
        <strong>${total === null ? "未填写价格" : `¥${total}`}</strong>
      </div>
      <ul class="receipt-card__items">
        ${getReceiptLines(receipt.items)
          .map((line) => `
            <li>
              <span>${escapeHtml(line.name)}${line.quantity > 1 ? ` × ${line.quantity}` : ""}</span>
              ${line.price ? `<strong>${escapeHtml(formatPrice(line.price))}</strong>` : "<strong></strong>"}
            </li>
          `)
          .join("")}
      </ul>
      ${isDeleted ? `<p class="receipt-card__deleted-at">删除于 ${escapeHtml(formatDeletedAt(receipt))}</p>` : `<button class="delete-dish receipt-card__delete" type="button" data-delete-receipt="${escapeHtml(receipt.id)}">删除</button>`}
    </article>
  `;
}

function deleteReceipt(receiptId) {
  const receipts = loadReceipts();
  const receipt = receipts.find((item) => item.id === receiptId);
  if (!receipt) return;

  const remainingReceipts = receipts.filter((item) => item.id !== receiptId);
  const deletedReceipts = [
    {
      ...receipt,
      deletedAt: new Date().toISOString()
    },
    ...loadDeletedReceipts()
  ];

  saveReceipts(remainingReceipts);
  saveDeletedReceipts(deletedReceipts);
  renderReceiptArchive();
  renderDeletedReceiptArchive();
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

function formatPrice(price) {
  const normalizedPrice = String(price).trim();
  if (!normalizedPrice) return "";
  return normalizedPrice.startsWith("¥") ? normalizedPrice : `¥${normalizedPrice}`;
}

function formatReceiptDateTime(receipt) {
  const date = receipt.date || "";
  return receipt.time ? `${date} ${receipt.time}` : date;
}

function formatDeletedAt(receipt) {
  if (!receipt.deletedAt) return "";
  const deletedAt = new Date(receipt.deletedAt);
  if (Number.isNaN(deletedAt.getTime())) return "";

  const year = deletedAt.getFullYear();
  const month = String(deletedAt.getMonth() + 1).padStart(2, "0");
  const day = String(deletedAt.getDate()).padStart(2, "0");
  const hour = String(deletedAt.getHours()).padStart(2, "0");
  const minute = String(deletedAt.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day} ${hour}:${minute}`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dim");
});

receiptArchive.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete-receipt]");
  if (!deleteButton) return;

  deleteReceipt(deleteButton.dataset.deleteReceipt);
});

renderReceiptArchive();
renderDeletedReceiptArchive();
