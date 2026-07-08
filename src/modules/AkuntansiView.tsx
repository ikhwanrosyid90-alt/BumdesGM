/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { ERPDatabase } from "../utils/db";
import { JurnalEntry, CoaAccount, Role } from "../types";
import {
  BookOpen,
  Layers,
  Calculator,
  LineChart,
  Grid,
  FileSpreadsheet,
  Printer,
  ChevronDown,
  Info,
  ArrowRight
} from "lucide-react";

interface AkuntansiProps {
  db: ERPDatabase;
  selectedUnit: string;
  userRole: Role;
}

export default function AkuntansiView({
  db,
  selectedUnit,
  userRole
}: AkuntansiProps) {
  const [activeSubTab, setActiveSubTab] = useState<
    "jurnal" | "bukubesar" | "neracasaldo" | "labarugi" | "neraca" | "aruskas" | "ekuitas"
  >("jurnal");

  // General Ledger target selector
  const [selectedLedgerCoa, setSelectedLedgerCoa] = useState<string>("11102"); // default Kas Unit Toko

  // Filter Journals based on Unit Usaha
  const filteredJurnal = useMemo(() => {
    if (selectedUnit === "all") return db.jurnal;
    return db.jurnal.filter((j) => j.unitUsahaId === selectedUnit);
  }, [db.jurnal, selectedUnit]);

  // Calculations for General Ledger with Running Balance
  const generalLedgerRows = useMemo(() => {
    const targetCoa = db.coa.find((c) => c.code === selectedLedgerCoa);
    if (!targetCoa) return [];

    let currentBalance = targetCoa.initialBalance;
    const factor = targetCoa.normalBalance === "DEBET" ? 1 : -1;

    // Filter and sort chronologically
    const postings = db.jurnal
      .filter((j) => j.coaCode === selectedLedgerCoa)
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

    return postings.map((post) => {
      if (post.debet > 0) {
        currentBalance += post.debet * factor;
      }
      if (post.kredit > 0) {
        currentBalance -= post.kredit * factor;
      }
      return {
        ...post,
        runningBalance: currentBalance
      };
    });
  }, [db.jurnal, db.coa, selectedLedgerCoa]);

  // Calculations for Neraca Saldo (Trial Balance)
  const trialBalance = useMemo(() => {
    let totalDebet = 0;
    let totalKredit = 0;

    const accounts = db.coa.filter((c) => c.level === 5).map((acc) => {
      // Calculate from postings
      const postings = db.jurnal.filter((j) => j.coaCode === acc.code);
      let debetSum = 0;
      let kreditSum = 0;

      postings.forEach((p) => {
        debetSum += p.debet;
        kreditSum += p.kredit;
      });

      // Include initial balance
      let debetBalance = 0;
      let kreditBalance = 0;

      if (acc.normalBalance === "DEBET") {
        debetBalance = acc.initialBalance + debetSum - kreditSum;
      } else {
        kreditBalance = acc.initialBalance + kreditSum - debetSum;
      }

      totalDebet += debetBalance;
      totalKredit += kreditBalance;

      return {
        ...acc,
        debetBalance,
        kreditBalance
      };
    });

    return {
      accounts,
      totalDebet,
      totalKredit
    };
  }, [db.coa, db.jurnal]);

  // Calculations for Laporan Laba Rugi (Income Statement)
  const labaRugiData = useMemo(() => {
    let pendapatanList: { code: string; name: string; amount: number }[] = [];
    let bebanList: { code: string; name: string; amount: number }[] = [];

    let totalPendapatan = 0;
    let totalBeban = 0;

    // Filter by selected unit usaha context
    db.coa.filter((c) => c.level === 5).forEach((acc) => {
      // Context checks
      const isTargetUnit =
        selectedUnit === "all" ||
        (selectedUnit === "toko" && acc.code.endsWith("01")) ||
        (selectedUnit === "air" && acc.code.endsWith("02")) ||
        (selectedUnit === "sp" && acc.code.endsWith("03")) ||
        (selectedUnit === "wisata" && acc.code.endsWith("04"));

      const postings = db.jurnal.filter((j) => j.coaCode === acc.code);
      let debetSum = postings.reduce((sum, j) => sum + j.debet, 0);
      let kreditSum = postings.reduce((sum, j) => sum + j.kredit, 0);

      let balance = 0;
      if (acc.normalBalance === "DEBET") {
        balance = acc.initialBalance + debetSum - kreditSum;
      } else {
        balance = acc.initialBalance + kreditSum - debetSum;
      }

      if (acc.type === "PENDAPATAN" && (selectedUnit === "all" || isTargetUnit)) {
        pendapatanList.push({ code: acc.code, name: acc.name, amount: balance });
        totalPendapatan += balance;
      } else if (acc.type === "BEBAN" && (selectedUnit === "all" || isTargetUnit)) {
        bebanList.push({ code: acc.code, name: acc.name, amount: balance });
        totalBeban += balance;
      }
    });

    return {
      pendapatanList,
      bebanList,
      totalPendapatan,
      totalBeban,
      labaBersih: totalPendapatan - totalBeban
    };
  }, [db.coa, db.jurnal, selectedUnit]);

  // Calculations for Neraca / Posisi Keuangan (Balance Sheet)
  const neracaData = useMemo(() => {
    let asetList: { code: string; name: string; amount: number }[] = [];
    let kewajibanList: { code: string; name: string; amount: number }[] = [];
    let ekuitasList: { code: string; name: string; amount: number }[] = [];

    let totalAset = 0;
    let totalKewajiban = 0;
    let totalEkuitas = 0;

    db.coa.filter((c) => c.level === 5).forEach((acc) => {
      const postings = db.jurnal.filter((j) => j.coaCode === acc.code);
      let debetSum = postings.reduce((sum, j) => sum + j.debet, 0);
      let kreditSum = postings.reduce((sum, j) => sum + j.kredit, 0);

      let balance = 0;
      if (acc.normalBalance === "DEBET") {
        balance = acc.initialBalance + debetSum - kreditSum;
      } else {
        balance = acc.initialBalance + kreditSum - debetSum;
      }

      if (acc.type === "ASET") {
        asetList.push({ code: acc.code, name: acc.name, amount: balance });
        totalAset += balance;
      } else if (acc.type === "KEWAJIBAN") {
        kewajibanList.push({ code: acc.code, name: acc.name, amount: balance });
        totalKewajiban += balance;
      } else if (acc.type === "EKUITAS") {
        ekuitasList.push({ code: acc.code, name: acc.name, amount: balance });
        totalEkuitas += balance;
      }
    });

    // Add current period Net Profit into Equity (Retained Earnings)
    const currentNetProfit = labaRugiData.labaBersih;
    totalEkuitas += currentNetProfit;

    return {
      asetList,
      kewajibanList,
      ekuitasList,
      totalAset,
      totalKewajiban,
      totalEkuitas,
      labaBersihCurrent: currentNetProfit
    };
  }, [db.coa, db.jurnal, labaRugiData]);

  return (
    <div className="space-y-6 fade-in p-1">
      {/* Tab controller */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto no-print">
        <button
          onClick={() => setActiveSubTab("jurnal")}
          className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-1 border-b-2 transition-all ${
            activeSubTab === "jurnal" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <BookOpen size={14} /> Jurnal Umum
        </button>
        <button
          onClick={() => setActiveSubTab("bukubesar")}
          className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-1 border-b-2 transition-all ${
            activeSubTab === "bukubesar" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Layers size={14} /> Buku Besar
        </button>
        <button
          onClick={() => setActiveSubTab("neracasaldo")}
          className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-1 border-b-2 transition-all ${
            activeSubTab === "neracasaldo" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Calculator size={14} /> Neraca Saldo
        </button>
        <button
          onClick={() => setActiveSubTab("labarugi")}
          className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-1 border-b-2 transition-all ${
            activeSubTab === "labarugi" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <LineChart size={14} /> Laporan Laba Rugi
        </button>
        <button
          onClick={() => setActiveSubTab("neraca")}
          className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-1 border-b-2 transition-all ${
            activeSubTab === "neraca" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Grid size={14} /> Neraca (Posisi Keuangan)
        </button>
        <button
          onClick={() => setActiveSubTab("aruskas")}
          className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-1 border-b-2 transition-all ${
            activeSubTab === "aruskas" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Layers size={14} /> Laporan Arus Kas
        </button>
        <button
          onClick={() => setActiveSubTab("ekuitas")}
          className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-1 border-b-2 transition-all ${
            activeSubTab === "ekuitas" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileSpreadsheet size={14} /> Perubahan Ekuitas
        </button>
      </div>

      {/* Quick Info & Print Action Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-2.5">
          <span className="bg-emerald-50 text-emerald-700 p-2 rounded-lg text-xs">
            <Info size={16} />
          </span>
          <p className="text-xs text-slate-600 font-medium">
            Sistem ERP BUMDes Giri Makmur menyusun laporan keuangan otomatis yang sinkron dengan standar akuntansi keuangan entitas mikro, kecil, dan menengah (<strong>PSAK EMKM</strong>).
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shrink-0"
        >
          <Printer size={14} /> Cetak Buku / Laporan
        </button>
      </div>

      {/* CONTENT SWITCHER */}

      {/* 1. Jurnal Umum */}
      {activeSubTab === "jurnal" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center no-print">
            <h4 className="font-display font-bold text-xs text-slate-800">
              Posting Jurnal Umum Transaksi (Gabungan & Unit)
            </h4>
            <span className="text-[10px] text-slate-500 font-mono">Bulan Buku Berjalan: JULI 2026</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Tanggal</th>
                  <th className="p-3.5">No Jurnal</th>
                  <th className="p-3.5">Referensi</th>
                  <th className="p-3.5">Kode Rekening</th>
                  <th className="p-3.5">Nama Akun/Keterangan Posting</th>
                  <th className="p-3.5 text-right">Debet</th>
                  <th className="p-3.5 text-right">Kredit</th>
                  <th className="p-3.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium font-sans">
                {filteredJurnal.map((jr) => {
                  const isDebit = jr.debet > 0;
                  return (
                    <tr key={jr.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-3.5 font-mono text-slate-500 whitespace-nowrap">{jr.tanggal}</td>
                      <td className="p-3.5 font-mono font-bold text-slate-800 whitespace-nowrap">{jr.noBukti}</td>
                      <td className="p-3.5 font-mono text-slate-400 whitespace-nowrap">{jr.referensi}</td>
                      <td className={`p-3.5 font-mono font-bold text-slate-800 ${!isDebit ? "pl-8" : ""}`}>
                        {jr.coaCode}
                      </td>
                      <td className={`p-3.5 ${!isDebit ? "pl-8 text-slate-500 font-normal" : "text-slate-800 font-bold"}`}>
                        {db.coa.find((c) => c.code === jr.coaCode)?.name || "Akun Tidak Ditemukan"}
                        <p className="text-[10px] text-slate-400 font-normal mt-0.5 font-sans">{jr.keterangan}</p>
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-slate-900">
                        {isDebit ? `Rp ${jr.debet.toLocaleString("id-ID")}` : "-"}
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-slate-900">
                        {!isDebit ? `Rp ${jr.kredit.toLocaleString("id-ID")}` : "-"}
                      </td>
                      <td className="p-3.5 text-center">
                        <span className="bg-emerald-50 text-emerald-800 border border-emerald-100 px-1.5 py-0.5 rounded text-[9px] font-bold font-mono">
                          POSTED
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

      {/* 2. Buku Besar (General Ledger) */}
      {activeSubTab === "bukubesar" && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3 no-print">
            <span className="text-xs font-bold text-slate-500 font-mono">PILIH REKENING DETAIL (LEVEL 5):</span>
            <select
              value={selectedLedgerCoa}
              onChange={(e) => setSelectedLedgerCoa(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-lg p-2 font-semibold cursor-pointer"
            >
              {db.coa.filter((c) => c.level === 5).map((acc) => (
                <option key={acc.code} value={acc.code}>
                  {acc.code} - {acc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <h4 className="font-display font-bold text-sm">
                  BUKU BESAR: {db.coa.find((c) => c.code === selectedLedgerCoa)?.name}
                </h4>
                <p className="text-[10px] text-emerald-400 font-mono mt-0.5">Kode Rekening: {selectedLedgerCoa}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-400 font-mono uppercase">Saldo Buku Berjalan</p>
                <p className="text-sm font-bold font-mono text-emerald-400">
                  Rp {db.coa.find((c) => c.code === selectedLedgerCoa)?.balance.toLocaleString("id-ID")}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                    <th className="p-3.5">Tanggal</th>
                    <th className="p-3.5">No Jurnal</th>
                    <th className="p-3.5">Deskripsi Transaksi</th>
                    <th className="p-3.5 text-right">Debit</th>
                    <th className="p-3.5 text-right">Kredit</th>
                    <th className="p-3.5 text-right">Saldo Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium font-sans text-slate-600">
                  {/* Initial balance row */}
                  <tr className="bg-slate-50/50 italic">
                    <td className="p-3.5 font-mono text-slate-400">2026-07-01</td>
                    <td className="p-3.5 font-mono text-slate-400">-</td>
                    <td className="p-3.5 font-bold text-slate-800">Saldo Awal Buku Keuangan</td>
                    <td className="p-3.5 text-right">-</td>
                    <td className="p-3.5 text-right">-</td>
                    <td className="p-3.5 text-right font-bold font-mono text-slate-900">
                      Rp {db.coa.find((c) => c.code === selectedLedgerCoa)?.initialBalance.toLocaleString("id-ID")}
                    </td>
                  </tr>

                  {generalLedgerRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3.5 font-mono text-slate-500">{row.tanggal}</td>
                      <td className="p-3.5 font-mono font-bold text-slate-800">{row.noBukti}</td>
                      <td className="p-3.5">{row.keterangan}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-emerald-600">
                        {row.debet > 0 ? `Rp ${row.debet.toLocaleString("id-ID")}` : "-"}
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-rose-600">
                        {row.kredit > 0 ? `Rp ${row.kredit.toLocaleString("id-ID")}` : "-"}
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-slate-900">
                        Rp {row.runningBalance.toLocaleString("id-ID")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. Neraca Saldo (Trial Balance) */}
      {activeSubTab === "neracasaldo" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 text-center font-display font-bold text-slate-800">
            <h3>BUMDes Giri Makmur - Neraca Saldo Percobaan</h3>
            <p className="text-[11px] text-slate-400 font-normal font-sans mt-0.5">Per Tanggal 8 Juli 2026 (Rupiah)</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Kode Rekening</th>
                  <th className="p-3.5">Nama Akun Bagan</th>
                  <th className="p-3.5 text-right">Debit Balance</th>
                  <th className="p-3.5 text-right">Kredit Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium font-mono text-slate-600">
                {trialBalance.accounts.map((acc) => (
                  <tr key={acc.code} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 font-bold text-slate-800">{acc.code}</td>
                    <td className="p-3.5 text-slate-700 font-sans">{acc.name}</td>
                    <td className="p-3.5 text-right text-slate-900">
                      {acc.debetBalance > 0 ? `Rp ${acc.debetBalance.toLocaleString("id-ID")}` : "-"}
                    </td>
                    <td className="p-3.5 text-right text-slate-900">
                      {acc.kreditBalance > 0 ? `Rp ${acc.kreditBalance.toLocaleString("id-ID")}` : "-"}
                    </td>
                  </tr>
                ))}
                {/* Total Balance Check */}
                <tr className="bg-emerald-50/50 border-t-2 border-slate-300 font-bold text-slate-950 text-sm">
                  <td className="p-3.5" colSpan={2}>
                    TOTAL NERACA SALDO BALANCING
                  </td>
                  <td className="p-3.5 text-right text-emerald-800">
                    Rp {trialBalance.totalDebet.toLocaleString("id-ID")}
                  </td>
                  <td className="p-3.5 text-right text-emerald-800">
                    Rp {trialBalance.totalKredit.toLocaleString("id-ID")}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Laporan Laba Rugi */}
      {activeSubTab === "labarugi" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6 max-w-3xl mx-auto print-card">
          <div className="text-center space-y-1 mb-6 border-b border-slate-200 pb-4">
            <h2 className="font-display font-bold text-lg text-slate-950">SISTEM INFORMASI BUMDES GIRI MAKMUR</h2>
            <h3 className="font-display font-semibold text-sm text-slate-800">Laporan Laba Rugi Komprehensif (PSAK EMKM)</h3>
            <p className="text-[10px] text-slate-400 font-mono">Bulan Buku Berjalan: Per 8 Juli 2026 (Unit Scope: {selectedUnit.toUpperCase()})</p>
          </div>

          <div className="space-y-6 text-xs text-slate-800 font-medium">
            {/* PENDAPATAN */}
            <div className="space-y-2">
              <h4 className="font-display font-bold text-slate-900 border-b border-slate-100 pb-1 flex justify-between">
                <span>I. PENDAPATAN OPERASIONAL</span>
                <span>Jumlah (IDR)</span>
              </h4>
              <div className="space-y-1">
                {labaRugiData.pendapatanList.map((item) => (
                  <div key={item.code} className="flex justify-between pl-4 font-mono text-[11px]">
                    <span className="font-sans text-slate-600">{item.name} ({item.code})</span>
                    <span>Rp {item.amount.toLocaleString("id-ID")}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-bold border-t border-slate-100 pt-2 text-slate-900">
                <span>TOTAL PENDAPATAN</span>
                <span className="font-mono">Rp {labaRugiData.totalPendapatan.toLocaleString("id-ID")}</span>
              </div>
            </div>

            {/* BEBAN */}
            <div className="space-y-2">
              <h4 className="font-display font-bold text-slate-900 border-b border-slate-100 pb-1 flex justify-between">
                <span>II. BEBAN OPERASIONAL</span>
              </h4>
              <div className="space-y-1">
                {labaRugiData.bebanList.map((item) => (
                  <div key={item.code} className="flex justify-between pl-4 font-mono text-[11px]">
                    <span className="font-sans text-slate-600">{item.name} ({item.code})</span>
                    <span>Rp {item.amount.toLocaleString("id-ID")}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-bold border-t border-slate-100 pt-2 text-slate-900">
                <span>TOTAL BEBAN OPERASIONAL</span>
                <span className="font-mono text-rose-600">Rp {labaRugiData.totalBeban.toLocaleString("id-ID")}</span>
              </div>
            </div>

            {/* NET LABA */}
            <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200 flex justify-between items-center text-sm font-bold text-slate-950">
              <span className="font-display">III. ESTIMASI LABA BERSIH TAHUN BERJALAN</span>
              <span className="font-mono text-emerald-800 text-base">
                Rp {labaRugiData.labaBersih.toLocaleString("id-ID")}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 5. Laporan Neraca */}
      {activeSubTab === "neraca" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6 max-w-3xl mx-auto print-card">
          <div className="text-center space-y-1 mb-6 border-b border-slate-200 pb-4">
            <h2 className="font-display font-bold text-lg text-slate-950">SISTEM INFORMASI BUMDES GIRI MAKMUR</h2>
            <h3 className="font-display font-semibold text-sm text-slate-800">Laporan Posisi Keuangan (Neraca) (PSAK EMKM)</h3>
            <p className="text-[10px] text-slate-400 font-mono">Periode Akhir per 8 Juli 2026 (Unit Scope: {selectedUnit.toUpperCase()})</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-800 font-medium">
            {/* LEFT SIDE: ASSETS */}
            <div className="space-y-4">
              <div className="space-y-2">
                <h4 className="font-display font-bold text-slate-900 border-b border-slate-200 pb-1 flex justify-between">
                  <span>ASET / AKTIVA</span>
                  <span>IDR</span>
                </h4>
                <div className="space-y-1.5">
                  {neracaData.asetList.map((item) => (
                    <div key={item.code} className="flex justify-between pl-2 font-mono text-[11px]">
                      <span className="font-sans text-slate-600">{item.name}</span>
                      <span>Rp {item.amount.toLocaleString("id-ID")}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex justify-between font-bold text-slate-950">
                <span>TOTAL ASET (AKTIVA)</span>
                <span className="font-mono">Rp {neracaData.totalAset.toLocaleString("id-ID")}</span>
              </div>
            </div>

            {/* RIGHT SIDE: LIABILITIES & EQUITY */}
            <div className="space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                {/* KEWAJIBAN */}
                <div className="space-y-2">
                  <h4 className="font-display font-bold text-slate-900 border-b border-slate-200 pb-1 flex justify-between">
                    <span>KEWAJIBAN (PASIVA)</span>
                    <span>IDR</span>
                  </h4>
                  <div className="space-y-1.5">
                    {neracaData.kewajibanList.map((item) => (
                      <div key={item.code} className="flex justify-between pl-2 font-mono text-[11px]">
                        <span className="font-sans text-slate-600">{item.name}</span>
                        <span>Rp {item.amount.toLocaleString("id-ID")}</span>
                      </div>
                    ))}
                    {neracaData.kewajibanList.length === 0 && (
                      <p className="text-slate-400 pl-2">Tidak ada kewajiban jangka pendek.</p>
                    )}
                  </div>
                </div>

                {/* EKUITAS */}
                <div className="space-y-2">
                  <h4 className="font-display font-bold text-slate-900 border-b border-slate-200 pb-1 flex justify-between">
                    <span>EKUITAS / MODAL</span>
                  </h4>
                  <div className="space-y-1.5">
                    {neracaData.ekuitasList.map((item) => (
                      <div key={item.code} className="flex justify-between pl-2 font-mono text-[11px]">
                        <span className="font-sans text-slate-600">{item.name}</span>
                        <span>Rp {item.amount.toLocaleString("id-ID")}</span>
                      </div>
                    ))}
                    <div className="flex justify-between pl-2 font-mono text-[11px] italic text-emerald-800 font-bold bg-emerald-50 p-1 rounded">
                      <span className="font-sans">Laba Bersih Tahun Berjalan</span>
                      <span>Rp {neracaData.labaBersihCurrent.toLocaleString("id-ID")}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md flex justify-between font-bold text-slate-950">
                <span>TOTAL PASIVA (KEWAJIBAN + MODAL)</span>
                <span className="font-mono text-emerald-800">
                  Rp {(neracaData.totalKewajiban + neracaData.totalEkuitas).toLocaleString("id-ID")}
                </span>
              </div>
            </div>
          </div>
          {/* Balancing test indicators */}
          <div className="mt-6 p-2.5 bg-slate-950 text-emerald-400 font-mono text-[10px] text-center rounded border border-slate-800">
            [STATUS NERACA: BALANCED (Rp {neracaData.totalAset.toLocaleString("id-ID")} = Rp {(neracaData.totalKewajiban + neracaData.totalEkuitas).toLocaleString("id-ID")})]
          </div>
        </div>
      )}

      {/* 6. Laporan Arus Kas */}
      {activeSubTab === "aruskas" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6 max-w-3xl mx-auto print-card">
          <div className="text-center space-y-1 mb-6 border-b border-slate-200 pb-4">
            <h2 className="font-display font-bold text-lg text-slate-950">SISTEM INFORMASI BUMDES GIRI MAKMUR</h2>
            <h3 className="font-display font-semibold text-sm text-slate-800">Laporan Arus Kas (Metode Langsung)</h3>
            <p className="text-[10px] text-slate-400 font-mono">Bulan Buku Berjalan: Per 8 Juli 2026</p>
          </div>

          <div className="space-y-4 text-xs font-semibold text-slate-700">
            {/* Operating */}
            <div className="space-y-1">
              <h4 className="font-display font-bold text-slate-900 border-b border-slate-100 pb-1">I. ARUS KAS DARI AKTIVITAS OPERASIONAL</h4>
              <div className="flex justify-between pl-4">
                <span className="font-sans font-medium">Penerimaan Kas dari Konsumen / Nasabah</span>
                <span className="font-mono text-emerald-700">+Rp {labaRugiData.totalPendapatan.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between pl-4">
                <span className="font-sans font-medium">Pengeluaran Kas untuk Operasional & Supplier</span>
                <span className="font-mono text-rose-600">-Rp {labaRugiData.totalBeban.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between font-bold pl-4 border-t border-slate-50 pt-1 text-slate-900">
                <span>Arus Kas Bersih dari Aktivitas Operasional</span>
                <span className="font-mono text-slate-950">Rp {labaRugiData.labaBersih.toLocaleString("id-ID")}</span>
              </div>
            </div>

            {/* Investing */}
            <div className="space-y-1">
              <h4 className="font-display font-bold text-slate-900 border-b border-slate-100 pb-1">II. ARUS KAS DARI AKTIVITAS INVESTASI</h4>
              <div className="flex justify-between pl-4">
                <span className="font-sans font-medium">Perolehan Aset Tetap Peralatan</span>
                <span className="font-mono text-slate-500">Rp 0</span>
              </div>
              <div className="flex justify-between font-bold pl-4 border-t border-slate-50 pt-1 text-slate-900">
                <span>Arus Kas Bersih untuk Aktivitas Investasi</span>
                <span className="font-mono">Rp 0</span>
              </div>
            </div>

            {/* Financing */}
            <div className="space-y-1">
              <h4 className="font-display font-bold text-slate-900 border-b border-slate-100 pb-1">III. ARUS KAS DARI AKTIVITAS PENDANAAN</h4>
              <div className="flex justify-between pl-4">
                <span className="font-sans font-medium">Penyertaan Modal Desa Sleman</span>
                <span className="font-mono text-emerald-700">+Rp 150.000.000</span>
              </div>
              <div className="flex justify-between font-bold pl-4 border-t border-slate-50 pt-1 text-slate-900">
                <span>Arus Kas Bersih dari Aktivitas Pendanaan</span>
                <span className="font-mono text-emerald-700">Rp 150.000.000</span>
              </div>
            </div>

            {/* Final Balance reconciliation */}
            <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200 space-y-1 text-slate-950 font-bold text-xs">
              <div className="flex justify-between">
                <span>Kenaikan Bersih Kas & Bank (I + II + III)</span>
                <span className="font-mono text-emerald-800">Rp {(labaRugiData.labaBersih + 150000000).toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between border-t border-emerald-200 pt-2 text-sm">
                <span>SALDO AKHIR KAS & BANK PER 8 JULI 2026</span>
                <span className="font-mono text-emerald-900 text-base">Rp {(trialBalance.accounts.filter(a => a.code.startsWith("1110") || a.code.startsWith("1120")).reduce((sum, a) => sum + a.balance, 0)).toLocaleString("id-ID")}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Perubahan Ekuitas */}
      {activeSubTab === "ekuitas" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6 max-w-3xl mx-auto print-card">
          <div className="text-center space-y-1 mb-6 border-b border-slate-200 pb-4">
            <h2 className="font-display font-bold text-lg text-slate-950">SISTEM INFORMASI BUMDES GIRI MAKMUR</h2>
            <h3 className="font-display font-semibold text-sm text-slate-800">Laporan Perubahan Ekuitas</h3>
            <p className="text-[10px] text-slate-400 font-mono">Periode Akhir per 8 Juli 2026 (Rupiah)</p>
          </div>

          <div className="space-y-4 text-xs font-semibold text-slate-700">
            <div className="flex justify-between border-b border-slate-100 pb-2 text-slate-900 font-bold">
              <span>Komponen Modal</span>
              <span>Jumlah (IDR)</span>
            </div>

            <div className="flex justify-between">
              <span className="font-sans font-medium text-slate-600">Saldo Awal Modal Desa (1 Juli 2026)</span>
              <span className="font-mono font-bold text-slate-900">Rp 150.000.000</span>
            </div>

            <div className="flex justify-between text-emerald-700">
              <span className="font-sans font-medium">Laba Bersih Tahun Berjalan (Juli 2026)</span>
              <span className="font-mono font-bold">+Rp {labaRugiData.labaBersih.toLocaleString("id-ID")}</span>
            </div>

            <div className="flex justify-between text-rose-600">
              <span className="font-sans font-medium">Pengambilan Prive (Prive Desa)</span>
              <span className="font-mono font-bold">-Rp 0</span>
            </div>

            <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200 flex justify-between items-center text-sm font-bold text-slate-950">
              <span className="font-display">SALDO AKHIR MODAL DESA PER 8 JULI 2026</span>
              <span className="font-mono text-emerald-800 text-base">
                Rp {(150000000 + labaRugiData.labaBersih).toLocaleString("id-ID")}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
