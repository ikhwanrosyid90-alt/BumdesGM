/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CoaAccount } from "../types";

export const INITIAL_COA: CoaAccount[] = [
  // LEVEL 1
  { code: "10000", name: "ASET", level: 1, parentCode: null, type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "20000", name: "KEWAJIBAN", level: 1, parentCode: null, type: "KEWAJIBAN", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },
  { code: "30000", name: "EKUITAS", level: 1, parentCode: null, type: "EKUITAS", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },
  { code: "40000", name: "PENDAPATAN", level: 1, parentCode: null, type: "PENDAPATAN", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },
  { code: "50000", name: "BEBAN", level: 1, parentCode: null, type: "BEBAN", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },

  // LEVEL 2 - Aset
  { code: "11000", name: "ASET LANCAR", level: 2, parentCode: "10000", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "12000", name: "ASET TETAP", level: 2, parentCode: "10000", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },

  // LEVEL 2 - Kewajiban
  { code: "21000", name: "KEWAJIBAN JANGKA PENDEK", level: 2, parentCode: "20000", type: "KEWAJIBAN", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },

  // LEVEL 2 - Ekuitas
  { code: "31000", name: "MODAL BUMDES", level: 2, parentCode: "30000", type: "EKUITAS", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },
  { code: "32000", name: "CADANGAN MODAL", level: 2, parentCode: "30000", type: "EKUITAS", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },
  { code: "33000", name: "LABA RUGI DITAHAN & BERJALAN", level: 2, parentCode: "30000", type: "EKUITAS", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },

  // LEVEL 3 - Aset Lancar
  { code: "11100", name: "KAS & SETARA KAS", level: 3, parentCode: "11000", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "11200", name: "BANK & REKENING", level: 3, parentCode: "11000", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "11300", name: "PIUTANG USAHA & ANGGOTA", level: 3, parentCode: "11000", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "11400", name: "PERSEDIAAN BARANG", level: 3, parentCode: "11000", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },

  // LEVEL 3 - Aset Tetap
  { code: "12100", name: "BANGUNAN KANTOR & FASILITAS", level: 3, parentCode: "12000", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "12200", name: "PERALATAN, MESIN & KENDARAAN", level: 3, parentCode: "12000", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },

  // LEVEL 3 - Kewajiban Pendek
  { code: "21100", name: "HUTANG USAHA & SUPPLIER", level: 3, parentCode: "21000", type: "KEWAJIBAN", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },
  { code: "21200", name: "HUTANG SIMPANAN ANGGOTA", level: 3, parentCode: "21000", type: "KEWAJIBAN", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },

  // LEVEL 4 - Kas & Setara Kas
  { code: "11110", name: "KAS OPERASIONAL UNIT USAHA", level: 4, parentCode: "11100", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },

  // LEVEL 4 - Bank
  { code: "11210", name: "BANK MITRA BUMDES", level: 4, parentCode: "11200", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },

  // LEVEL 4 - Piutang
  { code: "11310", name: "PIUTANG DAGANG DAN JASA", level: 4, parentCode: "11300", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "11320", name: "PIUTANG SIMPAN PINJAM", level: 4, parentCode: "11300", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },

  // LEVEL 4 - Persediaan
  { code: "11410", name: "PERSEDIAAN BARANG TOKO", level: 4, parentCode: "11400", type: "ASET", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },

  // LEVEL 5 - DETAIL AKUN (Dapat digunakan untuk jurnal transaksi secara langsung)
  // Kas Detail (Berdasarkan Unit Usaha)
  { code: "11101", name: "Kas Utama BUMDes Pusat", level: 5, parentCode: "11110", type: "ASET", normalBalance: "DEBET", initialBalance: 45000000, balance: 45000000, active: true },
  { code: "11102", name: "Kas Unit Toko Desa", level: 5, parentCode: "11110", type: "ASET", normalBalance: "DEBET", initialBalance: 20000000, balance: 20000000, active: true },
  { code: "11103", name: "Kas Unit Air Bersih (Pamsimas)", level: 5, parentCode: "11110", type: "ASET", normalBalance: "DEBET", initialBalance: 12500000, balance: 12500000, active: true },
  { code: "11104", name: "Kas Unit Simpan Pinjam", level: 5, parentCode: "11110", type: "ASET", normalBalance: "DEBET", initialBalance: 35000000, balance: 35000000, active: true },
  { code: "11105", name: "Kas Unit Jasa Pariwisata", level: 5, parentCode: "11110", type: "ASET", normalBalance: "DEBET", initialBalance: 15000000, balance: 15000000, active: true },

  // Bank Detail
  { code: "11201", name: "Bank Mandiri BUMDes Pusat", level: 5, parentCode: "11210", type: "ASET", normalBalance: "DEBET", initialBalance: 125000000, balance: 125000000, active: true },
  { code: "11202", name: "Bank Jatim Unit Air Bersih", level: 5, parentCode: "11210", type: "ASET", normalBalance: "DEBET", initialBalance: 40000000, balance: 40000000, active: true },
  { code: "11203", name: "Bank Jatim Unit Simpan Pinjam", level: 5, parentCode: "11210", type: "ASET", normalBalance: "DEBET", initialBalance: 85000000, balance: 85000000, active: true },

  // Piutang Detail
  { code: "11301", name: "Piutang Penjualan Barang Toko", level: 5, parentCode: "11310", type: "ASET", normalBalance: "DEBET", initialBalance: 8400000, balance: 8400000, active: true },
  { code: "11302", name: "Piutang Pinjaman Anggota (Simpan Pinjam)", level: 5, parentCode: "11320", type: "ASET", normalBalance: "DEBET", initialBalance: 112000000, balance: 112000000, active: true },

  // Persediaan Detail
  { code: "11401", name: "Persediaan Barang Sembako Toko", level: 5, parentCode: "11410", type: "ASET", normalBalance: "DEBET", initialBalance: 32000000, balance: 32000000, active: true },
  { code: "11402", name: "Persediaan Barang Kerajinan Wisata", level: 5, parentCode: "11410", type: "ASET", normalBalance: "DEBET", initialBalance: 14500000, balance: 14500000, active: true },

  // Aset Tetap Detail
  { code: "12101", name: "Tanah & Gedung BUMDes Kantor Pusat", level: 5, parentCode: "12100", type: "ASET", normalBalance: "DEBET", initialBalance: 350000000, balance: 350000000, active: true },
  { code: "12102", name: "Akumulasi Penyusutan Gedung BUMDes", level: 5, parentCode: "12100", type: "ASET", normalBalance: "KREDIT", initialBalance: 35000000, balance: 35000000, active: true },
  { code: "12201", name: "Kendaraan Operasional Motor", level: 5, parentCode: "12200", type: "ASET", normalBalance: "DEBET", initialBalance: 18000000, balance: 18000000, active: true },
  { code: "12202", name: "Akumulasi Penyusutan Kendaraan", level: 5, parentCode: "12200", type: "ASET", normalBalance: "KREDIT", initialBalance: 3600000, balance: 3600000, active: true },
  { code: "12203", name: "Mesin Pompa & Jaringan Pamsimas", level: 5, parentCode: "12200", type: "ASET", normalBalance: "DEBET", initialBalance: 75000000, balance: 75000000, active: true },
  { code: "12204", name: "Akumulasi Penyusutan Pompa Pamsimas", level: 5, parentCode: "12200", type: "ASET", normalBalance: "KREDIT", initialBalance: 15000000, balance: 15000000, active: true },

  // Kewajiban / Hutang Detail
  { code: "21101", name: "Hutang Dagang Agen Sembako", level: 5, parentCode: "21100", type: "KEWAJIBAN", normalBalance: "KREDIT", initialBalance: 12500000, balance: 12500000, active: true },
  { code: "21201", name: "Simpanan Pokok Tabungan Anggota", level: 5, parentCode: "21200", type: "KEWAJIBAN", normalBalance: "KREDIT", initialBalance: 42000000, balance: 42000000, active: true },
  { code: "21202", name: "Simpanan Wajib Tabungan Anggota", level: 5, parentCode: "21200", type: "KEWAJIBAN", normalBalance: "KREDIT", initialBalance: 31000000, balance: 31000000, active: true },
  { code: "21203", name: "Simpanan Sukarela Tabungan Anggota", level: 5, parentCode: "21200", type: "KEWAJIBAN", normalBalance: "KREDIT", initialBalance: 58000000, balance: 58000000, active: true },

  // Ekuitas Detail
  { code: "31101", name: "Modal Pemerintah Desa", level: 5, parentCode: "31000", type: "EKUITAS", normalBalance: "KREDIT", initialBalance: 350000000, balance: 350000000, active: true },
  { code: "31102", name: "Modal Hibah Pihak Ketiga", level: 5, parentCode: "31000", type: "EKUITAS", normalBalance: "KREDIT", initialBalance: 50000000, balance: 50000000, active: true },
  { code: "32101", name: "Cadangan Modal Sisa Hasil Usaha", level: 5, parentCode: "32000", type: "EKUITAS", normalBalance: "KREDIT", initialBalance: 34000000, balance: 34000000, active: true },
  { code: "33101", name: "Laba Ditahan Tahun-Tahun Lalu", level: 5, parentCode: "33000", type: "EKUITAS", normalBalance: "KREDIT", initialBalance: 24700000, balance: 24700000, active: true },
  { code: "33102", name: "Sisa Hasil Usaha (SHU) Tahun Berjalan", level: 5, parentCode: "33000", type: "EKUITAS", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },

  // Pendapatan Detail
  { code: "41101", name: "Pendapatan Toko Desa (Tunai & Kredit)", level: 5, parentCode: "41000", type: "PENDAPATAN", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },
  { code: "41201", name: "Pendapatan Jasa Air Bersih Pamsimas", level: 5, parentCode: "41000", type: "PENDAPATAN", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },
  { code: "41301", name: "Pendapatan Jasa Bunga Simpan Pinjam", level: 5, parentCode: "41000", type: "PENDAPATAN", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },
  { code: "41302", name: "Pendapatan Denda Keterlambatan Kredit", level: 5, parentCode: "41000", type: "PENDAPATAN", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },
  { code: "41401", name: "Pendapatan Tiket Wisata & Parkir", level: 5, parentCode: "41000", type: "PENDAPATAN", normalBalance: "KREDIT", initialBalance: 0, balance: 0, active: true },

  // Beban Detail
  { code: "51101", name: "Beban Gaji Pengurus & Pegawai", level: 5, parentCode: "51000", type: "BEBAN", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "51201", name: "Beban Listrik & Internet Kantor", level: 5, parentCode: "51000", type: "BEBAN", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "51301", name: "Harga Pokok Penjualan (HPP) Sembako", level: 5, parentCode: "51000", type: "BEBAN", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "51401", name: "Beban Pemeliharaan Pompa Air & Sarana", level: 5, parentCode: "51000", type: "BEBAN", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "51501", name: "Beban Alat Tulis Kantor & Konsumsi", level: 5, parentCode: "51000", type: "BEBAN", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "51601", name: "Beban Penyusutan Gedung", level: 5, parentCode: "51000", type: "BEBAN", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "51602", name: "Beban Penyusutan Kendaraan", level: 5, parentCode: "51000", type: "BEBAN", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true },
  { code: "51603", name: "Beban Penyusutan Pompa Air", level: 5, parentCode: "51000", type: "BEBAN", normalBalance: "DEBET", initialBalance: 0, balance: 0, active: true }
];
