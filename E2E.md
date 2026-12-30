# Uji browser otomatis (Playwright)

Sudah terpasang di akar proyek (`@playwright/test` di `package.json`). Di mesin baru, sekali saja:

    npm install
    npx playwright install chromium

Jalankan:

    npx playwright test            # semua tes
    npx playwright test --ui       # sambil melihat browsernya
    npx playwright show-report     # laporan HTML
    python3 scripts/isi-hasil-uji.py docs/Rencana_Pengujian_PartKu_v0.2.xlsx   # perlu openpyxl

- Basis data: `partku_e2e` (dibuat oleh `prisma migrate deploy`; user PostgreSQL perlu izin CREATEDB).
  Alamatnya diturunkan dari DATABASE_URL, atau isi E2E_DATABASE_URL. **Isinya dikosongkan tiap tes.**
- `test-results/` dan `playwright-report/` sudah masuk `.gitignore`.
