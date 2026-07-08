/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { ERPDatabase, dbService } from "../utils/db";
import { DokumenArsip, RabAnggaran, Role } from "../types";
import {
  FileText,
  TrendingUp,
  AlertTriangle,
  Upload,
  CheckCircle,
  FileSpreadsheet,
  Plus,
  Search,
  Paperclip,
  Download
} from "lucide-react";

interface AdminProps {
  db: ERPDatabase;
  setDb: (db: ERPDatabase) => void;
  selectedUnit: string;
  userRole: Role;
}

export default function AdministrasiView({
  db,
  setDb,
  selectedUnit,
  userRole
}: AdminProps) {
  const [activeSubTab, setActiveSubTab] = useState<"surat" | "rab">("surat");
  const [searchQuery, setSearchQuery] = useState("");

  // States for Document Registration
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [docForm, setDocForm] = useState({
    kategori: "SURAT_MASUK",
    perihal: "",
    noDokumen: "023/BUMD-GM/VII/2026",
    penanggungJawab: "Ikhwan Rosyid",
    unitUsahaId: "toko"
  });

  // Multiple attachment files selection simulation
  const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
  const handleDocFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const names = Array.from(e.target.files).map((f) => f.name);
      setAttachedFiles((prev) => [...prev, ...names]);
    }
  };

  // States for adding Budget
  const [isRabModalOpen, setIsRabModalOpen] = useState(false);
  const [rabForm, setRabForm] = useState({
    kategori: "OPERASIONAL",
    anggaran: 25000000,
    unitUsahaId: "toko",
    tahun: 2026
  });

  const canModify = useMemo(() => {
    return userRole === Role.ADMIN || userRole === Role.PENGURUS;
  }, [userRole]);

  // Filters
  const filteredDokumen = useMemo(() => {
    return db.dokumen.filter((doc) => {
      const matchesSearch =
        doc.perihal.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.noDokumen.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.kategori.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesUnit = selectedUnit === "all" || doc.unitUsahaId === selectedUnit;
      return matchesSearch && matchesUnit;
    });
  }, [db.dokumen, searchQuery, selectedUnit]);

  const filteredRab = useMemo(() => {
    return db.rab.filter((r) => {
      const matchesUnit = selectedUnit === "all" || r.unitUsahaId === selectedUnit;
      return matchesUnit;
    });
  }, [db.rab, selectedUnit]);

  // Compute live budget realization comparisons
  const rabComparison = useMemo(() => {
    return filteredRab.map((budget) => {
      const budgetKategori = budget.kategori || "OPERASIONAL";
      const budgetAnggaran = budget.anggaran !== undefined ? budget.anggaran : (budget.totalAnggaran !== undefined ? budget.totalAnggaran : 0);

      // Calculate actual realization sum from db.transaksi outflows matching budget's unit and year
      const matchingOutflows = db.transaksi.filter(
        (tx) =>
          tx.tipe === "KELUAR" &&
          tx.unitUsahaId === budget.unitUsahaId &&
          tx.kategori &&
          (tx.kategori.toUpperCase() === budgetKategori.toUpperCase() ||
            (budgetKategori === "OPERASIONAL" && tx.kategori.toUpperCase().includes("OPS")) ||
            (budgetKategori === "GAJI" && tx.kategori.toUpperCase().includes("GAJI")))
      );

      const realisasi = budget.realisasi !== undefined ? budget.realisasi : matchingOutflows.reduce((sum, tx) => sum + tx.jumlah, 0);
      const sisa = budgetAnggaran - realisasi;
      const persentase = budgetAnggaran > 0 ? (realisasi / budgetAnggaran) * 100 : 0;

      // Status warning lights
      let alertColor = "text-emerald-700 bg-emerald-50 border-emerald-200";
      let alertLabel = "SAFE (Sesuai Limit)";
      if (persentase >= 100) {
        alertColor = "text-rose-700 bg-rose-50 border-rose-200 animate-pulse";
        alertLabel = "OVER BUDGET (Kelebihan Anggaran!)";
      } else if (persentase >= 80) {
        alertColor = "text-amber-700 bg-amber-50 border-amber-200";
        alertLabel = "WARNING (Mendekati Limit)";
      }

      return {
        ...budget,
        kategori: budgetKategori,
        anggaran: budgetAnggaran,
        realisasi,
        sisa,
        persentase,
        alertColor,
        alertLabel
      };
    });
  }, [filteredRab, db.transaksi]);

  // Save new Letter Document with multiple attachments simulation
  const handleSaveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      alert("🔐 Hak Akses Terbatas untuk mendaftarkan arsip surat.");
      return;
    }

    const newDoc: DokumenArsip = {
      id: `doc_${Date.now()}`,
      kategori: docForm.kategori as any,
      noDokumen: docForm.noDokumen,
      tanggal: "2026-07-08",
      perihal: docForm.perihal,
      penanggungJawab: docForm.penanggungJawab,
      unitUsahaId: docForm.unitUsahaId,
      lampiran: attachedFiles.length > 0 ? attachedFiles : ["Surat_Lampiran_Resmi.pdf"],
      status: "TERPOSTING"
    };

    const newDb = { ...db, dokumen: [newDoc, ...db.dokumen] };
    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity(
      "Ikhwan Rosyid",
      userRole,
      `Administrasi - Mendaftarkan dokumen ${docForm.noDokumen}`,
      "Administrasi"
    );

    setIsDocModalOpen(false);
    setAttachedFiles([]);
    alert(`🎉 Surat resmi ${docForm.noDokumen} terarsip 100% aman beserta ${newDoc.lampiran.length} file bukti lampiran!`);
  };

  // Save new Budget RAB
  const handleSaveRab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      alert("🔐 Hak Akses Terbatas untuk mengesahkan Rencana Anggaran.");
      return;
    }

    const newRab: RabAnggaran = {
      id: `rab_${Date.now()}`,
      kategori: rabForm.kategori as any,
      anggaran: Number(rabForm.anggaran),
      unitUsahaId: rabForm.unitUsahaId,
      tahun: Number(rabForm.tahun)
    };

    const newDb = { ...db, rab: [...db.rab, newRab] };
    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity(
      "Ikhwan Rosyid",
      userRole,
      `Administrasi - Mengesahkan pagu anggaran ${rabForm.kategori} ${rabForm.tahun}: Rp ${Number(rabForm.anggaran).toLocaleString("id-ID")}`,
      "Administrasi"
    );

    setIsRabModalOpen(false);
    alert(`🎉 Pagu anggaran RAB ${rabForm.kategori} untuk tahun ${rabForm.tahun} disahkan!`);
  };

  return (
    <div className="space-y-6 fade-in p-1">
      {/* Sub tabs controllers */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto no-print">
        <button
          onClick={() => setActiveSubTab("surat")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "surat" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileText size={15} /> Surat Menyurat & BA LPJ Desa
        </button>
        <button
          onClick={() => setActiveSubTab("rab")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "rab" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileSpreadsheet size={15} /> Perencanaan Anggaran & Pagu RAB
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
            placeholder="Cari perihal, nomor surat, atau kategori..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full pl-9 p-2.5"
          />
        </div>

        <div className="flex gap-2">
          {activeSubTab === "surat" && (
            <button
              onClick={() => {
                if (!canModify) {
                  alert("🔐 Role Anda tidak memiliki wewenang mengarsip surat.");
                  return;
                }
                setIsDocModalOpen(true);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md shrink-0"
            >
              <Plus size={14} /> Registrasi Dokumen Surat
            </button>
          )}

          {activeSubTab === "rab" && (
            <button
              onClick={() => {
                if (!canModify) {
                  alert("🔐 Role Anda tidak memiliki wewenang menambah pagu RAB.");
                  return;
                }
                setIsRabModalOpen(true);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md shrink-0"
            >
              <Plus size={14} /> Tambah Pagu Anggaran RAB
            </button>
          )}
        </div>
      </div>

      {/* SUB TABS RENDERINGS */}

      {/* 1. Surat Menyurat */}
      {activeSubTab === "surat" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Tanggal Arsip</th>
                  <th className="p-3.5">Jenis Surat</th>
                  <th className="p-3.5">Nomor Resmi Dokumen</th>
                  <th className="p-3.5">Perihal / Perjanjian</th>
                  <th className="p-3.5">Scope Unit</th>
                  <th className="p-3.5">Penanggung Jawab</th>
                  <th className="p-3.5">Lampiran Arsip</th>
                  <th className="p-3.5 text-center">Aksi Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold font-sans text-slate-600">
                {filteredDokumen.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 font-mono text-slate-400">{doc.tanggal}</td>
                    <td className="p-3.5">
                      <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold ${
                        doc.kategori === "SURAT_MASUK" ? "bg-blue-50 text-blue-800 border border-blue-100" :
                        doc.kategori === "SURAT_KELUAR" ? "bg-indigo-50 text-indigo-800 border border-indigo-100" :
                        "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}>
                        {doc.kategori.replace("_", " ")}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-slate-800">{doc.noDokumen}</td>
                    <td className="p-3.5 text-slate-900 font-bold max-w-sm truncate">{doc.perihal}</td>
                    <td className="p-3.5 uppercase font-mono text-[10px] text-emerald-800">{doc.unitUsahaId}</td>
                    <td className="p-3.5 text-slate-500 font-normal">{doc.penanggungJawab}</td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap gap-1">
                        {doc.lampiran.map((name, i) => (
                          <div key={i} className="flex items-center gap-1 text-[9px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100/30">
                            <Paperclip size={10} /> {name.length > 15 ? name.substring(0, 12) + "..." : name}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        onClick={() => alert(`Simulasi Download Berkas: ${doc.lampiran.join(", ")}`)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-sans text-[10px] px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1 mx-auto"
                      >
                        <Download size={12} /> Unduh Berkas
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Planning & Budgeting RAB vs Real realization comparative sheet */}
      {activeSubTab === "rab" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 text-center font-display font-bold text-slate-800">
            <h3>Papan Komparasi Anggaran vs Realisasi (RAB Control Panel)</h3>
            <p className="text-[11px] text-slate-400 font-normal font-sans mt-0.5">Tahun Anggaran Berjalan 2026 (Rupiah)</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Scope Unit</th>
                  <th className="p-3.5">Kategori Anggaran</th>
                  <th className="p-3.5 text-right">Pagu Pagu RAB</th>
                  <th className="p-3.5 text-right">Penyerapan Realisasi</th>
                  <th className="p-3.5 text-right">Sisa Anggaran</th>
                  <th className="p-3.5 text-center">Persentase Penyerapan</th>
                  <th className="p-3.5 text-center">Status Audit RAB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold font-sans text-slate-600">
                {rabComparison.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 uppercase font-mono text-[10px] text-emerald-800">{r.unitUsahaId}</td>
                    <td className="p-3.5 text-slate-800 font-bold">{r.kategori}</td>
                    <td className="p-3.5 text-right font-mono text-slate-900 font-bold">Rp {r.anggaran.toLocaleString("id-ID")}</td>
                    <td className="p-3.5 text-right font-mono text-rose-600">Rp {r.realisasi.toLocaleString("id-ID")}</td>
                    <td className={`p-3.5 text-right font-mono font-bold ${r.sisa >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                      {r.sisa < 0 ? "-" : ""}Rp {Math.abs(r.sisa).toLocaleString("id-ID")}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-2 max-w-xs mx-auto">
                        <div className="w-24 bg-slate-100 h-2 rounded-full overflow-hidden shrink-0">
                          <div className={`h-full rounded-full ${r.persentase >= 100 ? "bg-rose-500" : r.persentase >= 80 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${Math.min(100, r.persentase)}%` }}></div>
                        </div>
                        <span className="font-mono text-[10px] font-bold text-slate-800">{r.persentase.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold border ${r.alertColor}`}>
                        {r.alertLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DOCUMENT ARSIP REGISTRATION MODAL */}
      {isDocModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">Registrasi Arsip Dokumen Desa</h4>
              <button onClick={() => setIsDocModalOpen(false)} className="text-slate-400 hover:text-white font-mono text-xs">&times; Tutup</button>
            </div>
            <form onSubmit={handleSaveDoc} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Jenis Klasifikasi</label>
                  <select
                    value={docForm.kategori}
                    onChange={(e) => setDocForm({ ...docForm, kategori: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="SURAT_MASUK">SURAT MASUK</option>
                    <option value="SURAT_KELUAR">SURAT KELUAR</option>
                    <option value="BERITA_ACARA">BERITA ACARA (BA)</option>
                    <option value="LPJ">LPJ PERTANGGUNGJAWABAN</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-bold">Scope Unit Usaha</label>
                  <select
                    value={docForm.unitUsahaId}
                    onChange={(e) => setDocForm({ ...docForm, unitUsahaId: e.target.value })}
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
                  <label className="block mb-1 font-bold">Nomor Resmi Dokumen</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 012/GM-DESA/VII/2026"
                    value={docForm.noDokumen}
                    onChange={(e) => setDocForm({ ...docForm, noDokumen: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Penanggung Jawab (Pj)</label>
                  <input
                    type="text"
                    required
                    value={docForm.penanggungJawab}
                    onChange={(e) => setDocForm({ ...docForm, penanggungJawab: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Perihal / Ringkasan Agenda</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Surat permohonan restock pupuk bersubsidi urea"
                  value={docForm.perihal}
                  onChange={(e) => setDocForm({ ...docForm, perihal: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              {/* SIMULATED MULTIPLE ARSIP FILE UPLOADER */}
              <div className="bg-slate-50 p-3.5 rounded border border-slate-200">
                <label className="block mb-1 font-bold text-slate-600 flex items-center gap-1">
                  <Upload size={14} /> Unggah Berkas Fisik (Bisa banyak file sekaligus)
                </label>
                <p className="text-[10px] text-slate-400 mb-2">Mendukung format PNG, JPG, PDF, XLSX, DOCX.</p>
                <input
                  type="file"
                  multiple
                  onChange={handleDocFiles}
                  className="block w-full text-xs text-slate-500 file:mr-3 file:py-1 file:px-2.5 file:rounded file:border-0 file:text-[10px] file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                />
                {attachedFiles.length > 0 && (
                  <div className="mt-2.5 space-y-1">
                    <p className="text-[10px] text-slate-500 font-bold">Arsip File Terpilih ({attachedFiles.length}):</p>
                    {attachedFiles.map((name, fIdx) => (
                      <div key={fIdx} className="flex items-center gap-1.5 text-[10px] text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-100">
                        <Paperclip size={10} /> {name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 font-bold">
                <button
                  type="button"
                  onClick={() => setIsDocModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded"
                >
                  Arsip Dokumen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RAB ANGGERAN MODAL */}
      {isRabModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">Pagu Anggaran RAB Baru</h4>
              <button onClick={() => setIsRabModalOpen(false)} className="text-slate-400 hover:text-white font-mono text-xs">&times; Tutup</button>
            </div>
            <form onSubmit={handleSaveRab} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Unit Usaha Target</label>
                  <select
                    value={rabForm.unitUsahaId}
                    onChange={(e) => setRabForm({ ...rabForm, unitUsahaId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="toko">Unit Toko Sembako</option>
                    <option value="air">Unit Air Bersih</option>
                    <option value="sp">Unit Simpan Pinjam</option>
                    <option value="wisata">Unit Jasa Wisata</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-bold">Tahun Buku</label>
                  <input
                    type="number"
                    required
                    value={rabForm.tahun}
                    onChange={(e) => setRabForm({ ...rabForm, tahun: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Klasifikasi Anggaran</label>
                  <select
                    value={rabForm.kategori}
                    onChange={(e) => setRabForm({ ...rabForm, kategori: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="OPERASIONAL">OPERASIONAL & ATK</option>
                    <option value="GAJI">GAJI & OPERATOR</option>
                    <option value="HPP">HPP & KULAKAN BARANG</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-bold">Pagu Nominal (Rupiah)</label>
                  <input
                    type="number"
                    required
                    value={rabForm.anggaran}
                    onChange={(e) => setRabForm({ ...rabForm, anggaran: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 font-bold">
                <button
                  type="button"
                  onClick={() => setIsRabModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded"
                >
                  Sahkan RAB
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export const INITIAL_USERS: any[] = [
  { id: "u_1", username: "ikhwan_admin", nama: "Ikhwan Rosyid", role: "ADMIN", unitUsahaId: "all" },
  { id: "u_2", username: "wisnu_pengurus", nama: "Drs. Wisnu Broto", role: "PENGURUS", unitUsahaId: "all" },
  { id: "u_3", username: "sukardi_auditor", nama: "Sukardi, S.E. (Auditor Desa)", role: "AUDITOR", unitUsahaId: "all" },
  { id: "u_4", username: "budi_toko", nama: "Budi Santoso", role: "KEPALA_UNIT", unitUsahaId: "toko" }
];
