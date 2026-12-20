// Data seed PartKu: sama dengan 01-project-brief.md §3. Satu sumber untuk seed.ts dan halaman komponen.

export const CATEGORIES = [
  "Processor",
  "Motherboard",
  "Memori",
  "Penyimpanan",
  "Power supply",
  "Pendingin",
  "Aksesori",
] as const;

export interface SeedProduct {
  sku: string;
  nama: string;
  kategori: (typeof CATEGORIES)[number];
  merek: string;
  spesifikasi: string;
  lokasiRak: string;
  garansiBulan: number;
  hargaBeli: number;
  hargaJual: number;
  stok: number;
  stokMinimum: number;
}

export const PRODUCTS: SeedProduct[] = [
  { sku: "CPU-R5-001", nama: "Processor Ryzen 5 5600", kategori: "Processor", merek: "AMD", spesifikasi: "Socket AM4, 6 core 12 thread", lokasiRak: "A-01", garansiBulan: 36, hargaBeli: 1350000, hargaJual: 1550000, stok: 8, stokMinimum: 3 },
  { sku: "MBD-B550-002", nama: "Motherboard B550M mATX", kategori: "Motherboard", merek: "Gigabyte", spesifikasi: "Socket AM4, DDR4, mATX", lokasiRak: "A-02", garansiBulan: 36, hargaBeli: 1150000, hargaJual: 1320000, stok: 5, stokMinimum: 2 },
  { sku: "RAM-D4-003", nama: "RAM DDR4 16 GB (2x8 GB) 3200 MHz", kategori: "Memori", merek: "Kingston", spesifikasi: "DDR4, 3200 MHz, desktop", lokasiRak: "B-01", garansiBulan: 60, hargaBeli: 620000, hargaJual: 720000, stok: 14, stokMinimum: 5 },
  { sku: "SSD-NV-004", nama: "SSD NVMe 512 GB", kategori: "Penyimpanan", merek: "WD", spesifikasi: "M.2 NVMe, PCIe 3.0", lokasiRak: "B-02", garansiBulan: 36, hargaBeli: 560000, hargaJual: 650000, stok: 20, stokMinimum: 6 },
  { sku: "PSU-550-005", nama: "Power supply 550 W 80+ Bronze", kategori: "Power supply", merek: "Corsair", spesifikasi: "ATX, 550 W", lokasiRak: "C-01", garansiBulan: 36, hargaBeli: 520000, hargaJual: 610000, stok: 6, stokMinimum: 3 },
  { sku: "CLR-TW-006", nama: "CPU cooler tower", kategori: "Pendingin", merek: "Deepcool", spesifikasi: "Socket AM4, AM5, LGA1700", lokasiRak: "C-02", garansiBulan: 12, hargaBeli: 175000, hargaJual: 230000, stok: 0, stokMinimum: 2 },
  { sku: "TPS-4G-007", nama: "Thermal paste 4 g", kategori: "Pendingin", merek: "Arctic", spesifikasi: "Universal", lokasiRak: "C-03", garansiBulan: 0, hargaBeli: 22000, hargaJual: 32000, stok: 3, stokMinimum: 8 },
  { sku: "FAN-12-008", nama: "Fan casing 12 cm", kategori: "Pendingin", merek: "Deepcool", spesifikasi: "12 cm, 3-pin", lokasiRak: "D-01", garansiBulan: 12, hargaBeli: 28000, hargaJual: 40000, stok: 24, stokMinimum: 6 },
  { sku: "MSE-OP-009", nama: "Mouse optik USB", kategori: "Aksesori", merek: "Logitech", spesifikasi: "USB, kabel", lokasiRak: "D-02", garansiBulan: 12, hargaBeli: 22000, hargaJual: 35000, stok: 18, stokMinimum: 5 },
  { sku: "FLD-32-010", nama: "Flashdisk 32 GB USB 3.0", kategori: "Penyimpanan", merek: "SanDisk", spesifikasi: "USB 3.0", lokasiRak: "D-03", garansiBulan: 12, hargaBeli: 38000, hargaJual: 52000, stok: 40, stokMinimum: 10 },
  { sku: "KBL-SA-011", nama: "Kabel SATA III 50 cm", kategori: "Aksesori", merek: "Generik", spesifikasi: "SATA III, 50 cm", lokasiRak: "D-04", garansiBulan: 0, hargaBeli: 9000, hargaJual: 15000, stok: 30, stokMinimum: 8 },
  { sku: "PAD-30-012", nama: "Mousepad 30 x 25 cm", kategori: "Aksesori", merek: "Generik", spesifikasi: "30 x 25 cm", lokasiRak: "D-05", garansiBulan: 0, hargaBeli: 25000, hargaJual: 38000, stok: 15, stokMinimum: 5 },
];

export const SUPPLIERS = [
  { nama: "CV Rakit Mandiri", kontak: "Hendra", telepon: "022-5201144", alamat: "Bandung" },
  { nama: "UD Sentra Komponen", kontak: "Sinta", telepon: "022-4237788", alamat: "Bandung" },
];
