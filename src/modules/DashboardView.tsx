/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from "react";
import { ERPDatabase } from "../utils/db";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Briefcase,
  AlertCircle,
  FileCheck,
  CalendarDays,
  FileClock,
  ArrowUpRight,
  ArrowDownRight,
  PlusCircle,
  Coins
} from "lucide-react";

interface DashboardViewProps {
  db: ERPDatabase;
  selectedUnit: string;
  setActiveTab: (tab: string) => void;
  openNewTxModal?: () => void;
}

export default function DashboardView({
  db,
  selectedUnit,
  setActiveTab
}: DashboardViewProps) {
  // Filter core transactional datasets based on active unit scope
  const filteredTransaksi = useMemo(() => {
    if (selectedUnit === "all") return db.transaksi;
    return db.transaksi.filter((t) => t.unitUsahaId === selectedUnit);
  }, [db.transaksi, selectedUnit]);

  const filteredPegawai = useMemo(() => {
    if (selectedUnit === "all") return db.pegawai;
    return db.pegawai.filter((p) => p.unitUsahaId === selectedUnit);
  }, [db.pegawai, selectedUnit]);

  const filteredAset = useMemo(() => {
    if (selectedUnit === "all") return db.aset;
    return db.aset.filter((a) => a.unitUsahaId === selectedUnit);
  }, [db.aset, selectedUnit]);

  const filteredDokumen = useMemo(() => {
    if (selectedUnit === "all") return db.dokumen;
    return db.dokumen.filter((d) => d.unitUsahaId === selectedUnit);
  }, [db.dokumen, selectedUnit]);

  const filteredRab = useMemo(() => {
    if (selectedUnit === "all") return db.rab;
    return db.rab.filter((r) => r.unitUsahaId === selectedUnit);
  }, [db.rab, selectedUnit]);

  // Financial calculations based on Chart of Accounts (COA)
  const financialMetrics = useMemo(() => {
    let cashSum = 0;
    let bankSum = 0;
    let piutangSum = 0;
    let hutangSum = 0;

    db.coa.forEach((acc) => {
      // Kas 11101 - 11105
      if (acc.code.startsWith("1110")) {
        const isTargetUnit =
          selectedUnit === "all" ||
          (selectedUnit === "toko" && acc.code === "11102") ||
          (selectedUnit === "air" && acc.code === "11103") ||
          (selectedUnit === "sp" && acc.code === "11104") ||
          (selectedUnit === "wisata" && acc.code === "11105") ||
          (selectedUnit === "all" && acc.code === "11101"); // pusat kas utama

        if (selectedUnit === "all" || isTargetUnit) {
          cashSum += acc.balance;
        }
      }
      // Bank 11201 - 11203
      if (acc.code.startsWith("1120")) {
        const isTargetUnit =
          selectedUnit === "all" ||
          (selectedUnit === "toko" && acc.code === "11201") || // Mandiri Pusat shares with Toko
          (selectedUnit === "air" && acc.code === "11202") ||
          (selectedUnit === "sp" && acc.code === "11203");

        if (selectedUnit === "all" || isTargetUnit) {
          bankSum += acc.balance;
        }
      }
      // Piutang
      if (acc.code.startsWith("1130")) {
        const isTargetUnit =
          selectedUnit === "all" ||
          (selectedUnit === "toko" && acc.code === "11301") ||
          (selectedUnit === "sp" && acc.code === "11302");

        if (selectedUnit === "all" || isTargetUnit) {
          piutangSum += acc.balance;
        }
      }
      // Hutang
      if (acc.code.startsWith("21101")) {
        if (selectedUnit === "all" || selectedUnit === "toko") {
          hutangSum += acc.balance;
        }
      }
    });

    // Income and expenses from current transactions in database
    let totalPendapatan = 0;
    let totalPengeluaran = 0;
    let hariIniPendapatan = 0;

    const todayStr = "2026-07-08"; // Simulated active date

    filteredTransaksi.forEach((tx) => {
      if (tx.tipe === "MASUK") {
        totalPendapatan += tx.jumlah;
        if (tx.tanggal === todayStr) {
          hariIniPendapatan += tx.jumlah;
        }
      } else if (tx.tipe === "KELUAR") {
        totalPengeluaran += tx.jumlah;
      }
    });

    // Special: Simpan Pinjam total outstanding active loans
    const outstandingPinjaman = db.pinjaman
      .filter((p) => p.status === "DISETUJUI")
      .reduce((sum, p) => sum + p.sisaPokok, 0);

    return {
      cash: cashSum,
      bank: bankSum,
      todayRevenue: hariIniPendapatan,
      monthlyRevenue: totalPendapatan,
      expenditure: totalPengeluaran,
      netProfit: totalPendapatan - totalPengeluaran,
      receivables: piutangSum,
      payables: hutangSum,
      loans: outstandingPinjaman
    };
  }, [db.coa, filteredTransaksi, db.pinjaman, selectedUnit]);

  // Calendar agenda list for rural corporate planning
  const agendaKegiatan = [
    { tanggal: "10 Juli 2026", waktu: "10:00 WIB", acara: "Musyawarah Pembagian SHU & LPJ Triwulan II", tempat: "Balai Desa Giri Makmur" },
    { tanggal: "12 Juli 2026", waktu: "09:00 WIB", acara: "Audit Verifikasi Pembukuan Semester I", tempat: "Kantor Pusat BUMDes" },
    { tanggal: "15 Juli 2026", waktu: "08:30 WIB", acara: "Sosialisasi Penyertaan Modal Desa Baru", tempat: "Dusun Krajan" },
    { tanggal: "20 Juli 2026", waktu: "13:00 WIB", acara: "Pelatihan Penilaian Kelayakan Kredit Simpan Pinjam", tempat: "Ruang Rapat USP" },
  ];

  // Document approvals awaiting manager review
  const pendingApprovals = useMemo(() => {
    return filteredDokumen.filter((d) => d.status === "MENUNGGU_PERSETUJUAN" || d.status === "DRAFT");
  }, [filteredDokumen]);

  // Custom Responsive SVG Chart Dimensions & Data mapping
  // 1. Monthly revenue vs expense comparison (past months simulation)
  const mockMonthlyChart = [
    { bulan: "Jan", masuk: 45000000, keluar: 31000000 },
    { bulan: "Feb", masuk: 52000000, keluar: 35000000 },
    { bulan: "Mar", masuk: 48000000, keluar: 29000000 },
    { bulan: "Apr", masuk: 62000000, keluar: 41000000 },
    { bulan: "Mei", masuk: 58000000, keluar: 38000000 },
    { bulan: "Jun", masuk: 68000000, keluar: 42000000 },
    { bulan: "Jul", masuk: financialMetrics.monthlyRevenue, keluar: financialMetrics.expenditure }
  ];

  // 2. Unit Usaha performance comparisons
  const unitPerformanceData = [
    { nama: "Toko Sembako", laba: 14500000, color: "bg-amber-500", fill: "#f59e0b" },
    { nama: "Pamsimas Air", laba: 9800000, color: "bg-sky-500", fill: "#0ea5e9" },
    { nama: "Simpan Pinjam", laba: 18200000, color: "bg-emerald-500", fill: "#10b981" },
    { nama: "Jasa Wisata", laba: 12500000, color: "bg-indigo-500", fill: "#6366f1" }
  ];

  return (
    <div className="space-y-6 fade-in p-1">
      {/* Scope Banner Alert */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 transform translate-x-12 -translate-y-6">
          <Coins size={220} />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-800/40">
              {selectedUnit === "all" ? "Konsolidasi BUMDes Pusat" : `Unit Terisolasi: ${selectedUnit.toUpperCase()}`}
            </span>
            <h2 className="font-display font-bold text-2xl mt-2 text-white">
              Sistem ERP BUMDes Giri Makmur
            </h2>
            <p className="text-slate-300 text-xs mt-1 max-w-xl">
              Memantau seluruh aktivitas finansial, neraca saldo, aset tetap, simpan pinjam, dan administrasi surat desa secara real-time terintegrasi.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("keuangan")}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md"
            >
              <PlusCircle size={15} /> Input Transaksi Baru
            </button>
            <button
              onClick={() => window.print()}
              className="bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition-all"
            >
              Cetak Laporan Ringkas
            </button>
          </div>
        </div>
      </div>

      {/* Bento Grid Analytics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Saldo Kas */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 font-sans tracking-wide">TOTAL SALDO KAS</p>
            <h3 className="text-xl font-bold text-slate-900 font-mono">
              Rp {financialMetrics.cash.toLocaleString("id-ID")}
            </h3>
            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 font-mono">
              <ArrowUpRight size={12} /> +4.2% bulan lalu
            </span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 shadow-inner">
            <DollarSign size={20} />
          </div>
        </div>

        {/* Saldo Bank */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 font-sans tracking-wide">SALDO BANK MITRA</p>
            <h3 className="text-xl font-bold text-slate-900 font-mono">
              Rp {financialMetrics.bank.toLocaleString("id-ID")}
            </h3>
            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 font-mono">
              <ArrowUpRight size={12} /> +12.4% transaksi bank
            </span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-sky-50 flex items-center justify-center text-sky-600 shadow-inner">
            <Briefcase size={20} />
          </div>
        </div>

        {/* Pendapatan Bulan Ini */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 font-sans tracking-wide">PENDAPATAN BULAN INI</p>
            <h3 className="text-xl font-bold text-slate-900 font-mono">
              Rp {financialMetrics.monthlyRevenue.toLocaleString("id-ID")}
            </h3>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 font-mono">
              Hari ini: <strong className="font-bold text-slate-800">Rp {financialMetrics.todayRevenue.toLocaleString("id-ID")}</strong>
            </span>
          </div>
          <div className="w-12 h-12 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600 shadow-inner">
            <TrendingUp size={20} />
          </div>
        </div>

        {/* Laba Bersih BUMDes */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 font-sans tracking-wide">ESTIMASI LABA BERSIH</p>
            <h3 className={`text-xl font-bold font-mono ${financialMetrics.netProfit >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
              Rp {financialMetrics.netProfit.toLocaleString("id-ID")}
            </h3>
            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500 font-mono">
              Pengeluaran: Rp {financialMetrics.expenditure.toLocaleString("id-ID")}
            </span>
          </div>
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center shadow-inner ${financialMetrics.netProfit >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
            <TrendingUp size={20} />
          </div>
        </div>
      </div>

      {/* Credit & Liabilities Stats Bento */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Outstanding Loans */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
            <Coins size={18} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 font-sans tracking-wider">OUTSTANDING PINJAMAN</p>
            <p className="text-base font-bold text-slate-800 font-mono">Rp {financialMetrics.loans.toLocaleString("id-ID")}</p>
          </div>
        </div>

        {/* Total Piutang */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
            <ArrowUpRight size={18} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 font-sans tracking-wider">TOTAL PIUTANG AKTIF</p>
            <p className="text-base font-bold text-slate-800 font-mono">Rp {financialMetrics.receivables.toLocaleString("id-ID")}</p>
          </div>
        </div>

        {/* Total Hutang */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg">
            <ArrowDownRight size={18} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 font-sans tracking-wider">HUTANG SUPLIER TOKO</p>
            <p className="text-base font-bold text-slate-800 font-mono">Rp {financialMetrics.payables.toLocaleString("id-ID")}</p>
          </div>
        </div>

        {/* Structural Info */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-slate-100 text-slate-600 rounded-lg">
            <Users size={18} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 font-sans tracking-wider">SUMBER DAYA MANUSIA</p>
            <p className="text-xs font-semibold text-slate-700">
              {filteredPegawai.length} Pegawai | {db.anggota.length} Anggota USP
            </p>
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Revenue vs Expenditures Trend (Custom SVG Chart) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-display font-semibold text-sm text-slate-800">
                Tren Kas Pendapatan & Pengeluaran Bulanan
              </h4>
              <p className="text-[11px] text-slate-500 font-mono">Tahun Buku Berjalan 2026</p>
            </div>
            <div className="flex gap-3 text-[10px] font-bold font-sans">
              <span className="flex items-center gap-1 text-emerald-600">
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-sm"></span> Pendapatan
              </span>
              <span className="flex items-center gap-1 text-rose-600">
                <span className="w-2.5 h-2.5 bg-rose-400 rounded-sm"></span> Pengeluaran
              </span>
            </div>
          </div>

          {/* SVG Multi-Line Chart */}
          <div className="h-64 w-full relative">
            <svg viewBox="0 0 500 220" className="w-full h-full overflow-visible">
              {/* Grid Lines */}
              <line x1="40" y1="20" x2="480" y2="20" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="40" y1="70" x2="480" y2="70" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="40" y1="120" x2="480" y2="120" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="40" y1="170" x2="480" y2="170" stroke="#e2e8f0" strokeWidth="1.5" />

              {/* Y Axis Legend */}
              <text x="30" y="24" className="text-[8px] font-mono fill-slate-400" textAnchor="end">80 Jt</text>
              <text x="30" y="74" className="text-[8px] font-mono fill-slate-400" textAnchor="end">40 Jt</text>
              <text x="30" y="124" className="text-[8px] font-mono fill-slate-400" textAnchor="end">20 Jt</text>
              <text x="30" y="174" className="text-[8px] font-mono fill-slate-400" textAnchor="end">0</text>

              {/* Generating Line paths */}
              {/* x step: (480-40) / 6 = 73px */}
              {/* y height formula: 170 - (val / 80000000) * 150 */}
              <path
                d="M 40 85 L 113 72 L 186 80 L 259 53 L 332 61 L 405 42 L 478 46"
                fill="none"
                stroke="#10b981"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 40 111 L 113 104 L 186 115 L 259 93 L 332 98 L 405 91 L 478 95"
                fill="none"
                stroke="#f43f5e"
                strokeWidth="2"
                strokeDasharray="4 2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Grid Points */}
              <circle cx="478" cy="46" r="4.5" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
              <circle cx="478" cy="95" r="4.5" fill="#f43f5e" stroke="#ffffff" strokeWidth="1.5" />

              {/* X Axis labels */}
              {mockMonthlyChart.map((d, i) => (
                <text key={i} x={40 + i * 73} y="192" className="text-[9px] font-mono font-bold fill-slate-500" textAnchor="middle">
                  {d.bulan}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* Chart 2: Unit Usaha Contribution (Custom SVG Bar Chart) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div>
            <h4 className="font-display font-semibold text-sm text-slate-800">
              Perbandingan Estimasi Kontribusi Laba Bersih Per Unit Usaha
            </h4>
            <p className="text-[11px] text-slate-500 font-mono mb-4">Triwulan Bersangkutan (Rupiah)</p>
          </div>

          <div className="space-y-4">
            {unitPerformanceData.map((unit, uIdx) => {
              const maxLaba = 20000000;
              const percentWidth = (unit.laba / maxLaba) * 100;
              return (
                <div key={uIdx} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700 flex items-center gap-1.5">
                      <span className={`w-2.5 h-2.5 rounded-full ${unit.color}`}></span>
                      {unit.nama}
                    </span>
                    <span className="text-slate-900 font-mono">Rp {unit.laba.toLocaleString("id-ID")}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-3.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${unit.color} rounded-full transition-all duration-1000`}
                      style={{ width: `${percentWidth}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-[11px] text-slate-500 font-mono leading-normal flex items-start gap-1">
            <AlertCircle size={14} className="text-amber-500 shrink-0 mt-0.5" />
            <span>Unit Simpan Pinjam (Artha Makmur) dan Unit Sembako mencatatkan kontribusi tertinggi berkat peningkatan volume nasabah simpanan sukarela dan penjualan pupuk bersubsidi desa.</span>
          </div>
        </div>
      </div>

      {/* Grid: Calendar, Activity logs and approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending approvals */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="font-display font-bold text-sm text-slate-800 flex items-center gap-1.5">
              <FileClock className="text-amber-500" size={18} /> Dokumen Menunggu Persetujuan ({pendingApprovals.length})
            </h4>
            <button onClick={() => setActiveTab("administrasi")} className="text-[10px] font-bold text-emerald-600 hover:underline font-mono">
              LIHAT ARSIP DOKUMEN &rarr;
            </button>
          </div>

          <div className="space-y-3">
            {pendingApprovals.length === 0 ? (
              <p className="text-slate-400 text-xs text-center py-6">Seluruh pengajuan surat dan BA sudah diproses.</p>
            ) : (
              pendingApprovals.map((doc) => (
                <div key={doc.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-bold font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/40">
                        {doc.kategori}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono font-bold">
                        {doc.noDokumen}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800">{doc.perihal}</p>
                    <p className="text-[10px] text-slate-500">Pj: {doc.penanggungJawab} | Tanggal: {doc.tanggal}</p>
                  </div>
                  <button
                    onClick={() => setActiveTab("administrasi")}
                    className="text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded transition-all shrink-0"
                  >
                    Tinjau Dokumen
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Calendar / Kegiatan Agenda */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="font-display font-bold text-sm text-slate-800 flex items-center gap-1.5">
              <CalendarDays className="text-emerald-500" size={18} /> Kalender Agenda BUMDes
            </h4>
          </div>

          <div className="space-y-4.5">
            {agendaKegiatan.map((ag, i) => (
              <div key={i} className="flex gap-3 items-start border-l-2 border-emerald-500 pl-3">
                <div className="space-y-0.5">
                  <p className="text-[10px] font-bold text-emerald-700 font-mono">{ag.tanggal} | {ag.waktu}</p>
                  <p className="text-xs font-bold text-slate-800">{ag.acara}</p>
                  <p className="text-[10px] text-slate-500 font-medium font-sans">Tempat: {ag.tempat}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
