# Inventory Management System

Sistem manajemen inventory lengkap untuk mengelola produk, transaksi, dan laporan.

---

## 🔧 Backend

### ✅ Fitur Utama
- Manajemen produk dan kategori
- Riwayat transaksi dan update stok
- Diskon dinamis berdasarkan jenis customer & jumlah beli
- EventEmitter untuk notifikasi stok rendah
- Logging komprehensif
- Validasi input dan error handling khusus
- Pagination untuk semua endpoint

### 🎁 Bonus
- Custom Error (InventoryError, ValidationError, dll)
- Logging transaksi lengkap
- View dan Stored Procedure di database untuk efisiensi

---

### 📦 Instalasi Backend

```bash
# 1. Clone / buat direktori
mkdir inventory-management/backend
cd inventory-management/backend

# 2. Install dependencies
npm install
# atau spesifik:
npm install mysql2 express cors

# 3. Setup database
mysql -u root -p
source database_script.sql
```

#### 🔧 Konfigurasi Database (`server.js`)
```js
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'your_password',
  database: 'inventory_management'
};
```

#### 🚀 Jalankan server
```bash
npm start
# atau untuk development
npm run dev
```

Server akan berjalan di: `http://localhost:3000`

---

### 📚 Dokumentasi API (ringkasan)
| Endpoint | Method | Deskripsi |
|----------|--------|-----------|
| `/products` | GET, POST | Manajemen produk |
| `/products/:id` | PUT | Update produk |
| `/products/:id/stock` | PUT | Update stok |
| `/products/:id/history` | GET | Riwayat produk |
| `/transactions` | POST | Buat transaksi |
| `/reports/inventory` | GET | Total inventory |
| `/reports/low-stock` | GET | Produk stok rendah |
| `/reports/sales-by-month` | GET | Penjualan bulanan |
| `/reports/sales-by-category` | GET | Penjualan per kategori |
| `/reports/top-products` | GET | Produk terlaris |

---

## 🎨 Frontend (React + Tailwind + Vite)

### ⚙️ Instalasi

```bash
# 1. Buat direktori
mkdir inventory-management/frontend
cd inventory-management/frontend

# 2. Buat project Vite + React
npm create vite@latest . -- --template react

# 3. Install dependency frontend
npm install
npm install recharts lucide-react
npm install -D tailwindcss@3 postcss autoprefixer

# 4. Inisialisasi Tailwind
npx tailwindcss init -p
```

### ✏️ Konfigurasi Tailwind

#### ✅ `tailwind.config.js`
```js
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

#### ✅ `src/index.css`
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### 📁 Struktur File

```
src/
├── components/
│   └── InventoryDashboard.jsx
├── App.jsx
├── index.css
└── main.jsx
```

### 🧠 App.jsx (Contoh Integrasi Dashboard)
```jsx
import InventoryDashboard from './components/InventoryDashboard'

function App() {
  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <InventoryDashboard />
    </div>
  )
}

export default App
```

### 🚀 Jalankan Project
```bash
npm run dev
```

Frontend berjalan di `http://localhost:5173`

---

## 🧪 Testing API dengan Postman

### Cara Export Koleksi Postman:

1. Buka Postman dan pilih tab **Collections**.
2. Klik kanan pada koleksi → **Export**.
3. Pilih format `Collection v2.1`.
4. Simpan file `.json`.

Untuk import kembali:
- Klik **Import** → Pilih file tersebut.

---

## 📌 Tips Debug Tailwind

Jika Tailwind **tidak muncul**, pastikan:
- File `index.css` sudah mengimpor Tailwind
- `tailwind.config.js` punya path konten yang benar
- Server sudah direstart
- Tidak ada error di terminal atau browser console

---

## 📋 License

MIT © 2025 — [Your Name / Team Name]