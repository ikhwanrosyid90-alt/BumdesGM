/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Role {
  ADMIN = "ADMIN",
  PENGURUS = "PENGURUS",
  AUDITOR = "AUDITOR",
  KEPALA_UNIT = "KEPALA_UNIT",
}

export interface UnitUsaha {
  id: string;
  nama: string;
  kode: string;
  deskripsi: string;
  pj: string;
}

export interface Pengguna {
  id: string;
  username: string;
  nama: string;
  role: Role;
  unitUsahaId: string; // "all" for Pusat
  aktif: boolean;
}

export interface CoaAccount {
  code: string;       // level 5 code, e.g. "11101"
  name: string;
  level: number;      // 1 to 5
  parentCode: string | null;
  type: "ASET" | "KEWAJIBAN" | "EKUITAS" | "PENDAPATAN" | "BEBAN";
  normalBalance: "DEBET" | "KREDIT";
  initialBalance: number;
  balance: number;
  active: boolean;
}

export interface JurnalEntry {
  id: string;
  tanggal: string;
  noBukti: string;
  referensi: string;
  keterangan: string;
  unitUsahaId: string;
  coaCode: string;
  debet: number;
  kredit: number;
  posted: boolean;
}

export interface TransaksiKeuangan {
  id: string;
  tanggal: string;
  noKwitansi: string;
  tipe: "MASUK" | "KELUAR" | "TRANSFER";
  kategori: string;
  jumlah: number;
  keterangan: string;
  unitUsahaId: string;
  metodePembayaran: string;
  sumberRekening: string;
  tujuanRekening?: string;
  lampiran: string[]; // multi upload files
  piutangId?: string;
  hutangId?: string;
}

export interface Barang {
  id: string;
  kode?: string;
  sku?: string;
  nama: string;
  kategori: string;
  satuan?: string;
  stok: number;
  minStok?: number;
  stokMin?: number;
  hargaBeli: number;
  hargaJual: number;
  unitUsahaId?: string;
  gudang?: string;
}

export interface TransaksiBarang {
  id: string;
  tanggal: string;
  tipe: "MASUK" | "KELUAR" | "MUTASI";
  barangId: string;
  jumlah: number;
  hargaSatuan: number;
  gudangAsal?: string;
  gudangTujuan?: string;
  keterangan: string;
  unitUsahaId: string;
}

export interface Anggota {
  id: string;
  noAnggota: string;
  nama: string;
  nik: string;
  alamat: string;
  dusun?: string;
  telepon: string;
  simpananPokok: number;
  simpananWajib: number;
  simpananSukarela: number;
  tabunganPokok?: number;
  tabunganWajib?: number;
  tabunganSukarela?: number;
  tanggalGabung: string;
}

export interface Pinjaman {
  id: string;
  noPinjaman?: string;
  noKontrak?: string;
  anggotaId?: string;
  anggotaNama?: string;
  jumlahPinjaman?: number;
  bungaPersenBulanan?: number;
  bungaFlatBulanan?: number;
  tenorBulan?: number;
  tanggalPengajuan?: string;
  tanggalPencairan?: string;
  tanggalPersetujuan?: string;
  status?: "PENDING" | "DISETUJUI" | "DITOLAK" | "LUNAS" | string;
  sisaPokok?: number;
  sisaBunga?: number;
  angsuranPerBulan?: number;
  angsuranKe?: number;
  riwayatAngsuran?: AngsuranRecord[];
}

export interface AngsuranRecord {
  id: string;
  tanggal: string;
  noKwitansi: string;
  angsuranKe: number;
  bayarPokok: number;
  bayarBunga: number;
  bayarDenda: number;
  totalBayar: number;
}

export interface Aset {
  id: string;
  kode?: string;
  nama: string;
  tanggalBeli: string;
  hargaPerolehan: number;
  nilaiResidu?: number;
  masaManfaatTahun: number;
  penyusutanAkumulasi?: number;
  nilaiBuku?: number;
  unitUsahaId: string;
  kategori: string;
}

export interface Pegawai {
  id: string;
  nama: string;
  jabatan: string;
  gajiPokok: number;
  tunjangan: number;
  potongan: number;
  unitUsahaId: string;
  rekening: string;
}

export interface SlipGaji {
  id: string;
  bulanTahun: string; // e.g. "07-2026"
  pegawaiId: string;
  namaPegawai: string;
  jabatan: string;
  gajiPokok: number;
  tunjangan: number;
  potongan: number;
  totalGaji: number;
  tanggalDibayar: string;
  status: "DIBAYAR" | "PENDING";
}

export interface SuratDokumen {
  id: string;
  noDokumen: string;
  tanggal: string;
  kategori: string;
  perihal: string;
  unitUsahaId: string;
  penanggungJawab: string;
  status: string;
  deskripsi?: string;
  lampiran: string[]; // multiple uploaded file names
  riwayatPerubahan?: string[]; // audit log string
}

export interface DokumentasiKegiatan {
  id: string;
  judul: string;
  lokasi: string;
  tanggal: string;
  kategori: "RAPAT" | "PELATIHAN" | "PEMBANGUNAN" | "OPERASIONAL" | "LAINNYA";
  deskripsi: string;
  penanggungJawab: string;
  unitUsahaId: string;
  albumFoto: string[]; // multi upload files
}

export interface RabItem {
  id: string;
  uraian: string;
  volume: number;
  satuan: string;
  hargaSatuan: number;
  pajakPersen: number;
  subtotal: number;
}

export interface Rab {
  id: string;
  kegiatan?: string;
  tahun: string | number;
  unitUsahaId: string;
  items?: RabItem[];
  totalAnggaran?: number;
  anggaran?: number;
  kategori?: string;
  realisasi?: number;
  status?: string;
}

export interface ShuSetting {
  pusatPersen: number;
  cadanganModalPersen: number;
  danaSosialPersen: number;
  pengurusPersen: number;
  pemerintahDesaPersen: number;
  unitUsahaPersen: number;
  anggotaPersen: number;
}

export interface AuditLog {
  id: string;
  tanggal: string;
  username: string;
  role: string;
  ipAddress: string;
  aktivitas: string;
  modul: string;
}

// LEGACY ALIASES & MODELS FOR SUB-MODULE COMPATIBILITY
export type AsetBumdes = Aset;
export type BarangInventory = Barang;
export type DokumenArsip = SuratDokumen;
export type RabAnggaran = Rab;

export interface InventoryLog {
  id: string;
  tanggal: string;
  sku?: string;
  nama?: string;
  barangId?: string;
  tipe: string;
  jumlah: number;
  petugas?: string;
  operator?: string;
  keterangan: string;
  unitUsahaId?: string;
}

export interface AnggotaUsp {
  id: string;
  noAnggota: string;
  nama: string;
  nik: string;
  alamat: string;
  dusun: string;
  telepon: string;
  tabunganPokok: number;
  tabunganWajib: number;
  tabunganSukarela: number;
  tanggalGabung: string;
}

export interface PinjamanUsp {
  id: string;
  noPinjaman?: string;
  noKontrak?: string;
  anggotaId?: string;
  anggotaNama?: string;
  jumlahPinjaman?: number;
  bungaFlatBulanan?: number;
  bungaPersenBulanan?: number;
  tenorBulan?: number;
  tanggalPengajuan?: string;
  tanggalPencairan?: string;
  tanggalPersetujuan?: string;
  status?: string;
  sisaPokok?: number;
  sisaBunga?: number;
  angsuranPerBulan?: number;
  angsuranKe?: number;
  riwayatAngsuran?: AngsuranRecord[];
}

export interface TabunganUsp {
  id: string;
  tanggal: string;
  noKwitansi?: string;
  anggotaId: string;
  anggotaNama?: string;
  tipe: "SETORAN" | "PENARIKAN";
  jenis: "POKOK" | "WAJIB" | "SUKARELA";
  jumlah: number;
  keterangan?: string;
  unitUsahaId?: string;
  petugas?: string;
  operator?: string;
}

