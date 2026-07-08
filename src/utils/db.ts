/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  UnitUsaha, Pengguna, Role, CoaAccount, JurnalEntry, TransaksiKeuangan,
  Barang, TransaksiBarang, Anggota, Pinjaman, Aset, Pegawai, SlipGaji,
  SuratDokumen, Rab, ShuSetting, AuditLog, DokumentasiKegiatan,
  TabunganUsp, BarangInventory, InventoryLog
} from "../types";
import { INITIAL_COA } from "./coa";

// Initial Seed Data
export const INITIAL_UNITS: UnitUsaha[] = [
  { id: "all", nama: "BUMDes Giri Makmur (Pusat)", kode: "PST", deskripsi: "Kantor Pusat Administratif & Konsolidasi BUMDes", pj: "Ikhwan Rosyid, S.E." },
  { id: "toko", nama: "Unit Toko Sembako & Tani", kode: "TKO", deskripsi: "Perdagangan sembako, sarana produksi pertanian (saprotan), dan pupuk", pj: "Budi Santoso" },
  { id: "air", nama: "Unit Air Bersih (Pamsimas Giri Tirta)", kode: "PAMS", deskripsi: "Penyediaan dan distribusi air bersih untuk warga desa", pj: "Siti Rahayu" },
  { id: "sp", nama: "Unit Simpan Pinjam (Artha Makmur)", kode: "USP", deskripsi: "Layanan simpanan wajib, pokok, sukarela dan pinjaman bergulir mikro", pj: "Hadi Wijaya" },
  { id: "wisata", nama: "Unit Jasa Wisata (Lembah Hijau Giri)", kode: "WST", deskripsi: "Pengelolaan tiket wisata alam, outbound, parkir, dan kuliner UMKM", pj: "Agus Pratama" }
];

export const INITIAL_USERS: Pengguna[] = [
  { id: "u1", username: "admin", nama: "Ikhwan Rosyid (Admin)", role: Role.ADMIN, unitUsahaId: "all", aktif: true },
  { id: "u2", username: "pengurus_pusat", nama: "Drs. H. Ahmad Fauzi (Ketua)", role: Role.PENGURUS, unitUsahaId: "all", aktif: true },
  { id: "u3", username: "auditor_desa", nama: "Rahmat Hidayat (Dewan Pengawas)", role: Role.AUDITOR, unitUsahaId: "all", aktif: true },
  { id: "u4", username: "unit_toko", nama: "Budi Santoso (Kepala Unit Toko)", role: Role.KEPALA_UNIT, unitUsahaId: "toko", aktif: true },
  { id: "u5", username: "unit_air", nama: "Siti Rahayu (Kepala Unit Air)", role: Role.KEPALA_UNIT, unitUsahaId: "air", aktif: true },
  { id: "u6", username: "unit_sp", nama: "Hadi Wijaya (Kepala Unit USP)", role: Role.KEPALA_UNIT, unitUsahaId: "sp", aktif: true },
];

export const INITIAL_ANGGOTA: Anggota[] = [
  { id: "ang1", noAnggota: "ANG-0001", nama: "Sukardi", nik: "3515012345670001", alamat: "RT 01 RW 02, Dusun Krajan", telepon: "081234567890", simpananPokok: 500000, simpananWajib: 1200000, simpananSukarela: 3500000, tanggalGabung: "2024-01-15" },
  { id: "ang2", noAnggota: "ANG-0002", nama: "Wahyuni", nik: "3515012345670002", alamat: "RT 03 RW 02, Dusun Krajan", telepon: "081234567891", simpananPokok: 500000, simpananWajib: 1200000, simpananSukarela: 1500000, tanggalGabung: "2024-02-10" },
  { id: "ang3", noAnggota: "ANG-0003", nama: "Mulyono", nik: "3515012345670003", alamat: "RT 02 RW 01, Dusun Mulyo", telepon: "081234567892", simpananPokok: 500000, simpananWajib: 1000000, simpananSukarela: 4200000, tanggalGabung: "2024-03-01" },
  { id: "ang4", noAnggota: "ANG-0004", nama: "Siti Aminah", nik: "3515012345670004", alamat: "RT 04 RW 01, Dusun Mulyo", telepon: "081234567893", simpananPokok: 500000, simpananWajib: 800000, simpananSukarela: 800000, tanggalGabung: "2024-05-20" },
  { id: "ang5", noAnggota: "ANG-0005", nama: "Joko Susilo", nik: "3515012345670005", alamat: "RT 01 RW 03, Dusun Sendang", telepon: "081234567894", simpananPokok: 500000, simpananWajib: 600000, simpananSukarela: 2000000, tanggalGabung: "2024-06-12" },
];

export const INITIAL_PEGAWAI: Pegawai[] = [
  { id: "peg1", nama: "Ikhwan Rosyid, S.E.", jabatan: "Direktur BUMDes", gajiPokok: 4500000, tunjangan: 1500000, potongan: 200000, unitUsahaId: "all", rekening: "Mandiri 1420012345678" },
  { id: "peg2", nama: "Budi Santoso", jabatan: "Kepala Unit Toko", gajiPokok: 3200000, tunjangan: 800000, potongan: 150000, unitUsahaId: "toko", rekening: "Mandiri 1420098765432" },
  { id: "peg3", nama: "Siti Rahayu", jabatan: "Kepala Unit Air Bersih", gajiPokok: 3000000, tunjangan: 700000, potongan: 150000, unitUsahaId: "air", rekening: "Bank Jatim 0234567812" },
  { id: "peg4", nama: "Hadi Wijaya", jabatan: "Kepala Unit USP", gajiPokok: 3500000, tunjangan: 900000, potongan: 150000, unitUsahaId: "sp", rekening: "Bank Jatim 0234567833" },
  { id: "peg5", nama: "Agus Pratama", jabatan: "Kepala Unit Jasa Wisata", gajiPokok: 3000000, tunjangan: 700000, potongan: 150000, unitUsahaId: "wisata", rekening: "Mandiri 1420045612378" },
  { id: "peg6", nama: "Eko Prasetyo", jabatan: "Staf Kasir Toko", gajiPokok: 2200000, tunjangan: 400000, potongan: 100000, unitUsahaId: "toko", rekening: "Mandiri 1420022334455" },
];

export const INITIAL_BARANG: Barang[] = [
  { id: "b1", kode: "BRG-001", nama: "Beras Cianjur Premium 5kg", kategori: "Sembako", satuan: "Pcs", stok: 150, minStok: 20, hargaBeli: 65000, hargaJual: 75000, unitUsahaId: "toko", gudang: "Gudang Utama Toko" },
  { id: "b2", kode: "BRG-002", nama: "Minyak Goreng Filma 2L", kategori: "Sembako", satuan: "Pcs", stok: 240, minStok: 30, hargaBeli: 31000, hargaJual: 35500, unitUsahaId: "toko", gudang: "Gudang Utama Toko" },
  { id: "b3", kode: "BRG-003", nama: "Gula Pasir Gulaku 1kg", kategori: "Sembako", satuan: "Pcs", stok: 180, minStok: 25, hargaBeli: 14000, hargaJual: 16500, unitUsahaId: "toko", gudang: "Gudang Utama Toko" },
  { id: "b4", kode: "BRG-004", nama: "Pupuk Urea Subsidi 50kg", kategori: "Pertanian", satuan: "Karung", stok: 80, minStok: 15, hargaBeli: 115000, hargaJual: 135000, unitUsahaId: "toko", gudang: "Gudang Tani" },
  { id: "b5", kode: "BRG-005", nama: "Pupuk NPK Phonska 50kg", kategori: "Pertanian", satuan: "Karung", stok: 60, minStok: 10, hargaBeli: 160000, hargaJual: 185000, unitUsahaId: "toko", gudang: "Gudang Tani" },
  { id: "b6", kode: "BRG-006", nama: "Bibit Padi Ciherang 5kg", kategori: "Pertanian", satuan: "Pcs", stok: 12, minStok: 15, hargaBeli: 50000, hargaJual: 60000, unitUsahaId: "toko", gudang: "Gudang Tani" }, // Alerts for minStok
  { id: "b7", kode: "BRG-007", nama: "Souvenir Miniatur Bambu Giri", kategori: "Kerajinan", satuan: "Pcs", stok: 85, minStok: 10, hargaBeli: 15000, hargaJual: 25000, unitUsahaId: "wisata", gudang: "Gudang Tiket Lembah" },
];

export const INITIAL_ASETS: Aset[] = [
  { id: "as1", kode: "AST-GNG-001", nama: "Gedung Kantor Utama BUMDes", tanggalBeli: "2023-01-05", hargaPerolehan: 350000000, masaManfaatTahun: 20, penyusutanAkumulasi: 35000000, nilaiBuku: 315000000, unitUsahaId: "all", kategori: "BANGUNAN" },
  { id: "as2", kode: "AST-KND-001", nama: "Motor Honda Supra Fit Operasional", tanggalBeli: "2024-03-10", hargaPerolehan: 18000000, masaManfaatTahun: 5, penyusutanAkumulasi: 3600000, nilaiBuku: 14400000, unitUsahaId: "all", kategori: "KENDARAAN" },
  { id: "as3", kode: "AST-PMP-001", nama: "Mesin Pompa Air Induk Pamsimas", tanggalBeli: "2023-06-15", hargaPerolehan: 75000000, masaManfaatTahun: 5, penyusutanAkumulasi: 15000000, nilaiBuku: 60000000, unitUsahaId: "air", kategori: "PERALATAN" },
  { id: "as4", kode: "AST-KOM-001", nama: "Komputer Kasir & Printer Unit Toko", tanggalBeli: "2025-01-20", hargaPerolehan: 7500000, masaManfaatTahun: 4, penyusutanAkumulasi: 937500, nilaiBuku: 6562500, unitUsahaId: "toko", kategori: "PERALATAN" },
];

export const INITIAL_PINJAMAN: Pinjaman[] = [
  {
    id: "pin1",
    noKontrak: "USP-2025-001",
    anggotaId: "ang1",
    anggotaNama: "Sukardi",
    jumlahPinjaman: 15000000,
    bungaPersenBulanan: 1,
    tenorBulan: 12,
    tanggalPengajuan: "2025-01-10",
    tanggalPersetujuan: "2025-01-12",
    status: "DISETUJUI",
    sisaPokok: 10000000,
    sisaBunga: 100000,
    angsuranPerBulan: 1400000, // 1.250.000 pokok + 150.000 bunga
    angsuranKe: 4,
    riwayatAngsuran: [
      { id: "angrec1", tanggal: "2025-02-12", noKwitansi: "USP-KWT-101", angsuranKe: 1, bayarPokok: 1250000, bayarBunga: 150000, bayarDenda: 0, totalBayar: 1400000 },
      { id: "angrec2", tanggal: "2025-03-12", noKwitansi: "USP-KWT-122", angsuranKe: 2, bayarPokok: 1250000, bayarBunga: 150000, bayarDenda: 0, totalBayar: 1400000 },
      { id: "angrec3", tanggal: "2025-04-12", noKwitansi: "USP-KWT-145", angsuranKe: 3, bayarPokok: 1250000, bayarBunga: 150000, bayarDenda: 0, totalBayar: 1400000 },
      { id: "angrec4", tanggal: "2025-05-12", noKwitansi: "USP-KWT-171", angsuranKe: 4, bayarPokok: 1250000, bayarBunga: 150000, bayarDenda: 0, totalBayar: 1400000 },
    ]
  },
  {
    id: "pin2",
    noKontrak: "USP-2025-002",
    anggotaId: "ang3",
    anggotaNama: "Mulyono",
    jumlahPinjaman: 8000000,
    bungaPersenBulanan: 1,
    tenorBulan: 8,
    tanggalPengajuan: "2025-03-05",
    tanggalPersetujuan: "2025-03-08",
    status: "DISETUJUI",
    sisaPokok: 5000000,
    sisaBunga: 50000,
    angsuranPerBulan: 1080000, // 1.000.000 pokok + 80.000 bunga
    angsuranKe: 3,
    riwayatAngsuran: [
      { id: "angrec5", tanggal: "2025-04-08", noKwitansi: "USP-KWT-135", angsuranKe: 1, bayarPokok: 1000000, bayarBunga: 80000, bayarDenda: 0, totalBayar: 1080000 },
      { id: "angrec6", tanggal: "2025-05-08", noKwitansi: "USP-KWT-162", angsuranKe: 2, bayarPokok: 1000000, bayarBunga: 80000, bayarDenda: 0, totalBayar: 1080000 },
      { id: "angrec7", tanggal: "2025-06-08", noKwitansi: "USP-KWT-195", angsuranKe: 3, bayarPokok: 1000000, bayarBunga: 80000, bayarDenda: 25000, totalBayar: 1105000 }, // with Denda
    ]
  },
  {
    id: "pin3",
    noKontrak: "USP-2025-003",
    anggotaId: "ang5",
    anggotaNama: "Joko Susilo",
    jumlahPinjaman: 5000000,
    bungaPersenBulanan: 1,
    tenorBulan: 6,
    tanggalPengajuan: "2026-07-02",
    status: "PENDING",
    sisaPokok: 5000000,
    sisaBunga: 300000,
    angsuranPerBulan: 883333,
    angsuranKe: 0,
    riwayatAngsuran: []
  }
];

export const INITIAL_TRANSAKSI: TransaksiKeuangan[] = [
  // Pendapatan Air Bersih
  { id: "tx1", tanggal: "2026-07-01", noKwitansi: "TX-PAMS-001", tipe: "MASUK", kategori: "Penerimaan Tagihan Air Warga", jumlah: 4500000, keterangan: "Pembayaran tagihan Pamsimas Dusun Krajan", unitUsahaId: "air", metodePembayaran: "TUNAI", sumberRekening: "Kas Unit Air Bersih (Pamsimas)" , lampiran: ["Bukti_Setoran_Pamsimas.pdf"]},
  // Penjualan Sembako Toko
  { id: "tx2", tanggal: "2026-07-02", noKwitansi: "TX-TKO-012", tipe: "MASUK", kategori: "Penjualan Sembako Tunai", jumlah: 8400000, keterangan: "Penjualan beras dan sembako grosir mingguan", unitUsahaId: "toko", metodePembayaran: "BANK_TRANSFER", sumberRekening: "Bank Mandiri BUMDes Pusat", lampiran: ["Struk_Mandiri_8400.png"] },
  // Pembelian Persediaan Sembako
  { id: "tx3", tanggal: "2026-07-03", noKwitansi: "TX-TKO-013", tipe: "KELUAR", kategori: "Pembelian Sembako Agen", jumlah: 6500000, keterangan: "Kulakan Minyak Goreng dan Gula Pasir", unitUsahaId: "toko", metodePembayaran: "TUNAI", sumberRekening: "Kas Unit Toko Desa", lampiran: ["Nota_Sembako_Subur.jpg"] },
  // Tiket Wisata
  { id: "tx4", tanggal: "2026-07-05", noKwitansi: "TX-WST-009", tipe: "MASUK", kategori: "Penjualan Tiket Wisata Weekend", jumlah: 12500000, keterangan: "Tiket Masuk Lembah Hijau Giri 500 pengunjung", unitUsahaId: "wisata", metodePembayaran: "TUNAI", sumberRekening: "Kas Unit Jasa Pariwisata", lampiran: ["Laporan_Tiket_Lembah.xlsx"] },
  // Gaji Pegawai BUMDes
  { id: "tx5", tanggal: "2026-07-01", noKwitansi: "TX-PST-005", tipe: "KELUAR", kategori: "Beban Gaji Pengurus & Karyawan", jumlah: 19600000, keterangan: "Pembayaran Gaji Periode Juni 2026", unitUsahaId: "all", metodePembayaran: "BANK_TRANSFER", sumberRekening: "Bank Mandiri BUMDes Pusat", lampiran: ["Rekap_Gaji_BUMDes_Juni.pdf"] },
  // Beban Listrik Kantor
  { id: "tx6", tanggal: "2026-07-04", noKwitansi: "TX-PST-006", tipe: "KELUAR", kategori: "Beban Listrik Kantor", jumlah: 450000, keterangan: "Pembayaran PLN kantor pusat", unitUsahaId: "all", metodePembayaran: "TUNAI", sumberRekening: "Kas Utama BUMDes Pusat", lampiran: ["Kwitansi_PLN.png"] },
  // Penerimaan Tabungan Simpan Pinjam
  { id: "tx7", tanggal: "2026-07-06", noKwitansi: "TX-USP-041", tipe: "MASUK", kategori: "Penerimaan Tabungan Sukarela", jumlah: 3500000, keterangan: "Setoran Sukarela Ibu Wahyuni", unitUsahaId: "sp", metodePembayaran: "TUNAI", sumberRekening: "Kas Unit Simpan Pinjam", lampiran: ["Buku_Tabungan_Wahyuni.pdf"] },
  // Biaya Solar Pompa Air
  { id: "tx8", tanggal: "2026-07-07", noKwitansi: "TX-PAMS-002", tipe: "KELUAR", kategori: "Beban Solar Pompa Air", jumlah: 750000, keterangan: "Minyak solar pompa pamsimas", unitUsahaId: "air", metodePembayaran: "TUNAI", sumberRekening: "Kas Unit Air Bersih (Pamsimas)", lampiran: ["Nota_SPBU_Solar.png"] }
];

export const INITIAL_JURNAL: JurnalEntry[] = [
  // Setor Kas Tagihan Air
  { id: "jr1", tanggal: "2026-07-01", noBukti: "JR-001", referensi: "TX-PAMS-001", keterangan: "Setoran Kas Tagihan Air Pamsimas", unitUsahaId: "air", coaCode: "11103", debet: 4500000, kredit: 0, posted: true },
  { id: "jr2", tanggal: "2026-07-01", noBukti: "JR-001", referensi: "TX-PAMS-001", keterangan: "Setoran Kas Tagihan Air Pamsimas", unitUsahaId: "air", coaCode: "41201", debet: 0, kredit: 4500000, posted: true },

  // Penjualan Sembako Toko
  { id: "jr3", tanggal: "2026-07-02", noBukti: "JR-002", referensi: "TX-TKO-012", keterangan: "Penjualan Tunai Sembako Toko Desa", unitUsahaId: "toko", coaCode: "11201", debet: 8400000, kredit: 0, posted: true },
  { id: "jr4", tanggal: "2026-07-02", noBukti: "JR-002", referensi: "TX-TKO-012", keterangan: "Penjualan Tunai Sembako Toko Desa", unitUsahaId: "toko", coaCode: "41101", debet: 0, kredit: 8400000, posted: true },

  // Kulakan Sembako
  { id: "jr5", tanggal: "2026-07-03", noBukti: "JR-003", referensi: "TX-TKO-013", keterangan: "Pembelian Persediaan Toko Kasir", unitUsahaId: "toko", coaCode: "11401", debet: 6500000, kredit: 0, posted: true },
  { id: "jr6", tanggal: "2026-07-03", noBukti: "JR-003", referensi: "TX-TKO-013", keterangan: "Pembelian Persediaan Toko Kasir", unitUsahaId: "toko", coaCode: "11102", debet: 0, kredit: 6500000, posted: true },

  // Tiket Wisata
  { id: "jr7", tanggal: "2026-07-05", noBukti: "JR-004", referensi: "TX-WST-009", keterangan: "Pendapatan Tiket Wisata Lembah Hijau", unitUsahaId: "wisata", coaCode: "11105", debet: 12500000, kredit: 0, posted: true },
  { id: "jr8", tanggal: "2026-07-05", noBukti: "JR-004", referensi: "TX-WST-009", keterangan: "Pendapatan Tiket Wisata Lembah Hijau", unitUsahaId: "wisata", coaCode: "41401", debet: 0, kredit: 12500000, posted: true },

  // Pembayaran Gaji
  { id: "jr9", tanggal: "2026-07-01", noBukti: "JR-005", referensi: "TX-PST-005", keterangan: "Beban Gaji Pengurus & Karyawan Juni", unitUsahaId: "all", coaCode: "51101", debet: 19600000, kredit: 0, posted: true },
  { id: "jr10", tanggal: "2026-07-01", noBukti: "JR-005", referensi: "TX-PST-005", keterangan: "Beban Gaji Pengurus & Karyawan Juni", unitUsahaId: "all", coaCode: "11201", debet: 0, kredit: 19600000, posted: true },

  // Listrik PLN
  { id: "jr11", tanggal: "2026-07-04", noBukti: "JR-006", referensi: "TX-PST-006", keterangan: "Beban Listrik Kantor Pusat", unitUsahaId: "all", coaCode: "51201", debet: 450000, kredit: 0, posted: true },
  { id: "jr12", tanggal: "2026-07-04", noBukti: "JR-006", referensi: "TX-PST-006", keterangan: "Beban Listrik Kantor Pusat", unitUsahaId: "all", coaCode: "11101", debet: 0, kredit: 450000, posted: true },

  // Solar Pompa Air
  { id: "jr13", tanggal: "2026-07-07", noBukti: "JR-007", referensi: "TX-PAMS-002", keterangan: "Biaya Solar Mesin Pompa Air", unitUsahaId: "air", coaCode: "51401", debet: 750000, kredit: 0, posted: true },
  { id: "jr14", tanggal: "2026-07-07", noBukti: "JR-007", referensi: "TX-PAMS-002", keterangan: "Biaya Solar Mesin Pompa Air", unitUsahaId: "air", coaCode: "11103", debet: 0, kredit: 750000, posted: true }
];

export const INITIAL_DOKUMEN: SuratDokumen[] = [
  { id: "doc1", noDokumen: "045/SK/GM/VI/2026", tanggal: "2026-06-12", kategori: "LEGALITAS", perihal: "SK Pengangkatan Direktur BUMDes Giri Makmur 2026-2031", unitUsahaId: "all", penanggungJawab: "Ikhwan Rosyid, S.E.", status: "DISETUJUI", deskripsi: "Surat Keputusan Kepala Desa Giri Makmur Nomor 12 Tahun 2026 perihal Penetapan Direksi BUMDes Giri Makmur Baru.", lampiran: ["SK_Kepala_Desa_Direktur.pdf"], riwayatPerubahan: ["2026-06-12 09:00 - Dokumen diunggah oleh admin", "2026-06-12 14:20 - Dokumen disetujui Kepala Desa"] },
  { id: "doc2", noDokumen: "120/SPK/GM-TKO/V/2026", tanggal: "2026-05-20", kategori: "PERJANJIAN", perihal: "MOU Kerjasama Supply Pupuk Non Subsidi PT Pupuk Kaltim", unitUsahaId: "toko", penanggungJawab: "Budi Santoso", status: "DISETUJUI", deskripsi: "Surat Perjanjian Kerjasama pasokan pupuk non subsidi harga agen grosir.", lampiran: ["MOU_Pupuk_Kaltim.pdf", "Daftar_Harga_Distributor.xlsx"], riwayatPerubahan: ["2026-05-20 11:30 - Dokumen diunggah Kepala Unit Toko"] },
  { id: "doc3", noDokumen: "10/LPJ/BUMDES/XII/2025", tanggal: "2025-12-31", kategori: "LPJ", perihal: "Laporan Pertanggungjawaban (LPJ) Akhir Tahun Buku 2025", unitUsahaId: "all", penanggungJawab: "Ikhwan Rosyid, S.E.", status: "DISETUJUI", deskripsi: "LPJ Resmi Gabungan Seluruh Unit Usaha BUMDes periode tahun buku 2025.", lampiran: ["LPJ_Gabungan_2025_Final.pdf", "Foto_Dokumentasi_Rapat_LPJ.zip"], riwayatPerubahan: ["2025-12-28 10:00 - Draft dibuat oleh pengurus", "2025-12-31 16:30 - LPJ disetujui dalam Musyawarah Desa (Musdes)"] },
  { id: "doc4", noDokumen: "15/BA/LPJ-Q2/VII/2026", tanggal: "2026-07-06", kategori: "BERITA_ACARA", perihal: "Berita Acara Serah Terima Dividen Pemerintah Desa Triwulan 2", unitUsahaId: "all", penanggungJawab: "Ikhwan Rosyid, S.E.", status: "MENUNGGU_PERSETUJUAN", deskripsi: "Penyerahan kontribusi PADes dari SHU Triwulan II sebesar Rp 18.500.000.", lampiran: ["Berita_Acara_Serah_Terima.docx", "Foto_Penyerahan.png"], riwayatPerubahan: ["2026-07-06 14:00 - Berita Acara diunggah oleh Ikhwan Rosyid"] }
];

export const INITIAL_DOKUMENTASI: DokumentasiKegiatan[] = [
  { id: "img1", judul: "Musyawarah Desa Pertanggungjawaban 2025", lokasi: "Balai Desa Giri Makmur", tanggal: "2025-12-31", kategori: "RAPAT", deskripsi: "Rapat musyawarah desa pemaparan kinerja keuangan BUMDes Giri Makmur tahun buku 2025 dihadiri perangkat desa, BPD, tokoh masyarakat dan perwakilan anggota simpan pinjam.", penanggungJawab: "Ikhwan Rosyid, S.E.", unitUsahaId: "all", albumFoto: ["musdes_1.png", "musdes_2.png", "musdes_3.png"] },
  { id: "img2", judul: "Pemasangan Jaringan Pipa Air Bersih Baru Dusun Sendang", lokasi: "Dusun Sendang RT 04", tanggal: "2026-04-12", kategori: "PEMBANGUNAN", deskripsi: "Gotong royong pemasangan instalasi pipa PVC 2 inch untuk menyambungkan 42 kepala keluarga baru dalam jaringan layanan air bersih Giri Tirta.", penanggungJawab: "Siti Rahayu", unitUsahaId: "air", albumFoto: ["pipa_sendang.jpg", "survey_sumber.jpg"] },
  { id: "img3", judul: "Pelatihan Kasir dan Pembukuan Berbasis Aplikasi ERP", lokasi: "Kantor BUMDes Pusat", tanggal: "2026-02-15", kategori: "PELATIHAN", deskripsi: "Pelatihan intensif penggunaan aplikasi POS kasir untuk unit toko dan pemahaman dasar COA akuntansi bagi para staf bendahara unit usaha.", penanggungJawab: "Rahmat Hidayat", unitUsahaId: "all", albumFoto: ["training_1.png"] }
];

export const INITIAL_RAB: Rab[] = [
  {
    id: "rab1",
    kegiatan: "Pengadaan Inventaris Sembako & Saprotan Unit Toko",
    tahun: "2026",
    unitUsahaId: "toko",
    totalAnggaran: 75000000,
    realisasi: 68500000,
    status: "DISETUJUI",
    items: [
      { id: "rit1", uraian: "Kulakan Beras Premium Cianjur (150 karung)", volume: 150, satuan: "Pcs", hargaSatuan: 65000, pajakPersen: 0, subtotal: 9750000 },
      { id: "rit2", uraian: "Kulakan Pupuk Urea Non Subsidi (200 karung)", volume: 200, satuan: "Karung", hargaSatuan: 115000, pajakPersen: 11, subtotal: 25530000 },
      { id: "rit3", uraian: "Minyak Goreng Sawit Kemasan 2L (300 dus)", volume: 300, satuan: "Dus", hargaSatuan: 120000, pajakPersen: 11, subtotal: 39960000 },
    ]
  },
  {
    id: "rab2",
    kegiatan: "Perawatan Sumur Bor & Penggantian Filter Pamsimas",
    tahun: "2026",
    unitUsahaId: "air",
    totalAnggaran: 15000000,
    realisasi: 14200000,
    status: "DISETUJUI",
    items: [
      { id: "rit4", uraian: "Membeli Filter Pasir Silika & Karbon Aktif", volume: 4, satuan: "Tabung", hargaSatuan: 1250000, pajakPersen: 0, subtotal: 5000000 },
      { id: "rit5", uraian: "Kabel Listrik & Aksesoris Pompa Sibel", volume: 1,  satuan: "Paket", hargaSatuan: 3500000, pajakPersen: 11, subtotal: 3885000 },
      { id: "rit6", uraian: "Jasa Teknisi Bor & Uji Debit Air Sumur", volume: 1, satuan: "Kegiatan", hargaSatuan: 5000000, pajakPersen: 0, subtotal: 5000000 },
    ]
  },
  {
    id: "rab3",
    kegiatan: "Promosi Wisata Alam Lembah Hijau & Brosur Kuliner",
    tahun: "2026",
    unitUsahaId: "wisata",
    totalAnggaran: 8000000,
    realisasi: 0,
    status: "MENUNGGU_SETUJU",
    items: [
      { id: "rit7", uraian: "Papan Reklame Banner Promosi Jalan Raya", volume: 3, satuan: "Unit", hargaSatuan: 1500000, pajakPersen: 11, subtotal: 4995000 },
      { id: "rit8", uraian: "Cetak Brosur Flyer Paket Outbound", volume: 1000, satuan: "Lembar", hargaSatuan: 2500, pajakPersen: 0, subtotal: 2500000 },
    ]
  }
];

export const INITIAL_SHU_SETTINGS: ShuSetting = {
  pusatPersen: 25,
  cadanganModalPersen: 20,
  danaSosialPersen: 10,
  pengurusPersen: 15,
  pemerintahDesaPersen: 15,
  unitUsahaPersen: 10,
  anggotaPersen: 5
};

export const INITIAL_AUDITS: AuditLog[] = [
  { id: "ad1", tanggal: "2026-07-08 08:15:30", username: "admin", role: "ADMIN", ipAddress: "192.168.1.10", aktivitas: "Melakukan login ke sistem informasi", modul: "Autentikasi" },
  { id: "ad2", tanggal: "2026-07-08 09:30:11", username: "unit_toko", role: "KEPALA_UNIT", ipAddress: "192.168.1.15", aktivitas: "Menambahkan Barang Baru: Beras Cianjur Premium 5kg", modul: "Master Data" },
  { id: "ad3", tanggal: "2026-07-08 10:45:00", username: "admin", role: "ADMIN", ipAddress: "192.168.1.10", aktivitas: "Menerbitkan Jurnal Umum Transaksi Sembako", modul: "Akuntansi" },
];

export interface ERPDatabase {
  units: UnitUsaha[];
  users: Pengguna[];
  coa: CoaAccount[];
  jurnal: JurnalEntry[];
  transaksi: TransaksiKeuangan[];
  barang: Barang[];
  anggota: Anggota[];
  pinjaman: Pinjaman[];
  aset: Aset[];
  pegawai: Pegawai[];
  slipGaji: SlipGaji[];
  dokumen: SuratDokumen[];
  dokumentasi: DokumentasiKegiatan[];
  rab: Rab[];
  shuSetting: ShuSetting;
  audits: AuditLog[];
  tabungan: TabunganUsp[];
  inventory: BarangInventory[];
  inventoryLog: InventoryLog[];
}

// Global Storage Service Class
class StorageService {
  private key = "BUMDES_ERP_DATABASE_V1";

  getDatabase(): ERPDatabase {
    const data = localStorage.getItem(this.key);
    if (!data) {
      const db: ERPDatabase = {
        units: INITIAL_UNITS,
        users: INITIAL_USERS,
        coa: INITIAL_COA,
        jurnal: INITIAL_JURNAL,
        transaksi: INITIAL_TRANSAKSI,
        barang: INITIAL_BARANG.map(b => ({
          ...b,
          sku: b.kode,
          stokMin: b.minStok
        })),
        anggota: INITIAL_ANGGOTA.map(a => ({
          ...a,
          dusun: a.alamat.includes("Krajan") ? "Dusun Krajan" : a.alamat.includes("Sendang") ? "Dusun Sendang" : "Dusun Mulyo",
          tabunganPokok: a.simpananPokok,
          tabunganWajib: a.simpananWajib,
          tabunganSukarela: a.simpananSukarela
        })),
        pinjaman: INITIAL_PINJAMAN.map(p => ({
          ...p,
          noPinjaman: p.noKontrak,
          bungaFlatBulanan: p.bungaPersenBulanan,
          tanggalPencairan: p.tanggalPersetujuan || p.tanggalPengajuan
        })),
        aset: INITIAL_ASETS.map(as => ({
          ...as,
          nilaiResidu: 0
        })),
        pegawai: INITIAL_PEGAWAI,
        slipGaji: [],
        dokumen: INITIAL_DOKUMEN,
        dokumentasi: INITIAL_DOKUMENTASI,
        rab: INITIAL_RAB,
        shuSetting: INITIAL_SHU_SETTINGS,
        audits: INITIAL_AUDITS,
        tabungan: [
          { id: "tab1", tanggal: "2026-07-01", noKwitansi: "USP-TAB-001", anggotaId: "ang1", anggotaNama: "Sukardi", tipe: "SETORAN", jenis: "SUKARELA", jumlah: 150000, keterangan: "Setoran rutin bulanan", unitUsahaId: "sp", petugas: "Hadi Wijaya" }
        ],
        inventory: INITIAL_BARANG.map(b => ({
          ...b,
          sku: b.kode,
          stokMin: b.minStok
        })),
        inventoryLog: [
          { id: "log1", tanggal: "2026-07-01", sku: "BRG-001", nama: "Beras Cianjur Premium 5kg", tipe: "MASUK", jumlah: 150, petugas: "Budi Santoso", keterangan: "Stok awal gudang utama toko", unitUsahaId: "toko" },
          { id: "log2", tanggal: "2026-07-01", sku: "BRG-002", nama: "Minyak Goreng Filma 2L", tipe: "MASUK", jumlah: 240, petugas: "Budi Santoso", keterangan: "Stok awal gudang utama toko", unitUsahaId: "toko" },
          { id: "log3", tanggal: "2026-07-01", sku: "BRG-003", nama: "Gula Pasir Gulaku 1kg", tipe: "MASUK", jumlah: 180, petugas: "Budi Santoso", keterangan: "Stok awal gudang utama toko", unitUsahaId: "toko" }
        ]
      };
      this.saveDatabase(db);
      return db;
    }
    try {
      const db: ERPDatabase = JSON.parse(data);
      // Run runtime migrations/fixes for safety
      if (db.inventory) {
        db.inventory = db.inventory.map(item => ({
          ...item,
          sku: item.sku || item.kode,
          stokMin: item.stokMin !== undefined ? item.stokMin : item.minStok
        }));
      } else {
        db.inventory = [];
      }
      if (db.barang) {
        db.barang = db.barang.map(item => ({
          ...item,
          sku: item.sku || item.kode,
          stokMin: item.stokMin !== undefined ? item.stokMin : item.minStok
        }));
      } else {
        db.barang = [];
      }
      if (!db.users) {
        db.users = INITIAL_USERS;
      }
      return db;
    } catch {
      localStorage.removeItem(this.key);
      return this.getDatabase();
    }
  }

  saveDatabase(db: ERPDatabase): void {
    localStorage.setItem(this.key, JSON.stringify(db));
  }

  logActivity(username: string, role: string, aktivitas: string, modul: string) {
    const db = this.getDatabase();
    const newLog: AuditLog = {
      id: `ad_${Date.now()}`,
      tanggal: new Date().toISOString().replace('T', ' ').substring(0, 19),
      username,
      role,
      ipAddress: "127.0.0.1 (Local Client)",
      aktivitas,
      modul
    };
    db.audits.unshift(newLog);
    this.saveDatabase(db);
  }
}

export const dbService = new StorageService();
