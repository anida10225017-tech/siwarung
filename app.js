const STORAGE_ITEMS = "siwarung_items";
const STORAGE_SESSION = "siwarung_session";

// Akun awal (untuk versi produksi, simpan password ter-hash di server)
const DEFAULT_USER = { username: "admin", password: "1234" };

// Elemen DOM
const loginPage = document.getElementById("login-page");
const dashboardPage = document.getElementById("dashboard-page");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const logoutBtn = document.getElementById("logout-btn");
const userGreeting = document.getElementById("user-greeting");

const itemForm = document.getElementById("item-form");
const formTitle = document.getElementById("form-title");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const searchInput = document.getElementById("search-input");
const filterLow = document.getElementById("filter-low");
const tableBody = document.getElementById("stock-table-body");

let items = JSON.parse(localStorage.getItem(STORAGE_ITEMS)) || [
  { id: "1", kode: "BRG001", nama: "Minyak Goreng 1L", kategori: "Sembako", stok: 12, minStok: 5, hargaBeli: 16000, hargaJual: 18500 },
  { id: "2", kode: "BRG002", nama: "Beras Ramos 5kg", kategori: "Sembako", stok: 3, minStok: 5, hargaBeli: 65000, hargaJual: 72000 }
];

// Format Rupiah
function rupiah(n) {
  return "Rp " + Number(n).toLocaleString("id-ID");
}

function saveItems() {
  localStorage.setItem(STORAGE_ITEMS, JSON.stringify(items));
}

// Cek Sesi Masuk
function checkSession() {
  const session = localStorage.getItem(STORAGE_SESSION);
  if (session) {
    loginPage.classList.add("hidden");
    dashboardPage.classList.remove("hidden");
    userGreeting.textContent = "Halo, " + session;
    renderTable();
  } else {
    loginPage.classList.remove("hidden");
    dashboardPage.classList.add("hidden");
  }
}

// Proses Login
loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const u = document.getElementById("username").value.trim();
  const p = document.getElementById("password").value.trim();

  if (u === DEFAULT_USER.username && p === DEFAULT_USER.password) {
    localStorage.setItem(STORAGE_SESSION, u);
    loginError.textContent = "";
    loginForm.reset();
    checkSession();
  } else {
    loginError.textContent = "Username atau password salah.";
  }
});

// Proses Logout
logoutBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_SESSION);
  checkSession();
});

// Tambah / Update Barang
itemForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const editId = document.getElementById("edit-id").value;
  const data = {
    id: editId || Date.now().toString(),
    kode: document.getElementById("kode").value.trim(),
    nama: document.getElementById("nama").value.trim(),
    kategori: document.getElementById("kategori").value,
    stok: parseInt(document.getElementById("stok").value, 10),
    minStok: parseInt(document.getElementById("minStok").value, 10),
    hargaBeli: parseInt(document.getElementById("hargaBeli").value, 10),
    hargaJual: parseInt(document.getElementById("hargaJual").value, 10)
  };

  if (editId) {
    items = items.map(item => (item.id === editId ? data : item));
  } else {
    items.push(data);
  }

  saveItems();
  resetForm();
  renderTable();
});

function resetForm() {
  itemForm.reset();
  document.getElementById("edit-id").value = "";
  formTitle.textContent = "Tambah Barang Baru";
  cancelEditBtn.classList.add("hidden");
}

cancelEditBtn.addEventListener("click", resetForm);

// Aksi Cepat
window.ubahStok = function(id, delta) {
  items = items.map(item => {
    if (item.id === id) {
      const baru = item.stok + delta;
      return { ...item, stok: baru < 0 ? 0 : baru };
    }
    return item;
  });
  saveItems();
  renderTable();
};

window.editBarang = function(id) {
  const item = items.find(i => i.id === id);
  if (!item) return;
  document.getElementById("edit-id").value = item.id;
  document.getElementById("kode").value = item.kode;
  document.getElementById("nama").value = item.nama;
  document.getElementById("kategori").value = item.kategori;
  document.getElementById("stok").value = item.stok;
  document.getElementById("minStok").value = item.minStok;
  document.getElementById("hargaBeli").value = item.hargaBeli;
  document.getElementById("hargaJual").value = item.hargaJual;
  formTitle.textContent = "Edit Barang";
  cancelEditBtn.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
};

window.hapusBarang = function(id) {
  if (!confirm("Hapus barang ini dari daftar?")) return;
  items = items.filter(i => i.id !== id);
  saveItems();
  renderTable();
};

// Render Tabel & Ringkasan
function renderTable() {
  const q = searchInput.value.toLowerCase();
  const onlyLow = filterLow.checked;

  const filtered = items.filter(item => {
    const matchText = item.nama.toLowerCase().includes(q) || item.kode.toLowerCase().includes(q);
    const matchLow = !onlyLow || item.stok <= item.minStok;
    return matchText && matchLow;
  });

  // Ringkasan
  document.getElementById("total-jenis").textContent = items.length;
  document.getElementById("total-menipis").textContent = items.filter(i => i.stok <= i.minStok).length;
  const totalModal = items.reduce((sum, i) => sum + (i.stok * i.hargaBeli), 0);
  document.getElementById("total-modal").textContent = rupiah(totalModal);

  tableBody.innerHTML = filtered.map(item => {
    const isLow = item.stok <= item.minStok;
    return `
      <tr class="${isLow ? "low-stock" : ""}">
        <td>${item.kode}</td>
        <td>${item.nama} ${isLow ? '<span class="badge-low">Menipis</span>' : ""}</td>
        <td>${item.kategori}</td>
        <td><strong>${item.stok}</strong></td>
        <td>${rupiah(item.hargaJual)}</td>
        <td>
          <button class="btn-secondary btn-sm" onclick="ubahStok('${item.id}', -1)">-1</button>
          <button class="btn-secondary btn-sm" onclick="ubahStok('${item.id}', 1)">+1</button>
          <button class="btn-secondary btn-sm" onclick="editBarang('${item.id}')">Edit</button>
          <button class="btn-danger btn-sm" onclick="hapusBarang('${item.id}')">Hapus</button>
        </td>
      </tr>
    `;
  }).join("");
}

searchInput.addEventListener("input", renderTable);
filterLow.addEventListener("change", renderTable);

// Jalankan pertama kali
checkSession();