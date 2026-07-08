/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { ERPDatabase, dbService } from "../utils/db";
import { AnggotaUsp, PinjamanUsp, TabunganUsp, Role } from "../types";
import {
  Coins,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Calculator,
  Search,
  CheckCircle,
  FileSpreadsheet,
  AlertTriangle,
  Users
} from "lucide-react";

interface SimpanPinjamProps {
  db: ERPDatabase;
  setDb: (db: ERPDatabase) => void;
  selectedUnit: string;
  userRole: Role;
}

export default function SimpanPinjamView({
  db,
  setDb,
  selectedUnit,
  userRole
}: SimpanPinjamProps) {
  const [activeSubTab, setActiveSubTab] = useState<"anggota" | "pinjaman" | "baru">("anggota");
  const [searchQuery, setSearchQuery] = useState("");

  // States
  const [selectedPinjaman, setSelectedPinjaman] = useState<PinjamanUsp | null>(null);
  const [isTabunganModalOpen, setIsTabunganModalOpen] = useState(false);
  const [tabunganForm, setTabunganForm] = useState({
    anggotaId: "ang_001",
    tipe: "SETORAN" as "SETORAN" | "PENARIKAN",
    jenis: "SUKARELA" as "POKOK" | "WAJIB" | "SUKARELA",
    jumlah: 200000
  });

  const [loanForm, setLoanForm] = useState({
    anggotaId: "ang_001",
    jumlah: 5000000,
    tenor: 12, // bulan
    bungaJasa: 1.5, // 1.5% Flat bulanan
    keperluan: "Modal usaha tani pembesaran sapi perah"
  });

  const canModify = useMemo(() => {
    return userRole === Role.ADMIN || userRole === Role.PENGURUS || (userRole === Role.KEPALA_UNIT && selectedUnit === "sp");
  }, [userRole, selectedUnit]);

  // 1. Tabungan Setoran / Penarikan Action
  const handleSaveTabungan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      alert("🔐 Hak Akses Terbatas untuk mengelola simpanan.");
      return;
    }

    const todayStr = "2026-07-08";
    const amount = Number(tabunganForm.jumlah);
    const multiplier = tabunganForm.tipe === "SETORAN" ? 1 : -1;

    // Retrieve target member
    const targetAnggota = db.anggota.find((a) => a.id === tabunganForm.anggotaId);
    if (!targetAnggota) return;

    if (tabunganForm.tipe === "PENARIKAN") {
      let currentMax = 0;
      if (tabunganForm.jenis === "SUKARELA") currentMax = targetAnggota.tabunganSukarela;
      if (tabunganForm.jenis === "WAJIB") currentMax = targetAnggota.tabunganWajib;
      if (tabunganForm.jenis === "POKOK") currentMax = targetAnggota.tabunganPokok;

      if (amount > currentMax) {
        alert(`Saldo simpanan tidak mencukupi untuk ditarik. Maksimal saldo: Rp ${currentMax.toLocaleString("id-ID")}`);
        return;
      }
    }

    // Update member's savings balances
    const updatedAnggota = db.anggota.map((ang) => {
      if (ang.id === targetAnggota.id) {
        return {
          ...ang,
          tabunganPokok: ang.tabunganPokok + (tabunganForm.jenis === "POKOK" ? multiplier * amount : 0),
          tabunganWajib: ang.tabunganWajib + (tabunganForm.jenis === "WAJIB" ? multiplier * amount : 0),
          tabunganSukarela: ang.tabunganSukarela + (tabunganForm.jenis === "SUKARELA" ? multiplier * amount : 0)
        };
      }
      return ang;
    });

    // Create transactional record
    const newTabEntry: TabunganUsp = {
      id: `tab_${Date.now()}`,
      anggotaId: targetAnggota.id,
      tanggal: todayStr,
      tipe: tabunganForm.tipe,
      jenis: tabunganForm.jenis,
      jumlah: amount,
      operator: "Ikhwan Rosyid"
    };

    // Auto double-entry journaling for USP bank balances and liabilities
    const journalId = `jr_tab_${Date.now()}`;
    const jrNo = `JR-USP-${Math.floor(100 + Math.random() * 900)}`;

    let journalDebit: any;
    let journalKredit: any;

    if (tabunganForm.tipe === "SETORAN") {
      // Debet: Kas USP (11104)
      journalDebit = {
        id: `${journalId}_db`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: "USP-SAVINGS",
        keterangan: `Setoran ${tabunganForm.jenis} ${targetAnggota.nama}`,
        unitUsahaId: "sp",
        coaCode: "11104",
        debet: amount,
        kredit: 0,
        posted: true
      };
      // Credit: Simpanan Anggota / Kewajiban Simpanan (21301)
      journalKredit = {
        id: `${journalId}_kr`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: "USP-SAVINGS",
        keterangan: `Kredit Liabilitas Simpanan Anggota ${targetAnggota.nama}`,
        unitUsahaId: "sp",
        coaCode: "21301",
        debet: 0,
        kredit: amount,
        posted: true
      };
    } else {
      // Debet: Kewajiban Simpanan (21301)
      journalDebit = {
        id: `${journalId}_db`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: "USP-WITHDRAW",
        keterangan: `Penarikan ${tabunganForm.jenis} ${targetAnggota.nama}`,
        unitUsahaId: "sp",
        coaCode: "21301",
        debet: amount,
        kredit: 0,
        posted: true
      };
      // Credit: Kas USP (11104)
      journalKredit = {
        id: `${journalId}_kr`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: "USP-WITHDRAW",
        keterangan: `Kredit Pengeluaran Kas USP Penarikan ${targetAnggota.nama}`,
        unitUsahaId: "sp",
        coaCode: "11104",
        debet: 0,
        kredit: amount,
        posted: true
      };
    }

    // Apply adjustments to COA balance
    const updatedCoa = db.coa.map((acc) => {
      if (acc.code === "11104") {
        return { ...acc, balance: acc.balance + multiplier * amount };
      }
      if (acc.code === "21301") {
        return { ...acc, balance: acc.balance + multiplier * amount };
      }
      return acc;
    });

    const newDb: ERPDatabase = {
      ...db,
      anggota: updatedAnggota,
      tabungan: [newTabEntry, ...db.tabungan],
      jurnal: [...db.jurnal, journalDebit, journalKredit],
      coa: updatedCoa
    };

    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity(
      "Ikhwan Rosyid",
      userRole,
      `Simpan Pinjam - Setor/Tarik ${tabunganForm.jenis} ${targetAnggota.nama}: Rp ${amount.toLocaleString("id-ID")}`,
      "USP"
    );

    setIsTabunganModalOpen(false);
  };

  // 2. Propose Loan Kredit Baru
  const handleSaveLoan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      alert("🔐 Hak Akses Terbatas untuk mengesahkan kredit.");
      return;
    }

    const todayStr = "2026-07-08";
    const amt = Number(loanForm.jumlah);
    const targetAnggota = db.anggota.find((a) => a.id === loanForm.anggotaId);
    if (!targetAnggota) return;

    // Check outstanding loan limits
    const hasActiveLoan = db.pinjaman.some((p) => p.anggotaId === loanForm.anggotaId && p.status === "DISETUJUI" && p.sisaPokok > 0);
    if (hasActiveLoan) {
      alert("Anggota bersangkutan terdeteksi memiliki kredit aktif yang belum lunas. Selesaikan kredit lama terlebih dahulu.");
      return;
    }

    const pinjamanNo = `SP-PINJ-${Math.floor(1000 + Math.random() * 9000)}`;
    const newPinjaman: PinjamanUsp = {
      id: `pinj_${Date.now()}`,
      anggotaId: loanForm.anggotaId,
      noPinjaman: pinjamanNo,
      tanggalPencairan: todayStr,
      jumlahPinjaman: amt,
      tenorBulan: Number(loanForm.tenor),
      bungaFlatBulanan: Number(loanForm.bungaJasa),
      sisaPokok: amt,
      status: "DISETUJUI"
    };

    // Auto Double-Entry on approval:
    // Debit: Piutang Pinjaman Anggota (11302)
    // Credit: Kas USP (11104)
    const journalId = `jr_loan_${Date.now()}`;
    const jrNo = `JR-USP-CRD-${Math.floor(100 + Math.random() * 900)}`;

    const journalDebit = {
      id: `${journalId}_db`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: pinjamanNo,
      keterangan: `Pencairan Kredit Baru ${pinjamanNo} ${targetAnggota.nama}`,
      unitUsahaId: "sp",
      coaCode: "11302",
      debet: amt,
      kredit: 0,
      posted: true
    };

    const journalKredit = {
      id: `${journalId}_kr`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: pinjamanNo,
      keterangan: `Kredit Pengeluaran Kas USP atas Pencairan ${pinjamanNo}`,
      unitUsahaId: "sp",
      coaCode: "11104",
      debet: 0,
      kredit: amt,
      posted: true
    };

    const updatedCoa = db.coa.map((acc) => {
      if (acc.code === "11104") {
        return { ...acc, balance: acc.balance - amt };
      }
      if (acc.code === "11302") {
        return { ...acc, balance: acc.balance + amt };
      }
      return acc;
    });

    const newDb: ERPDatabase = {
      ...db,
      pinjaman: [newPinjaman, ...db.pinjaman],
      jurnal: [...db.jurnal, journalDebit, journalKredit],
      coa: updatedCoa
    };

    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity(
      "Ikhwan Rosyid",
      userRole,
      `USP - Menyetujui Kredit Baru ${pinjamanNo} a/n ${targetAnggota.nama}: Rp ${amt.toLocaleString("id-ID")}`,
      "USP"
    );

    alert(`🎉 Kredit ${pinjamanNo} sebesar Rp ${amt.toLocaleString("id-ID")} disetujui & dicairkan dari kas USP!`);
    setActiveSubTab("pinjaman");
  };

  // 3. Record installment payment cycle (Amortization schedule updates)
  const handlePayInstallment = (loan: PinjamanUsp) => {
    if (!canModify) {
      alert("🔐 Hak Akses Terbatas untuk mengesahkan cicilan.");
      return;
    }

    const todayStr = "2026-07-08";

    // Monthly principal payment split
    const monthlyPrincipal = loan.jumlahPinjaman / loan.tenorBulan;
    // Monthly Flat Interest payment split
    const monthlyInterest = loan.jumlahPinjaman * (loan.bungaFlatBulanan / 100);
    const totalCicilan = monthlyPrincipal + monthlyInterest;

    if (loan.sisaPokok <= 0) {
      alert("Kredit ini sudah berstatus lunas sepenuhnya.");
      return;
    }

    const newSisaPokok = Math.max(0, loan.sisaPokok - monthlyPrincipal);

    // Auto Double-Entry:
    // Debit: Kas USP (11104) -> Rp totalCicilan
    // Credit: Piutang Pinjaman USP (11302) -> Rp monthlyPrincipal
    // Credit: Pendapatan Bunga Jasa USP (41301) -> Rp monthlyInterest
    const journalId = `jr_rep_${Date.now()}`;
    const jrNo = `JR-USP-PAY-${Math.floor(100 + Math.random() * 900)}`;

    const journalDebit = {
      id: `${journalId}_db`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: loan.noPinjaman,
      keterangan: `Pembayaran Cicilan ${loan.noPinjaman}`,
      unitUsahaId: "sp",
      coaCode: "11104",
      debet: totalCicilan,
      kredit: 0,
      posted: true
    };

    const journalKreditPrincipal = {
      id: `${journalId}_kr_p`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: loan.noPinjaman,
      keterangan: `Kredit Pengurangan Pokok Piutang ${loan.noPinjaman}`,
      unitUsahaId: "sp",
      coaCode: "11302",
      debet: 0,
      kredit: monthlyPrincipal,
      posted: true
    };

    const journalKreditInterest = {
      id: `${journalId}_kr_i`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: loan.noPinjaman,
      keterangan: `Kredit Pendapatan Bunga Jasa ${loan.noPinjaman}`,
      unitUsahaId: "sp",
      coaCode: "41301",
      debet: 0,
      kredit: monthlyInterest,
      posted: true
    };

    const updatedCoa = db.coa.map((acc) => {
      if (acc.code === "11104") {
        return { ...acc, balance: acc.balance + totalCicilan };
      }
      if (acc.code === "11302") {
        return { ...acc, balance: acc.balance - monthlyPrincipal };
      }
      if (acc.code === "41301") {
        return { ...acc, balance: acc.balance + monthlyInterest };
      }
      return acc;
    });

    const updatedPinjaman = db.pinjaman.map((p) =>
      p.id === loan.id ? { ...p, sisaPokok: newSisaPokok } : p
    );

    const newDb: ERPDatabase = {
      ...db,
      pinjaman: updatedPinjaman,
      jurnal: [...db.jurnal, journalDebit, journalKreditPrincipal, journalKreditInterest],
      coa: updatedCoa
    };

    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity(
      "Ikhwan Rosyid",
      userRole,
      `USP - Pembayaran cicilan ${loan.noPinjaman}. Pokok: Rp ${monthlyPrincipal}, Bunga: Rp ${monthlyInterest}`,
      "USP"
    );

    // Update modal state if open
    const refreshedLoan = updatedPinjaman.find((p) => p.id === loan.id);
    if (refreshedLoan) {
      setSelectedPinjaman(refreshedLoan);
    }

    alert(`🎉 Setoran cicilan sebesar Rp ${totalCicilan.toLocaleString("id-ID")} diterima & dikonfirmasi ke Buku Besar!`);
  };

  return (
    <div className="space-y-6 fade-in p-1">
      {/* Scope block warning */}
      {selectedUnit !== "all" && selectedUnit !== "sp" && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl flex items-start gap-3 text-xs">
          <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-bold">Informasi USP Terisolasi</p>
            <p className="font-medium">Sistem mendeteksi Anda berada di luar scope Simpan Pinjam. Segala transaksi tabungan dan pengesahan kredit mikro dibatasi di dalam scope <strong>Unit Simpan Pinjam (Artha Makmur)</strong>.</p>
          </div>
        </div>
      )}

      {/* Sub tabs controllers */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto no-print">
        <button
          onClick={() => setActiveSubTab("anggota")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "anggota" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users size={15} /> Buku Simpanan Anggota
        </button>
        <button
          onClick={() => setActiveSubTab("pinjaman")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "pinjaman" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Coins size={15} /> Manajemen Kredit Aktif
        </button>
        <button
          onClick={() => setActiveSubTab("baru")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "baru" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Calculator size={15} /> Ajukan Kredit Baru
        </button>
      </div>

      {/* Control panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm no-print">
        <div className="relative flex-1 max-w-sm">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search size={14} />
          </span>
          <input
            type="text"
            placeholder="Cari nama anggota / no nasabah..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full pl-9 p-2.5"
          />
        </div>

        {activeSubTab === "anggota" && (
          <button
            onClick={() => {
              if (!canModify) {
                alert("🔐 Role Anda tidak memiliki wewenang menginput simpanan.");
                return;
              }
              setIsTabunganModalOpen(true);
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md shrink-0"
          >
            <Plus size={14} /> Setor / Tarik Simpanan
          </button>
        )}
      </div>

      {/* SUB TAB RENDERINGS */}

      {/* 1. Buku Simpanan */}
      {activeSubTab === "anggota" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">No Anggota</th>
                  <th className="p-3.5">Nama Lengkap</th>
                  <th className="p-3.5">Dusun Asal</th>
                  <th className="p-3.5 text-right">Simpanan Pokok</th>
                  <th className="p-3.5 text-right">Simpanan Wajib</th>
                  <th className="p-3.5 text-right">Simpanan Sukarela</th>
                  <th className="p-3.5 text-right">Total Tabungan</th>
                  <th className="p-3.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold font-sans text-slate-600">
                {db.anggota.filter(ang => ang.nama.toLowerCase().includes(searchQuery.toLowerCase())).map((ang) => {
                  const total = ang.tabunganPokok + ang.tabunganWajib + ang.tabunganSukarela;
                  return (
                    <tr key={ang.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3.5 font-mono font-bold text-slate-900">{ang.noAnggota}</td>
                      <td className="p-3.5 text-slate-800">{ang.nama}</td>
                      <td className="p-3.5 text-slate-500 font-normal">{ang.dusun}</td>
                      <td className="p-3.5 text-right font-mono text-slate-500">Rp {ang.tabunganPokok.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 text-right font-mono text-slate-500">Rp {ang.tabunganWajib.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 text-right font-mono text-emerald-600">Rp {ang.tabunganSukarela.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-slate-950">Rp {total.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 text-center">
                        <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded text-[10px] font-bold">
                          AKTIF
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Kredit Pinjaman */}
      {activeSubTab === "pinjaman" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">ID Kontrak</th>
                  <th className="p-3.5">Nama Peminjam</th>
                  <th className="p-3.5 text-right">Kredit Pokok</th>
                  <th className="p-3.5 text-center">Tenor</th>
                  <th className="p-3.5 text-center">Bunga flat</th>
                  <th className="p-3.5 text-right">Outstanding Sisa</th>
                  <th className="p-3.5">Pencairan</th>
                  <th className="p-3.5 text-center">Amortisasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold font-sans text-slate-600">
                {db.pinjaman.map((p) => {
                  const member = db.anggota.find((a) => a.id === p.anggotaId);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3.5 font-mono font-bold text-slate-900">{p.noPinjaman}</td>
                      <td className="p-3.5 text-slate-800 font-bold">{member?.nama || "Unknown"}</td>
                      <td className="p-3.5 text-right font-mono">Rp {p.jumlahPinjaman.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 text-center font-mono">{p.tenorBulan} bulan</td>
                      <td className="p-3.5 text-center font-mono text-emerald-700">{p.bungaFlatBulanan}% / bln</td>
                      <td className="p-3.5 text-right font-mono font-bold text-rose-600">Rp {p.sisaPokok.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 font-mono text-slate-400">{p.tanggalPencairan}</td>
                      <td className="p-3.5 text-center">
                        <button
                          onClick={() => setSelectedPinjaman(p)}
                          className="bg-slate-900 hover:bg-slate-800 text-white font-mono text-[10px] px-3 py-1 rounded font-bold"
                        >
                          Lihat Amortisasi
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

      {/* 3. Ajukan Kredit Baru */}
      {activeSubTab === "baru" && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm max-w-xl mx-auto">
          <h4 className="font-display font-bold text-sm text-slate-800 border-b border-slate-100 pb-3 mb-4">
            Pengajuan Pinjaman Dana USP "Artha Makmur"
          </h4>

          <form onSubmit={handleSaveLoan} className="space-y-4 text-xs font-semibold text-slate-700">
            <div>
              <label className="block mb-1 font-bold">Pilih Anggota Nasabah</label>
              <select
                value={loanForm.anggotaId}
                onChange={(e) => setLoanForm({ ...loanForm, anggotaId: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
              >
                {db.anggota.map((ang) => (
                  <option key={ang.id} value={ang.id}>{ang.noAnggota} - {ang.nama}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block mb-1 font-bold">Jumlah Plafon Kredit (Rupiah)</label>
                <input
                  type="number"
                  required
                  value={loanForm.jumlah}
                  onChange={(e) => setLoanForm({ ...loanForm, jumlah: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 font-bold">Tenor Pengembalian (Bulan)</label>
                <select
                  value={loanForm.tenor}
                  onChange={(e) => setLoanForm({ ...loanForm, tenor: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                >
                  <option value={6}>6 Bulan</option>
                  <option value={12}>12 Bulan</option>
                  <option value={18}>18 Bulan</option>
                  <option value={24}>24 Bulan</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block mb-1 font-bold">Tingkat Suku Bunga flat Jasa USP (% per bulan)</label>
              <input
                type="number"
                disabled
                value={loanForm.bungaJasa}
                className="w-full bg-slate-100 border border-slate-200 rounded p-2 text-slate-500 font-mono"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block font-sans">Ketentuan Bunga Flat BUMDes sesuai AD/ART: 1.5% flat bulanan</span>
            </div>

            <div>
              <label className="block mb-1 font-bold">Keperluan Kredit / Rencana Bisnis</label>
              <textarea
                rows={3}
                required
                placeholder="Contoh: Pembelian pupuk non-subsidi dan bibit melon..."
                value={loanForm.keperluan}
                onChange={(e) => setLoanForm({ ...loanForm, keperluan: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500 font-sans"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-lg transition-all shadow-md"
              >
                Setujui & Cairkan Kredit Mikro
              </button>
            </div>
          </form>
        </div>
      )}

      {/* AMORTIZATION SCHEDULE MODAL */}
      {selectedPinjaman && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <div>
                <h4 className="font-display font-semibold text-sm">Amortization Ledger Schedule</h4>
                <p className="text-[10px] text-slate-400 font-mono">No Kontrak: {selectedPinjaman.noPinjaman}</p>
              </div>
              <button onClick={() => setSelectedPinjaman(null)} className="text-slate-400 hover:text-white font-mono text-xs">&times; Tutup</button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-4 bg-slate-50 p-3 rounded-lg border text-xs">
                <div>
                  <span className="text-slate-400 block font-sans">Plafon Pokok</span>
                  <strong className="text-slate-900 font-mono">Rp {selectedPinjaman.jumlahPinjaman.toLocaleString("id-ID")}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block font-sans">Outstanding Sisa</span>
                  <strong className="text-rose-600 font-mono">Rp {selectedPinjaman.sisaPokok.toLocaleString("id-ID")}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block font-sans">Tenor Kredit</span>
                  <strong className="text-slate-900 font-mono">{selectedPinjaman.tenorBulan} bulan</strong>
                </div>
              </div>

              {/* Dynamic month calculation display */}
              <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b text-slate-500 font-bold font-mono">
                      <th className="p-2">Bulan Ke</th>
                      <th className="p-2 text-right">Angsuran Pokok</th>
                      <th className="p-2 text-right">Bunga Flat (1.5%)</th>
                      <th className="p-2 text-right">Total Tagihan</th>
                      <th className="p-2 text-right">Sisa Pokok</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y font-mono">
                    {Array.from({ length: selectedPinjaman.tenorBulan }).map((_, mIdx) => {
                      const month = mIdx + 1;
                      const principalPay = selectedPinjaman.jumlahPinjaman / selectedPinjaman.tenorBulan;
                      const interestPay = selectedPinjaman.jumlahPinjaman * (selectedPinjaman.bungaFlatBulanan / 100);
                      const totalBill = principalPay + interestPay;
                      const remPokok = Math.max(0, selectedPinjaman.jumlahPinjaman - principalPay * month);

                      const isPaid = selectedPinjaman.jumlahPinjaman - selectedPinjaman.sisaPokok >= principalPay * month;

                      return (
                        <tr key={month} className={`hover:bg-slate-50 ${isPaid ? "bg-emerald-50/40 font-semibold" : ""}`}>
                          <td className="p-2">
                            Bulan {month} {isPaid && <span className="text-emerald-700 text-[9px] font-bold ml-1.5">[PAID]</span>}
                          </td>
                          <td className="p-2 text-right">Rp {principalPay.toLocaleString("id-ID")}</td>
                          <td className="p-2 text-right text-emerald-700">Rp {interestPay.toLocaleString("id-ID")}</td>
                          <td className="p-2 text-right">Rp {totalBill.toLocaleString("id-ID")}</td>
                          <td className="p-2 text-right text-slate-400">Rp {remPokok.toLocaleString("id-ID")}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {selectedPinjaman.sisaPokok > 0 ? (
                <div className="flex justify-between items-center border-t border-slate-100 pt-3">
                  <p className="text-[11px] text-slate-500 font-medium">Cicilan berjalan bulan ini sudah dikalkulasi dengan denda keterlambatan Rp 0.</p>
                  <button
                    onClick={() => handlePayInstallment(selectedPinjaman)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-lg transition-all shadow-md"
                  >
                    Bayar Cicilan Bulan Ini
                  </button>
                </div>
              ) : (
                <div className="bg-emerald-50 text-emerald-800 p-3 rounded-md text-center font-bold text-xs">
                  KREDIT LUNAS SEPENUHNYA
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TABUNGAN MODAL */}
      {isTabunganModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">Setor / Tarik Simpanan Anggota</h4>
              <button onClick={() => setIsTabunganModalOpen(false)} className="text-slate-400 hover:text-white font-mono text-xs">&times; Tutup</button>
            </div>
            <form onSubmit={handleSaveTabungan} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block mb-1 font-bold">Pilih Anggota</label>
                <select
                  value={tabunganForm.anggotaId}
                  onChange={(e) => setTabunganForm({ ...tabunganForm, anggotaId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                >
                  {db.anggota.map((ang) => (
                    <option key={ang.id} value={ang.id}>{ang.noAnggota} - {ang.nama}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Jenis Aktivitas</label>
                  <select
                    value={tabunganForm.tipe}
                    onChange={(e) => setTabunganForm({ ...tabunganForm, tipe: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="SETORAN">SETORAN SIMPANAN (+)</option>
                    <option value="PENARIKAN">PENARIKAN SIMPANAN (-)</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-bold">Kategori Simpanan</label>
                  <select
                    value={tabunganForm.jenis}
                    onChange={(e) => setTabunganForm({ ...tabunganForm, jenis: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="POKOK">SIMPANAN POKOK</option>
                    <option value="WAJIB">SIMPANAN WAJIB</option>
                    <option value="SUKARELA">SIMPANAN SUKARELA</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Jumlah Uang (Rupiah)</label>
                <input
                  type="number"
                  required
                  value={tabunganForm.jumlah}
                  onChange={(e) => setTabunganForm({ ...tabunganForm, jumlah: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTabunganModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded font-bold"
                >
                  Proses Setoran/Penarikan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
