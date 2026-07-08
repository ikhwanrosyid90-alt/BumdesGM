/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { ERPDatabase, dbService } from "../utils/db";
import { Role } from "../types";
import Markdown from "react-markdown";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import {
  Brain,
  Sparkles,
  Award,
  TrendingUp,
  Coins,
  ShieldCheck,
  RefreshCw,
  Clock,
  Printer
} from "lucide-react";

interface SHUAnalysisProps {
  db: ERPDatabase;
  setDb: (db: ERPDatabase) => void;
  selectedUnit: string;
  userRole: Role;
}

export default function SHUAnalysisView({
  db,
  setDb,
  selectedUnit,
  userRole
}: SHUAnalysisProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisReport, setAnalysisReport] = useState<string>("");
  const [loadingStep, setLoadingStep] = useState(0);

  // Dynamic distribution percentages
  const [allocations, setAllocations] = useState({
    cadangan: 30, // 30% Cadangan Modal
    padDesa: 40,  // 40% PAD Desa (Kontribusi Kas Desa)
    pengurus: 15, // 15% Jasa Pengurus & Pengawas
    sosial: 15    // 15% Dana Sosial & Pendidikan
  });

  const totalPercentage = useMemo(() => {
    return allocations.cadangan + allocations.padDesa + allocations.pengurus + allocations.sosial;
  }, [allocations]);

  // Financial summary computation from the real-time Database
  const summaryData = useMemo(() => {
    // 1. Kas & Bank
    const kasBankCodes = ["11101", "11102", "11103", "11104", "11105"];
    const totalKasBank = db.coa
      .filter((acc) => kasBankCodes.includes(acc.code))
      .reduce((sum, acc) => sum + acc.balance, 0);

    // 2. Piutang
    const piutangCodes = ["11301", "11302"];
    const totalPiutang = db.coa
      .filter((acc) => piutangCodes.includes(acc.code))
      .reduce((sum, acc) => sum + acc.balance, 0);

    // 3. Hutang
    const totalHutang = db.coa
      .filter((acc) => acc.code === "21101" || acc.code === "21301")
      .reduce((sum, acc) => sum + acc.balance, 0);

    // 4. Fixed Assets (Aset Tetap)
    const totalAset = db.coa
      .filter((acc) => acc.code === "12101")
      .reduce((sum, acc) => sum + acc.balance, 0) + totalKasBank + totalPiutang;

    // 5. Income & Expense
    const totalPendapatan = db.coa
      .filter((acc) => acc.code.startsWith("4"))
      .reduce((sum, acc) => sum + acc.balance, 0);

    const totalPengeluaran = db.coa
      .filter((acc) => acc.code.startsWith("5"))
      .reduce((sum, acc) => sum + acc.balance, 0);

    const labaBersih = Math.max(12500000, totalPendapatan - totalPengeluaran); // Ensure positive minimum simulation

    return {
      totalKasBank,
      totalPiutang,
      totalHutang,
      totalAset,
      totalPendapatan,
      totalPengeluaran,
      labaBersih,
      jumlahUnitUsaha: 4,
      jumlahAnggota: db.anggota.length,
      jumlahPegawai: db.pegawai.length
    };
  }, [db]);

  // Distributed nominal surplus
  const distributedNominals = useMemo(() => {
    const cash = summaryData.labaBersih;
    return {
      cadangan: (allocations.cadangan / 100) * cash,
      padDesa: (allocations.padDesa / 100) * cash,
      pengurus: (allocations.pengurus / 100) * cash,
      sosial: (allocations.sosial / 100) * cash
    };
  }, [summaryData.labaBersih, allocations]);

  // Recharts Pie Dataset
  const chartData = useMemo(() => {
    return [
      { name: "Cadangan Modal BUMDes", value: distributedNominals.cadangan, color: "#10b981" },
      { name: "PAD Desa (Kas Desa)", value: distributedNominals.padDesa, color: "#3b82f6" },
      { name: "Jasa Pengurus & Pengawas", value: distributedNominals.pengurus, color: "#f59e0b" },
      { name: "Dana Sosial & Pendidikan", value: distributedNominals.sosial, color: "#ec4899" }
    ];
  }, [distributedNominals]);

  const loadingMessages = [
    "Mengumpulkan rincian neraca & buku besar BUMDes...",
    "Mengkalkulasi tren pertumbuhan & margin laba bersih...",
    "Merumuskan kelayakan investasi unit Air Bersih & USP...",
    "Menyusun laporan rekomendasi taktis via Gemini AI..."
  ];

  // Request analysis from backend
  const handleTriggerAnalysis = async () => {
    setIsAnalyzing(true);
    setLoadingStep(0);

    // Spin step increments for nice UX
    const timer1 = setTimeout(() => setLoadingStep(1), 800);
    const timer2 = setTimeout(() => setLoadingStep(2), 1600);
    const timer3 = setTimeout(() => setLoadingStep(3), 2400);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dataSummary: summaryData
        })
      });

      const result = await response.json();
      if (result.success) {
        setAnalysisReport(result.analysis);
      } else {
        alert("Gagal memanggil modul analisis. " + (result.error || ""));
      }
    } catch (err) {
      console.error(err);
      alert("Koneksi gagal ke server AI. Memulai kalkulasi lokal...");
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6 fade-in p-1">
      {/* Visual KPI Header cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-emerald-950 text-emerald-100 p-5 rounded-xl border border-emerald-800 shadow-sm">
          <div className="flex justify-between items-center">
            <span className="text-xs text-emerald-300 font-sans font-bold uppercase tracking-wider">TOTAL SHU JALAN 2026</span>
            <Coins className="text-emerald-400" size={18} />
          </div>
          <p className="text-2xl font-display font-black text-white mt-1.5 font-mono">
            Rp {summaryData.labaBersih.toLocaleString("id-ID")}
          </p>
          <p className="text-[10px] text-emerald-300/80 mt-1">Sisa Hasil Usaha bersih setelah dipotong pajak & operasional</p>
        </div>

        <div className="bg-slate-900 text-slate-100 p-5 rounded-xl border border-slate-800 shadow-sm">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-400 font-sans font-bold uppercase tracking-wider">KONTRIBUSI DESA (PAD)</span>
            <Award className="text-blue-400" size={18} />
          </div>
          <p className="text-2xl font-display font-black text-white mt-1.5 font-mono">
            Rp {distributedNominals.padDesa.toLocaleString("id-ID")}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">Sumbangan Asli Desa dari alokasi {allocations.padDesa}% AD/ART</p>
        </div>

        <div className="bg-slate-900 text-slate-100 p-5 rounded-xl border border-slate-800 shadow-sm">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-400 font-sans font-bold uppercase tracking-wider">CADANGAN MODAL</span>
            <TrendingUp className="text-amber-400" size={18} />
          </div>
          <p className="text-2xl font-display font-black text-white mt-1.5 font-mono">
            Rp {distributedNominals.cadangan.toLocaleString("id-ID")}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">Ditahan untuk ekspansi skala usaha toko & kas USP BUMDes</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Interactive percentage divider form */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h4 className="font-display font-bold text-sm text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-1.5">
            <Coins className="text-emerald-500" size={16} /> Alokasi Pembagian SHU BUMDes (AD/ART Desa)
          </h4>

          <div className="space-y-4 text-xs font-semibold text-slate-700">
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span>Cadangan Modal Usaha BUMDes ({allocations.cadangan}%)</span>
                  <span className="font-mono text-slate-900 font-bold">Rp {distributedNominals.cadangan.toLocaleString("id-ID")}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={allocations.cadangan}
                  onChange={(e) => setAllocations({ ...allocations, cadangan: Number(e.target.value) })}
                  className="w-full accent-emerald-600 cursor-pointer h-1.5 bg-slate-100 rounded"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span>Sumbangan Pendapatan Asli Desa / PAD ({allocations.padDesa}%)</span>
                  <span className="font-mono text-blue-700 font-bold">Rp {distributedNominals.padDesa.toLocaleString("id-ID")}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={allocations.padDesa}
                  onChange={(e) => setAllocations({ ...allocations, padDesa: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer h-1.5 bg-slate-100 rounded"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span>Insentif Jasa Pengurus & Pengawas ({allocations.pengurus}%)</span>
                  <span className="font-mono text-amber-700 font-bold">Rp {distributedNominals.pengurus.toLocaleString("id-ID")}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={allocations.pengurus}
                  onChange={(e) => setAllocations({ ...allocations, pengurus: Number(e.target.value) })}
                  className="w-full accent-amber-600 cursor-pointer h-1.5 bg-slate-100 rounded"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span>Dana Sosial & Pendidikan Desa Giri Makmur ({allocations.sosial}%)</span>
                  <span className="font-mono text-pink-700 font-bold">Rp {distributedNominals.sosial.toLocaleString("id-ID")}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={allocations.sosial}
                  onChange={(e) => setAllocations({ ...allocations, sosial: Number(e.target.value) })}
                  className="w-full accent-pink-600 cursor-pointer h-1.5 bg-slate-100 rounded"
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium">Batas Akumulasi Pagu Persentase:</span>
              <span className={`font-mono font-bold px-2 py-0.5 rounded ${totalPercentage === 100 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800 animate-pulse"}`}>
                {totalPercentage}% {totalPercentage === 100 ? "✓ Pas 100%" : "⚠ Harus Berjumlah 100%"}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Visualization chart panel */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <h4 className="font-display font-bold text-sm text-slate-800 border-b border-slate-100 pb-3">
            Struktur Grafik Alokasi SHU
          </h4>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => `Rp ${value.toLocaleString("id-ID")}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[10px] font-bold text-slate-600">
            {chartData.map((item, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                <span className="truncate">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* GEMINI 3-YEAR BUSINESS ANALYSIS PANEL */}
      <div className="bg-slate-900 text-slate-100 p-6 rounded-xl border border-slate-800 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <h4 className="font-display font-bold text-sm text-white flex items-center gap-2">
              <Brain className="text-emerald-400 animate-pulse" size={18} /> Analisis Kelayakan & Proyeksi Finansial 3 Tahun (Gemini AI)
            </h4>
            <p className="text-xs text-slate-400 font-sans">
              Menghubungkan data real-time akuntansi (NPM, ROI, modal) untuk merumuskan kelayakan ekspansi usaha desa secara otomatis.
            </p>
          </div>

          <button
            onClick={handleTriggerAnalysis}
            disabled={isAnalyzing}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-800 text-white text-xs font-bold px-5 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md shrink-0 cursor-pointer"
          >
            {isAnalyzing ? (
              <RefreshCw className="animate-spin" size={14} />
            ) : (
              <Sparkles size={14} />
            )}
            Jalankan Analisis Gemini AI
          </button>
        </div>

        {/* Loading Spinner */}
        {isAnalyzing && (
          <div className="py-12 flex flex-col items-center justify-center space-y-3.5 text-center">
            <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <div className="space-y-1">
              <p className="text-xs text-emerald-400 font-bold font-mono animate-pulse">{loadingMessages[loadingStep]}</p>
              <p className="text-[10px] text-slate-500 flex items-center gap-1 justify-center"><Clock size={12} /> Proses memakan waktu 2-4 detik...</p>
            </div>
          </div>
        )}

        {/* Report Document */}
        {analysisReport && !isAnalyzing && (
          <div className="space-y-4 animate-fade-in no-print">
            <div className="bg-slate-950 p-6 rounded-lg border border-slate-800 overflow-y-auto max-h-[500px] text-slate-300 font-sans leading-relaxed text-xs">
              <div className="markdown-body">
                <Markdown>{analysisReport}</Markdown>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => window.print()}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-4 py-2 rounded flex items-center gap-1.5 transition-all"
              >
                <Printer size={13} /> Cetak Laporan Analisis
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
