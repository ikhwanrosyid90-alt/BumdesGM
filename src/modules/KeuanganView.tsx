/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { ERPDatabase, dbService } from "../utils/db";
import { TransaksiKeuangan, JurnalEntry, Role } from "../types";
import {
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Activity,
  FileCheck,
  Search,
  CheckCircle,
  AlertTriangle,
  Upload,
  Paperclip,
  Edit,
  Trash2
} from "lucide-react";

interface KeuanganProps {
  db: ERPDatabase;
  setDb: (db: ERPDatabase) => void;
  selectedUnit: string;
  userRole: Role;
}

export default function KeuanganView({
  db,
  setDb,
  selectedUnit,
  userRole
}: KeuanganProps) {
  const [activeSubTab, setActiveSubTab] = useState<"kas" | "bank" | "hutang" | "piutang">("kas");
  const [searchQuery, setSearchQuery] = useState("");

  // States for adding transactions
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [deleteConfirmTxId, setDeleteConfirmTxId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  const showNotification = (message: string, type: "success" | "error" | "info" = "info") => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const [txForm, setTxForm] = useState({
    tipe: "MASUK" as "MASUK" | "KELUAR",
    kategori: "",
    jumlah: 1500000,
    keterangan: "",
    unitUsahaId: "toko",
    metodePembayaran: "TUNAI",
    sumberRekening: "11102", // default Kas Unit Toko
    tujuanRekening: "11201", // bank target (for transfer)
    lampiran: [] as string[]
  });

  // Reconcile Simulator States
  const [bankStmtReconciled, setBankStmtReconciled] = useState<Record<string, boolean>>({
    "jr3": true,
    "jr9": true
  });

  const canModify = useMemo(() => {
    return userRole === Role.ADMIN || userRole === Role.PENGURUS || userRole === Role.KEPALA_UNIT;
  }, [userRole]);

  // Filter accounts specifically for cash and bank selectors
  const detailAccounts = useMemo(() => {
    return db.coa.filter((c) => c.level === 5);
  }, [db.coa]);

  // Helper to revert COA balance impact & delete journals for a given transaction
  const deleteTransactionState = (txIdToDel: string, currentDb: ERPDatabase): { coa: any[], jurnal: any[], transaksi: any[] } => {
    const tx = currentDb.transaksi.find(t => t.id === txIdToDel);
    if (!tx) return { coa: currentDb.coa, jurnal: currentDb.jurnal, transaksi: currentDb.transaksi };

    // Find journals related to this transaction (linked via referensi)
    const relatedJournals = currentDb.jurnal.filter(j => j.referensi === tx.noKwitansi);
    const remainingJournals = currentDb.jurnal.filter(j => j.referensi !== tx.noKwitansi);

    // Revert COA balances
    const updatedCoa = currentDb.coa.map((acc) => {
      let balanceAdjustment = 0;
      relatedJournals.forEach((j) => {
        if (j.coaCode === acc.code) {
          if (j.debet > 0) {
            const factor = acc.normalBalance === "DEBET" ? 1 : -1;
            balanceAdjustment -= factor * j.debet;
          }
          if (j.kredit > 0) {
            const factor = acc.normalBalance === "KREDIT" ? 1 : -1;
            balanceAdjustment -= factor * j.kredit;
          }
        }
      });
      if (balanceAdjustment !== 0) {
        return { ...acc, balance: acc.balance + balanceAdjustment };
      }
      return acc;
    });

    const remainingTransactions = currentDb.transaksi.filter(t => t.id !== txIdToDel);

    return {
      coa: updatedCoa,
      jurnal: remainingJournals,
      transaksi: remainingTransactions
    };
  };

  const handleDeleteTransaction = (txId: string) => {
    if (!canModify) {
      showNotification("🔐 Hak Akses Terbatas untuk menghapus Keuangan.", "error");
      return;
    }

    const tx = db.transaksi.find(t => t.id === txId);
    if (!tx) return;

    setDeleteConfirmTxId(txId);
  };

  const executeDeleteTransaction = () => {
    if (!deleteConfirmTxId) return;
    const tx = db.transaksi.find(t => t.id === deleteConfirmTxId);
    if (!tx) {
      setDeleteConfirmTxId(null);
      return;
    }

    const deletedState = deleteTransactionState(deleteConfirmTxId, db);

    const newDb: ERPDatabase = {
      ...db,
      transaksi: deletedState.transaksi,
      jurnal: deletedState.jurnal,
      coa: deletedState.coa
    };

    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity(
      "Ikhwan Rosyid",
      userRole,
      `Menghapus transaksi & mengoreksi jurnal ${tx.noKwitansi}`,
      "Keuangan"
    );

    setDeleteConfirmTxId(null);
    showNotification(`Transaksi ${tx.noKwitansi} berhasil dihapus dan jurnal koreksi telah diposting.`, "success");
  };

  const handleStartEdit = (tx: TransaksiKeuangan) => {
    if (!canModify) {
      showNotification("🔐 Hak Akses Terbatas untuk mengedit Keuangan.", "error");
      return;
    }

    // Map account name to code
    const acc = detailAccounts.find(a => a.name === tx.sumberRekening);
    const coaCode = acc ? acc.code : "11101";

    setTxForm({
      tipe: tx.tipe === "TRANSFER" ? "KELUAR" : tx.tipe,
      kategori: tx.kategori,
      jumlah: tx.jumlah,
      keterangan: tx.keterangan,
      unitUsahaId: tx.unitUsahaId,
      metodePembayaran: tx.metodePembayaran,
      sumberRekening: coaCode,
      tujuanRekening: "11201",
      lampiran: tx.lampiran
    });

    setEditingTxId(tx.id);
    setSelectedFileNames(tx.lampiran);
    setIsTxModalOpen(true);
  };

  // 1. Kas Transaksi operations
  const filteredTransaksi = useMemo(() => {
    return db.transaksi.filter((t) => {
      const matchesSearch =
        t.keterangan.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.kategori.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.noKwitansi.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesUnit = selectedUnit === "all" || t.unitUsahaId === selectedUnit;
      return matchesSearch && matchesUnit;
    });
  }, [db.transaksi, searchQuery, selectedUnit]);

  // Multiple File upload Simulation (stores file names in state array)
  const [selectedFileNames, setSelectedFileNames] = useState<string[]>([]);
  const handleSimulatedFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const names = Array.from(e.target.files).map((f) => f.name);
      setSelectedFileNames((prev) => [...prev, ...names]);
    }
  };

  // Submit dynamic transaction + automatic double entry journal injection
  const handleSaveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      showNotification("🔐 Hak Akses Terbatas untuk mengedit Keuangan.", "error");
      return;
    }

    let activeDb = { ...db };
    let txId = `tx_${Date.now()}`;
    let txNo = `TX-${txForm.unitUsahaId.toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    let todayStr = "2026-07-08";

    if (editingTxId) {
      const oldTx = db.transaksi.find(t => t.id === editingTxId);
      if (oldTx) {
        txId = oldTx.id;
        txNo = oldTx.noKwitansi;
        todayStr = oldTx.tanggal;
      }
      // Revert original transaction's journals and balances
      const revertedState = deleteTransactionState(editingTxId, db);
      activeDb = {
        ...db,
        transaksi: revertedState.transaksi,
        jurnal: revertedState.jurnal,
        coa: revertedState.coa
      };
    }

    // Create Transaksi
    const newTx: TransaksiKeuangan = {
      id: txId,
      tanggal: todayStr,
      noKwitansi: txNo,
      tipe: txForm.tipe,
      kategori: txForm.kategori,
      jumlah: Number(txForm.jumlah),
      keterangan: txForm.keterangan,
      unitUsahaId: txForm.unitUsahaId,
      metodePembayaran: txForm.metodePembayaran,
      sumberRekening: detailAccounts.find(a => a.code === txForm.sumberRekening)?.name || "",
      lampiran: selectedFileNames.length > 0 ? selectedFileNames : ["Nota_Lampiran_Umum.png"]
    };

    // DOUBLE ENTRY JOURNAL INJECTION
    // Determine target debit & credit account based on transaction type
    const journalId = `jr_${Date.now()}`;
    const jrNo = `JR-${Math.floor(1000 + Math.random() * 9000)}`;

    let journalDebit: JurnalEntry;
    let journalKredit: JurnalEntry;

    // Default target for revenue category is Pendapatan (e.g. 41101)
    // Default target for expense category is Beban Gaji or Operasional (e.g. 51201)
    let revenueCoa = "41101"; // default toko sembako revenue
    if (txForm.unitUsahaId === "air") revenueCoa = "41201";
    if (txForm.unitUsahaId === "sp") revenueCoa = "41301";
    if (txForm.unitUsahaId === "wisata") revenueCoa = "41401";

    let expenseCoa = "51501"; // default ATK/konsumsi expense
    if (txForm.kategori.toLowerCase().includes("gaji")) expenseCoa = "51101";
    if (txForm.kategori.toLowerCase().includes("pompa") || txForm.kategori.toLowerCase().includes("solar")) expenseCoa = "51401";

    if (txForm.tipe === "MASUK") {
      // Debet: Kas/Bank, Kredit: Pendapatan
      journalDebit = {
        id: `${journalId}_db`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: txNo,
        keterangan: txForm.keterangan,
        unitUsahaId: txForm.unitUsahaId,
        coaCode: txForm.sumberRekening, // selected cash/bank
        debet: Number(txForm.jumlah),
        kredit: 0,
        posted: true
      };
      journalKredit = {
        id: `${journalId}_kr`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: txNo,
        keterangan: txForm.keterangan,
        unitUsahaId: txForm.unitUsahaId,
        coaCode: revenueCoa,
        debet: 0,
        kredit: Number(txForm.jumlah),
        posted: true
      };
    } else {
      // Debet: Beban, Kredit: Kas/Bank
      journalDebit = {
        id: `${journalId}_db`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: txNo,
        keterangan: txForm.keterangan,
        unitUsahaId: txForm.unitUsahaId,
        coaCode: expenseCoa,
        debet: Number(txForm.jumlah),
        kredit: 0,
        posted: true
      };
      journalKredit = {
        id: `${journalId}_kr`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: txNo,
        keterangan: txForm.keterangan,
        unitUsahaId: txForm.unitUsahaId,
        coaCode: txForm.sumberRekening, // selected cash/bank
        debet: 0,
        kredit: Number(txForm.jumlah),
        posted: true
      };
    }

    // UPDATE COA BALANCES
    const updatedCoa = activeDb.coa.map((acc) => {
      // Apply Debit
      if (acc.code === journalDebit.coaCode) {
        const factor = acc.normalBalance === "DEBET" ? 1 : -1;
        return { ...acc, balance: acc.balance + factor * journalDebit.debet };
      }
      // Apply Credit
      if (acc.code === journalKredit.coaCode) {
        const factor = acc.normalBalance === "KREDIT" ? 1 : -1;
        return { ...acc, balance: acc.balance + factor * journalKredit.kredit };
      }
      return acc;
    });

    const newDb: ERPDatabase = {
      ...activeDb,
      transaksi: [newTx, ...activeDb.transaksi],
      jurnal: [...activeDb.jurnal, journalDebit, journalKredit],
      coa: updatedCoa
    };

    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity(
      "Ikhwan Rosyid",
      userRole,
      editingTxId
        ? `Mengubah transaksi & auto-jurnal ${txNo}: Rp ${txForm.jumlah}`
        : `Mencatat transaksi & auto-jurnal ${txNo}: Rp ${txForm.jumlah}`,
      "Keuangan"
    );

    setIsTxModalOpen(false);
    setEditingTxId(null);
    setSelectedFileNames([]);
    showNotification(
      editingTxId
        ? `Transaksi ${txNo} berhasil diubah.`
        : `Transaksi ${txNo} berhasil disimpan dengan penjurnalan otomatis.`,
      "success"
    );
  };

  // Reconcile statement checkbox toggler
  const handleReconcileCheckbox = (id: string) => {
    setBankStmtReconciled((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Simulated static lists for Hutang & Piutang (Double entry connections)
  const listHutang = [
    { supplier: "PT Pupuk Sriwidjaja (Pusri)", jumlah: 12500000, jatuhTempo: "2026-07-25", status: "BELUM_LUNAS", ref: "SAPROTAN-202" },
    { supplier: "Distributor Sembako Sinar Mas", jumlah: 4200000, jatuhTempo: "2026-07-05", status: "TERTUNGGAK", ref: "SM-SEMBAKO-88" }
  ];

  const listPiutang = [
    { nasabah: "Sukardi (Simpan Pinjam)", jumlah: 10000000, jatuhTempo: "2026-12-12", status: "LANCAR", ref: "USP-2025-001" },
    { nasabah: "Kios Tani Subur (Toko)", jumlah: 8400000, jatuhTempo: "2026-07-15", status: "BELUM_BAYAR", ref: "TX-TKO-012" }
  ];

  return (
    <div className="space-y-6 fade-in p-1">
      {/* Sub tabs selectors */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto no-print">
        <button
          onClick={() => setActiveSubTab("kas")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "kas" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Activity size={15} /> Buku Transaksi Kas
        </button>
        <button
          onClick={() => setActiveSubTab("bank")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "bank" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileCheck size={15} /> Rekonsiliasi Bank
        </button>
        <button
          onClick={() => setActiveSubTab("hutang")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "hutang" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <TrendingDown size={15} /> Kontrol Buku Hutang
        </button>
        <button
          onClick={() => setActiveSubTab("piutang")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "piutang" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <TrendingUp size={15} /> Kontrol Buku Piutang
        </button>
      </div>

      {/* Action Control Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm no-print">
        <div className="relative flex-1 max-w-sm">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search size={14} />
          </span>
          <input
            type="text"
            placeholder="Cari transaksi / kwitansi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full pl-9 p-2.5"
          />
        </div>

        {activeSubTab === "kas" && (
          <button
            onClick={() => {
              if (!canModify) {
                alert("🔐 Role Anda tidak memiliki wewenang menginput kas.");
                return;
              }
              setEditingTxId(null);
              setTxForm({
                tipe: "MASUK",
                kategori: "",
                jumlah: 1500000,
                keterangan: "",
                unitUsahaId: "toko",
                metodePembayaran: "TUNAI",
                sumberRekening: "11102",
                tujuanRekening: "11201",
                lampiran: []
              });
              setSelectedFileNames([]);
              setIsTxModalOpen(true);
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md shrink-0"
          >
            <Plus size={14} /> Catat Mutasi Kas
          </button>
        )}
      </div>

      {/* SUB TABS CONDITIONAL RENDERING */}

      {/* Tab 1: Kas Transaksi */}
      {activeSubTab === "kas" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Tanggal</th>
                  <th className="p-3.5">No Kwitansi</th>
                  <th className="p-3.5">Klasifikasi</th>
                  <th className="p-3.5">Unit Kerja</th>
                  <th className="p-3.5">Metode Bayar</th>
                  <th className="p-3.5">Rekening Debet/Kredit</th>
                  <th className="p-3.5 text-right">Jumlah</th>
                  <th className="p-3.5">Keterangan</th>
                  <th className="p-3.5 text-center">Lampiran</th>
                  <th className="p-3.5 text-center no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600 font-medium font-sans">
                {filteredTransaksi.map((tx) => {
                  const isInflow = tx.tipe === "MASUK";
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3.5 font-mono text-slate-500 whitespace-nowrap">{tx.tanggal}</td>
                      <td className="p-3.5 font-mono font-bold text-slate-800 whitespace-nowrap">{tx.noKwitansi}</td>
                      <td className="p-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold ${
                          isInflow ? "bg-emerald-50 text-emerald-800 border border-emerald-100" : "bg-rose-50 text-rose-800 border border-rose-100"
                        }`}>
                          {isInflow ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                          {tx.kategori}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono font-bold text-emerald-800 uppercase text-[10px]">{tx.unitUsahaId}</td>
                      <td className="p-3.5">
                        <span className="bg-slate-100 text-slate-700 font-mono text-[9px] px-1.5 py-0.5 rounded font-bold">
                          {tx.metodePembayaran}
                        </span>
                      </td>
                      <td className="p-3.5 font-sans font-semibold text-slate-500 max-w-xs truncate">{tx.sumberRekening}</td>
                      <td className={`p-3.5 text-right font-bold font-mono ${isInflow ? "text-emerald-700" : "text-rose-600"}`}>
                        {isInflow ? "+" : "-"}Rp {tx.jumlah.toLocaleString("id-ID")}
                      </td>
                      <td className="p-3.5 text-slate-600 max-w-sm truncate">{tx.keterangan}</td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1 text-slate-400">
                          <Paperclip size={13} />
                          <span className="text-[10px] font-bold font-mono text-slate-500">({tx.lampiran.length})</span>
                        </div>
                      </td>
                      <td className="p-3.5 text-center no-print">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleStartEdit(tx)}
                            title="Edit Transaksi"
                            className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteTransaction(tx.id)}
                            title="Hapus Transaksi"
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Rekonsiliasi Bank */}
      {activeSubTab === "bank" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Bank Statement matches Left side */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-display font-bold text-sm text-slate-800">
                    Aliran Transaksi Bank Mandiri (Buku Besar 11201)
                  </h4>
                  <p className="text-[11px] text-slate-400 font-sans mt-0.5">Sandingkan dengan mutasi rekening koran fisik untuk memvalidasi rekonsiliasi kas.</p>
                </div>
              </div>

              <div className="space-y-3">
                {db.jurnal.filter(j => j.coaCode === "11201" && j.debet > 0).map((jr) => (
                  <div key={jr.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-800">{jr.keterangan}</p>
                      <p className="text-[10px] text-slate-400 font-mono">Ref: {jr.referensi} | {jr.tanggal}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-slate-800 font-mono text-xs">Rp {jr.debet.toLocaleString("id-ID")}</span>
                      <button
                        onClick={() => handleReconcileCheckbox(jr.id)}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-[10px] font-bold border ${
                          bankStmtReconciled[jr.id]
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {bankStmtReconciled[jr.id] ? <CheckCircle size={12} /> : <AlertTriangle size={12} />}
                        {bankStmtReconciled[jr.id] ? "Cocok (Reconciled)" : "Belum Reconciled"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reconciliation summary statistics panel */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 h-fit">
              <h4 className="font-display font-bold text-sm text-slate-800 border-b border-slate-100 pb-3">
                Kondisi Selisih Buku Mandiri
              </h4>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Saldo Rekening Mandiri (ERP)</span>
                  <span className="font-bold font-mono text-slate-900">Rp 125.000.000</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Sudah Direkonsiliasi</span>
                  <span className="font-bold font-mono text-emerald-600">Rp 125.000.000</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Selisih Belum Cocok</span>
                  <span className="font-bold font-mono text-rose-500">Rp 0</span>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-start gap-2 text-[10px] text-emerald-800 bg-emerald-50 p-2.5 rounded border border-emerald-100">
                  <CheckCircle size={14} className="shrink-0 text-emerald-600 mt-0.5" />
                  <span>Seluruh mutasi debet/kredit Bank Mandiri BUMDes telah divalidasi 100% cocok dengan laporan perbankan, bebas risiko discrepancy.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Hutang Dagang */}
      {activeSubTab === "hutang" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Supplier Partner</th>
                  <th className="p-3.5">ID Kontrak / Nota</th>
                  <th className="p-3.5 text-right">Jumlah Hutang</th>
                  <th className="p-3.5">Jatuh Tempo</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-center">Aksi Pelunasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600 font-semibold font-sans">
                {listHutang.map((h, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{h.supplier}</td>
                    <td className="p-3.5 font-mono">{h.ref}</td>
                    <td className="p-3.5 text-right font-bold font-mono text-rose-600">Rp {h.jumlah.toLocaleString("id-ID")}</td>
                    <td className="p-3.5 font-mono text-slate-500">{h.jatuhTempo}</td>
                    <td className="p-3.5 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        h.status === "BELUM_LUNAS" ? "bg-amber-50 text-amber-800 border border-amber-200" : "bg-rose-50 text-rose-800 border border-rose-200"
                      }`}>
                        {h.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        onClick={() => alert(`Simulasi Bayar Hutang Ke: ${h.supplier} sebesar Rp ${h.jumlah.toLocaleString("id-ID")}`)}
                        className="bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 px-3 py-1 rounded text-[10px] font-bold"
                      >
                        Bayar Via Kas
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Piutang Dagang */}
      {activeSubTab === "piutang" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Nama Nasabah / Toko</th>
                  <th className="p-3.5">Dokumen Referensi</th>
                  <th className="p-3.5 text-right">Jumlah Piutang</th>
                  <th className="p-3.5">Batas Jatuh Tempo</th>
                  <th className="p-3.5 text-center">Tingkat Kolektibilitas</th>
                  <th className="p-3.5 text-center">Aksi Penagihan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600 font-semibold font-sans">
                {listPiutang.map((p, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{p.nasabah}</td>
                    <td className="p-3.5 font-mono">{p.ref}</td>
                    <td className="p-3.5 text-right font-bold font-mono text-emerald-700">Rp {p.jumlah.toLocaleString("id-ID")}</td>
                    <td className="p-3.5 font-mono text-slate-500">{p.jatuhTempo}</td>
                    <td className="p-3.5 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        p.status === "LANCAR" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        onClick={() => alert(`Surat Penagihan PDF otomatis dikirimkan ke: ${p.nasabah}`)}
                        className="bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200 px-3 py-1 rounded text-[10px] font-bold"
                      >
                        Kirim Tagihan (WA/Surat)
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MUTASI KAS MODAL */}
      {isTxModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">
                {editingTxId ? "Edit Transaksi Kas & Bank (Auto-Correction)" : "Catat Transaksi Kas & Bank (Auto-Journaling)"}
              </h4>
              <button 
                onClick={() => {
                  setIsTxModalOpen(false);
                  setEditingTxId(null);
                }} 
                className="text-slate-400 hover:text-white font-mono text-xs"
              >
                &times; Tutup
              </button>
            </div>
            <form onSubmit={handleSaveTransaction} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Jenis Arus Kas</label>
                  <select
                    value={txForm.tipe}
                    onChange={(e) => setTxForm({ ...txForm, tipe: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="MASUK">KAS MASUK (Pendapatan)</option>
                    <option value="KELUAR">KAS KELUAR (Biaya/Beban)</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-bold">Unit Pelapor Usaha</label>
                  <select
                    value={txForm.unitUsahaId}
                    onChange={(e) => {
                      const uId = e.target.value;
                      let defaultRek = "11102"; // Toko
                      if (uId === "air") defaultRek = "11103";
                      if (uId === "sp") defaultRek = "11104";
                      if (uId === "wisata") defaultRek = "11105";
                      if (uId === "all") defaultRek = "11101"; // Pusat
                      setTxForm({ ...txForm, unitUsahaId: uId, sumberRekening: defaultRek });
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="all">BUMDes Pusat</option>
                    <option value="toko">Unit Toko Sembako</option>
                    <option value="air">Unit Air Bersih</option>
                    <option value="sp">Unit Simpan Pinjam</option>
                    <option value="wisata">Unit Jasa Wisata</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Kategori Mutasi</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Tagihan Air Warga"
                    value={txForm.kategori}
                    onChange={(e) => setTxForm({ ...txForm, kategori: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Jumlah Uang (Rupiah)</label>
                  <input
                    type="number"
                    required
                    value={txForm.jumlah}
                    onChange={(e) => setTxForm({ ...txForm, jumlah: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 font-mono focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Buku Rekening COA</label>
                  <select
                    value={txForm.sumberRekening}
                    onChange={(e) => setTxForm({ ...txForm, sumberRekening: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer font-mono text-[11px]"
                  >
                    {detailAccounts.filter(a => a.code.startsWith("1110") || a.code.startsWith("1120")).map((acc) => (
                      <option key={acc.code} value={acc.code}>{acc.code} - {acc.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-bold">Metode Transaksi</label>
                  <select
                    value={txForm.metodePembayaran}
                    onChange={(e) => setTxForm({ ...txForm, metodePembayaran: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="TUNAI">TUNAI (Cash)</option>
                    <option value="BANK_TRANSFER">TRANSFER BANK (Mitra)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Keterangan Jurnal / Nota</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Penerimaan pembayaran piutang toko bulan Juni"
                  value={txForm.keterangan}
                  onChange={(e) => setTxForm({ ...txForm, keterangan: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              {/* SIMULASI MULTIPLE FILE UPLOAD */}
              <div className="bg-slate-50 p-3 rounded border border-slate-200">
                <label className="block mb-1 font-bold text-slate-600 flex items-center gap-1">
                  <Upload size={14} /> Unggah Bukti Transaksi (Bisa Banyak File sekaligus)
                </label>
                <p className="text-[10px] text-slate-400 mb-2">Mendukung file format PNG, JPG, PDF, XLSX, ZIP.</p>
                <input
                  type="file"
                  multiple
                  onChange={handleSimulatedFiles}
                  className="block w-full text-xs text-slate-500 file:mr-3 file:py-1 file:px-2.5 file:rounded file:border-0 file:text-[10px] file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                />
                {selectedFileNames.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-[10px] text-slate-500 font-bold">File Terpilih ({selectedFileNames.length}):</p>
                    {selectedFileNames.map((name, fIdx) => (
                      <div key={fIdx} className="flex items-center gap-1.5 text-[10px] text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-100">
                        <Paperclip size={10} /> {name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsTxModalOpen(false);
                    setEditingTxId(null);
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded font-bold"
                >
                  {editingTxId ? "Simpan Perubahan" : "Simpan Transaksi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteConfirmTxId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden animate-slide-in">
            <div className="bg-rose-600 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm flex items-center gap-1.5">
                <AlertTriangle size={15} /> Konfirmasi Hapus
              </h4>
              <button 
                onClick={() => setDeleteConfirmTxId(null)} 
                className="text-white/80 hover:text-white font-mono text-sm leading-none"
              >
                &times;
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs font-medium text-slate-700">
              <p className="text-slate-600 leading-relaxed">
                Apakah Anda yakin ingin menghapus transaksi <span className="font-bold font-mono text-slate-900 bg-slate-100 px-1 py-0.5 rounded">
                  {db.transaksi.find(t => t.id === deleteConfirmTxId)?.noKwitansi}
                </span> ({db.transaksi.find(t => t.id === deleteConfirmTxId)?.kategori})?
              </p>
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-[10px] leading-relaxed">
                ⚠️ Tindakan ini akan mengoreksi/menghapus jurnal double-entry terkait serta merekonsiliasi balik saldo buku besar (COA).
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmTxId(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded font-bold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={executeDeleteTransaction}
                  className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded font-bold transition-colors"
                >
                  Ya, Hapus & Koreksi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-5 right-5 z-[9999] animate-fade-in no-print">
          <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
            notification.type === "success" 
              ? "bg-emerald-50 text-emerald-800 border-emerald-200" 
              : notification.type === "error"
              ? "bg-rose-50 text-rose-800 border-rose-200"
              : "bg-blue-50 text-blue-800 border-blue-200"
          }`}>
            {notification.type === "success" && <CheckCircle size={15} className="text-emerald-600" />}
            {notification.type === "error" && <AlertTriangle size={15} className="text-rose-600" />}
            {notification.type === "info" && <Activity size={15} className="text-blue-600" />}
            <span>{notification.message}</span>
            <button 
              onClick={() => setNotification(null)}
              className="ml-2 text-slate-400 hover:text-slate-600 text-sm font-bold leading-none"
            >
              &times;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
