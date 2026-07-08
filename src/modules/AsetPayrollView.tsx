/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { ERPDatabase, dbService } from "../utils/db";
import { AsetBumdes, Pegawai, Role } from "../types";
import {
  Briefcase,
  Users,
  Printer,
  Calendar,
  DollarSign,
  TrendingUp,
  Percent,
  Plus,
  FileCheck,
  CheckCircle,
  Activity
} from "lucide-react";

interface AsetPayrollProps {
  db: ERPDatabase;
  setDb: (db: ERPDatabase) => void;
  selectedUnit: string;
  userRole: Role;
  initialSubTab?: "aset" | "payroll";
}

export default function AsetPayrollView({
  db,
  setDb,
  selectedUnit,
  userRole,
  initialSubTab
}: AsetPayrollProps) {
  const [activeSubTab, setActiveSubTab] = useState<"aset" | "payroll">(initialSubTab || "aset");

  React.useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Selected employee for printing pay slip
  const [selectedSlipPegawai, setSelectedSlipPegawai] = useState<Pegawai | null>(null);

  // States for adding Assets
  const [isAsetModalOpen, setIsAsetModalOpen] = useState(false);
  const [asetForm, setAsetForm] = useState({
    nama: "",
    kategori: "KENDARAAN",
    tanggalBeli: "2026-01-15",
    hargaPerolehan: 45000000,
    masaManfaatTahun: 5,
    nilaiResidu: 5000000,
    unitUsahaId: "wisata"
  });

  const canModify = useMemo(() => {
    return userRole === Role.ADMIN || userRole === Role.PENGURUS;
  }, [userRole]);

  // Filters
  const filteredAset = useMemo(() => {
    if (selectedUnit === "all") return db.aset;
    return db.aset.filter((a) => a.unitUsahaId === selectedUnit);
  }, [db.aset, selectedUnit]);

  const filteredPegawai = useMemo(() => {
    if (selectedUnit === "all") return db.pegawai;
    return db.pegawai.filter((p) => p.unitUsahaId === selectedUnit);
  }, [db.pegawai, selectedUnit]);

  // 1. Calculate Asset Depreciation (Straight Line Method)
  // Formula: Penyusutan Bulanan = (Harga Perolehan - Nilai Residu) / (Masa Manfaat * 12)
  const calculatedAssets = useMemo(() => {
    return filteredAset.map((asset) => {
      const { hargaPerolehan, nilaiResidu, masaManfaatTahun } = asset;
      const totalDepreciable = hargaPerolehan - nilaiResidu;
      const lifespanMonths = masaManfaatTahun * 12;
      const monthlyDepr = lifespanMonths > 0 ? totalDepreciable / lifespanMonths : 0;

      // Calculate accumulated depreciation based on months elapsed between buy date and current (July 2026)
      const buyDate = new Date(asset.tanggalBeli);
      const currentDate = new Date("2026-07-08");

      let elapsedMonths = (currentDate.getFullYear() - buyDate.getFullYear()) * 12 + (currentDate.getMonth() - buyDate.getMonth());
      elapsedMonths = Math.max(0, Math.min(lifespanMonths, elapsedMonths));

      const accumulatedDepr = monthlyDepr * elapsedMonths;
      const bookValue = Math.max(nilaiResidu, hargaPerolehan - accumulatedDepr);

      return {
        ...asset,
        monthlyDepreciation: monthlyDepr,
        accumulatedDepreciation: accumulatedDepr,
        bookValue
      };
    });
  }, [filteredAset]);

  // Save new fixed asset
  const handleSaveAset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      alert("🔐 Hak Akses Terbatas untuk mendaftarkan Aset Tetap.");
      return;
    }

    const newAset: AsetBumdes = {
      id: `ast_${Date.now()}`,
      nama: asetForm.nama,
      kategori: asetForm.kategori,
      tanggalBeli: asetForm.tanggalBeli,
      hargaPerolehan: Number(asetForm.hargaPerolehan),
      masaManfaatTahun: Number(asetForm.masaManfaatTahun),
      nilaiResidu: Number(asetForm.nilaiResidu),
      unitUsahaId: asetForm.unitUsahaId
    };

    // Auto journal posting for asset purchase (Debet: Aset, Kredit: Kas)
    const journalId = `jr_ast_${Date.now()}`;
    const jrNo = `JR-AST-${Math.floor(100 + Math.random() * 900)}`;
    const todayStr = "2026-07-08";

    // Debit: Aset Tetap Peralatan / Mesin (12101)
    const journalDebit = {
      id: `${journalId}_db`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: "ASSET-PURCHASE",
      keterangan: `Pembelian Aset Tetap: ${newAset.nama}`,
      unitUsahaId: newAset.unitUsahaId,
      coaCode: "12101",
      debet: newAset.hargaPerolehan,
      kredit: 0,
      posted: true
    };

    // Credit: Kas/Bank (depending on unit)
    let creditCoa = "11101"; // default Pusat
    if (newAset.unitUsahaId === "toko") creditCoa = "11102";
    if (newAset.unitUsahaId === "air") creditCoa = "11103";
    if (newAset.unitUsahaId === "sp") creditCoa = "11104";
    if (newAset.unitUsahaId === "wisata") creditCoa = "11105";

    const journalKredit = {
      id: `${journalId}_kr`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: "ASSET-PURCHASE",
      keterangan: `Kredit Pengeluaran Kas atas Pembelian Aset`,
      unitUsahaId: newAset.unitUsahaId,
      coaCode: creditCoa,
      debet: 0,
      kredit: newAset.hargaPerolehan,
      posted: true
    };

    // Update balances of COA Accounts
    const updatedCoa = db.coa.map((acc) => {
      if (acc.code === "12101") {
        return { ...acc, balance: acc.balance + newAset.hargaPerolehan };
      }
      if (acc.code === creditCoa) {
        return { ...acc, balance: acc.balance - newAset.hargaPerolehan };
      }
      return acc;
    });

    const newDb: ERPDatabase = {
      ...db,
      aset: [...db.aset, newAset],
      jurnal: [...db.jurnal, journalDebit, journalKredit],
      coa: updatedCoa
    };

    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity(
      "Ikhwan Rosyid",
      userRole,
      `Aset - Menambahkan Aset Tetap Baru ${newAset.nama}: Rp ${newAset.hargaPerolehan.toLocaleString("id-ID")}`,
      "Aset"
    );

    setIsAsetModalOpen(false);
    alert(`🎉 Aset tetap ${newAset.nama} berhasil didaftarkan & otomatis dicatat di Buku Besar!`);
  };

  // Trigger formal print dialog for pay slip
  const handlePrintSlip = (peg: Pegawai) => {
    setSelectedSlipPegawai(peg);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <div className="space-y-6 fade-in p-1">
      {/* Sub tabs controllers */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto no-print">
        <button
          onClick={() => setActiveSubTab("aset")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "aset" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Briefcase size={15} /> Inventaris & Aset Tetap (Depresiasi)
        </button>
        <button
          onClick={() => setActiveSubTab("payroll")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "payroll" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users size={15} /> Penggajian Staf (Payroll Slip)
        </button>
      </div>

      {/* Action panel */}
      {activeSubTab === "aset" && (
        <div className="flex justify-end gap-2 no-print">
          <button
            onClick={() => {
              if (!canModify) {
                alert("🔐 Role Anda tidak memiliki wewenang meregistrasi aset.");
                return;
              }
              setIsAsetModalOpen(true);
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md shrink-0"
          >
            <Plus size={14} /> Registrasi Aset Tetap Baru
          </button>
        </div>
      )}

      {/* SUB TAB RENDERINGS */}

      {/* 1. Manajemen Aset Tetap */}
      {activeSubTab === "aset" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 font-sans leading-normal flex items-start gap-1">
            <Activity size={14} className="text-emerald-500 shrink-0 mt-0.5" />
            <span>Kalkulasi depresiasi aset tetap BUMDes menggunakan <strong>Metode Garis Lurus (Straight Line)</strong> secara otomatis setiap akhir bulan pembukuan.</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Nama Barang Aset</th>
                  <th className="p-3.5">Unit Penanggung Jawab</th>
                  <th className="p-3.5">Tanggal Beli</th>
                  <th className="p-3.5 text-right">Harga Perolehan</th>
                  <th className="p-3.5 text-center">Manfaat</th>
                  <th className="p-3.5 text-right">Residu</th>
                  <th className="p-3.5 text-right">Penyusutan Bulanan</th>
                  <th className="p-3.5 text-right">Akumulasi Penyusutan</th>
                  <th className="p-3.5 text-right">Nilai Buku</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold font-sans text-slate-600">
                {calculatedAssets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{asset.nama}</td>
                    <td className="p-3.5 uppercase font-mono text-[10px] text-emerald-800">{asset.unitUsahaId}</td>
                    <td className="p-3.5 font-mono text-slate-400">{asset.tanggalBeli}</td>
                    <td className="p-3.5 text-right font-mono text-slate-950">Rp {asset.hargaPerolehan.toLocaleString("id-ID")}</td>
                    <td className="p-3.5 text-center font-mono">{asset.masaManfaatTahun} tahun</td>
                    <td className="p-3.5 text-right font-mono text-slate-400">Rp {asset.nilaiResidu.toLocaleString("id-ID")}</td>
                    <td className="p-3.5 text-right font-mono text-rose-600">Rp {asset.monthlyDepreciation.toLocaleString("id-ID")}</td>
                    <td className="p-3.5 text-right font-mono text-rose-700">Rp {asset.accumulatedDepreciation.toLocaleString("id-ID")}</td>
                    <td className="p-3.5 text-right font-mono font-bold text-emerald-700">Rp {asset.bookValue.toLocaleString("id-ID")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Payroll Penggajian */}
      {activeSubTab === "payroll" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Nama Pegawai</th>
                  <th className="p-3.5">Jabatan Kerja</th>
                  <th className="p-3.5">Unit Penempatan</th>
                  <th className="p-3.5 text-right">Gaji Pokok</th>
                  <th className="p-3.5 text-right">Tunjangan Jabatan</th>
                  <th className="p-3.5 text-right">Potongan BPJS / Pajak</th>
                  <th className="p-3.5 text-right">Sisa Net Gaji Bersih</th>
                  <th className="p-3.5 text-center">Aksi Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold font-sans text-slate-600">
                {filteredPegawai.map((peg) => {
                  const netGaji = peg.gajiPokok + peg.tunjangan - peg.potongan;
                  return (
                    <tr key={peg.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3.5 font-bold text-slate-900">{peg.nama}</td>
                      <td className="p-3.5 text-slate-600">{peg.jabatan}</td>
                      <td className="p-3.5 uppercase font-mono text-[10px] text-emerald-800">{peg.unitUsahaId}</td>
                      <td className="p-3.5 text-right font-mono">Rp {peg.gajiPokok.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 text-right font-mono text-emerald-600">+Rp {peg.tunjangan.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 text-right font-mono text-rose-600">-Rp {peg.potongan.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-slate-950">Rp {netGaji.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 text-center">
                        <button
                          onClick={() => handlePrintSlip(peg)}
                          className="bg-slate-900 hover:bg-slate-800 text-white font-sans text-[10px] px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 mx-auto transition-all"
                        >
                          <Printer size={12} /> Cetak Slip Gaji
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FORMAL SLIP GAJI PRINT PREVIEW ELEMENT (Visible only during browser print context) */}
      {selectedSlipPegawai && (
        <div className="hidden print:block p-8 bg-white border border-slate-300 rounded-lg max-w-2xl mx-auto space-y-6 text-black print-card text-xs">
          <div className="text-center space-y-1 border-b pb-3">
            <h2 className="font-display font-bold text-base">BUMDES GIRI MAKMUR SLEMAN</h2>
            <h3 className="font-display font-semibold text-xs">SLIP GAJI RESMI KARYAWAN</h3>
            <p className="text-[10px] text-slate-500 font-mono">Periode Bulan: Juli 2026</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p><strong>Nama Pegawai:</strong> {selectedSlipPegawai.nama}</p>
              <p><strong>Jabatan:</strong> {selectedSlipPegawai.jabatan}</p>
            </div>
            <div className="text-right">
              <p><strong>Unit Kerja:</strong> {selectedSlipPegawai.unitUsahaId.toUpperCase()}</p>
              <p><strong>No Rekening:</strong> {selectedSlipPegawai.rekening || "-"}</p>
            </div>
          </div>

          <div className="border-t border-b py-4 space-y-2">
            <div className="flex justify-between font-bold">
              <span>KOMPONEN PENERIMAAN (EARNINGS)</span>
              <span>IDR</span>
            </div>
            <div className="flex justify-between pl-4">
              <span>Gaji Pokok Bulanan</span>
              <span>Rp {selectedSlipPegawai.gajiPokok.toLocaleString("id-ID")}</span>
            </div>
            <div className="flex justify-between pl-4 text-emerald-700">
              <span>Tunjangan Jabatan & Transport</span>
              <span>+Rp {selectedSlipPegawai.tunjangan.toLocaleString("id-ID")}</span>
            </div>

            <div className="flex justify-between font-bold pt-2 border-t">
              <span>KOMPONEN POTONGAN (DEDUCTIONS)</span>
              <span>IDR</span>
            </div>
            <div className="flex justify-between pl-4 text-rose-600">
              <span>Potongan BPJS & Pajak Pph21</span>
              <span>-Rp {selectedSlipPegawai.potongan.toLocaleString("id-ID")}</span>
            </div>
          </div>

          <div className="flex justify-between font-bold text-sm bg-slate-100 p-3 rounded">
            <span>NET SALARY (DITERIMA BERSIH)</span>
            <span className="font-mono">Rp {(selectedSlipPegawai.gajiPokok + selectedSlipPegawai.tunjangan - selectedSlipPegawai.potongan).toLocaleString("id-ID")}</span>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-12 text-center text-[11px]">
            <div>
              <p>Penerima,</p>
              <br /><br />
              <p className="font-bold border-b border-black w-2/3 mx-auto pb-1">{selectedSlipPegawai.nama}</p>
            </div>
            <div>
              <p>Bendahara BUMDes,</p>
              <br /><br />
              <p className="font-bold border-b border-black w-2/3 mx-auto pb-1">Ikhwan Rosyid</p>
            </div>
          </div>
        </div>
      )}

      {/* ASET REGISTRATION MODAL */}
      {isAsetModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">Registrasi Aset Tetap BUMDes</h4>
              <button onClick={() => setIsAsetModalOpen(false)} className="text-slate-400 hover:text-white font-mono text-xs">&times; Tutup</button>
            </div>
            <form onSubmit={handleSaveAset} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block mb-1 font-bold">Nama Barang Aset</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Motor Roda Tiga Viar Toko"
                  value={asetForm.nama}
                  onChange={(e) => setAsetForm({ ...asetForm, nama: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Kategori Aset</label>
                  <select
                    value={asetForm.kategori}
                    onChange={(e) => setAsetForm({ ...asetForm, kategori: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="KENDARAAN">KENDARAAN OPERASIONAL</option>
                    <option value="MESIN">MESIN / ALAT TEKNIS</option>
                    <option value="BANGUNAN">BANGUNAN / GEDUNG KIOS</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-bold">Unit Pelaksana Aset</label>
                  <select
                    value={asetForm.unitUsahaId}
                    onChange={(e) => setAsetForm({ ...asetForm, unitUsahaId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="toko">Unit Toko Sembako</option>
                    <option value="air">Unit Air Bersih</option>
                    <option value="sp">Unit Simpan Pinjam</option>
                    <option value="wisata">Unit Jasa Wisata</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Tanggal Pembelian</label>
                  <input
                    type="date"
                    required
                    value={asetForm.tanggalBeli}
                    onChange={(e) => setAsetForm({ ...asetForm, tanggalBeli: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Masa Manfaat (Tahun)</label>
                  <input
                    type="number"
                    required
                    value={asetForm.masaManfaatTahun}
                    onChange={(e) => setAsetForm({ ...asetForm, masaManfaatTahun: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Harga Perolehan (IDR)</label>
                  <input
                    type="number"
                    required
                    value={asetForm.hargaPerolehan}
                    onChange={(e) => setAsetForm({ ...asetForm, hargaPerolehan: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Nilai Residu Sisa (IDR)</label>
                  <input
                    type="number"
                    required
                    value={asetForm.nilaiResidu}
                    onChange={(e) => setAsetForm({ ...asetForm, nilaiResidu: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 font-bold">
                <button
                  type="button"
                  onClick={() => setIsAsetModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded"
                >
                  Registrasi Aset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
