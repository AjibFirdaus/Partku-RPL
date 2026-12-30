"""Mengisi status TC di lembar uji dari hasil Playwright.
Pakai: python3 scripts/isi-hasil-uji.py docs/Rencana_Pengujian_PartKu_v0.2.xlsx  (perlu: pip install openpyxl)
TC bertanda [sebagian] hanya diberi catatan; statusnya tetap diisi manual."""
import datetime, json, re, sys
import openpyxl

laporan = json.load(open("test-results/hasil.json", encoding="utf-8"))
hasil = {}

def telusuri(suite):
    for s in suite.get("suites", []):
        telusuri(s)
    for spec in suite.get("specs", []):
        status = [r["status"] for t in spec["tests"] for r in t["results"]]
        if not status or status[-1] == "skipped":
            continue
        for tc in re.findall(r"TC-[A-Z]+-\d+", spec["title"]):
            h = hasil.setdefault(tc, {"lulus": True, "sebagian": False})
            h["lulus"] &= status[-1] == "passed"
            h["sebagian"] |= "[sebagian]" in spec["title"]

for s in laporan["suites"]:
    telusuri(s)

sumber = sys.argv[1]
wb = openpyxl.load_workbook(sumber)
terisi = 0
for nama in ("TC Fungsional", "TC Nonfungsional"):
    for baris in wb[nama].iter_rows(min_row=2):
        h = hasil.get(baris[0].value)
        if not h:
            continue
        if h["sebagian"] and h["lulus"]:
            baris[11].value = "Sebagian diuji otomatis dan lolos; sisanya cek manual."
            continue
        baris[4].value = "Lulus" if h["lulus"] else "Gagal"
        baris[9].value = "Otomatis (Playwright)"
        baris[10].value = datetime.date.today()
        baris[10].number_format = "DD/MM/YYYY"
        baris[11].value = "Lihat playwright-report/"
        terisi += 1
keluaran = sumber.replace(".xlsx", "_hasil.xlsx")
wb.save(keluaran)
print(f"{terisi} status terisi -> {keluaran}")
