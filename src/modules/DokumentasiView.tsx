/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { ERPDatabase, dbService } from "../utils/db";
import { DokumentasiKegiatan, Role } from "../types";
import {
  Camera,
  Upload,
  Calendar,
  MapPin,
  User,
  Plus,
  Trash2,
  Image as ImageIcon
} from "lucide-react";

interface DokumentasiProps {
  db: ERPDatabase;
  setDb: (db: ERPDatabase) => void;
  selectedUnit: string;
  userRole: Role;
}

export default function DokumentasiView({
  db,
  setDb,
  selectedUnit,
  userRole
}: DokumentasiProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [newActivity, setNewActivity] = useState({
    judul: "",
    lokasi: "Balai Desa Giri Makmur",
    tanggal: "2026-07-08",
    kategori: "OPERASIONAL" as const,
    deskripsi: "Pengecekan kualitas air dan meteran pipa utama oleh tim Pamsimas",
    penanggungJawab: "Siti Rahayu",
    unitUsahaId: "air",
    photos: [] as string[]
  });

  const canModify = useMemo(() => {
    return userRole === Role.ADMIN || userRole === Role.PENGURUS;
  }, [userRole]);

  const filteredDokumentasi = useMemo(() => {
    if (selectedUnit === "all") return db.dokumentasi;
    return db.dokumentasi.filter((d) => d.unitUsahaId === selectedUnit);
  }, [db.dokumentasi, selectedUnit]);

  // Drag & drop file simulation handler
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files) {
      const names = Array.from(e.dataTransfer.files).map((f) => f.name);
      setNewActivity((prev) => ({ ...prev, photos: [...prev.photos, ...names] }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const names = Array.from(e.target.files).map((f) => f.name);
      setNewActivity((prev) => ({ ...prev, photos: [...prev.photos, ...names] }));
    }
  };

  const handleSaveActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      alert("🔐 Hak Akses Terbatas untuk mengunggah dokumentasi.");
      return;
    }

    const newDoc: DokumentasiKegiatan = {
      id: `img_${Date.now()}`,
      judul: newActivity.judul,
      lokasi: newActivity.lokasi,
      tanggal: newActivity.tanggal,
      kategori: newActivity.kategori,
      deskripsi: newActivity.deskripsi,
      penanggungJawab: newActivity.penanggungJawab,
      unitUsahaId: newActivity.unitUsahaId,
      albumFoto: newActivity.photos.length > 0 ? newActivity.photos : ["dokumentasi_baru.png"]
    };

    const newDb = { ...db, dokumentasi: [newDoc, ...db.dokumentasi] };
    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity(
      "Ikhwan Rosyid",
      userRole,
      `Dokumentasi - Mengunggah kegiatan: ${newActivity.judul}`,
      "Dokumentasi"
    );

    setIsModalOpen(false);
    setNewActivity({
      judul: "",
      lokasi: "Balai Desa Giri Makmur",
      tanggal: "2026-07-08",
      kategori: "OPERASIONAL",
      deskripsi: "Pengecekan kualitas air dan meteran pipa utama oleh tim Pamsimas",
      penanggungJawab: "Siti Rahayu",
      unitUsahaId: "air",
      photos: []
    });
    alert("🎉 Dokumentasi foto kegiatan berhasil tersimpan dalam Arsip Desa!");
  };

  return (
    <div className="space-y-6 fade-in p-1">
      <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm no-print">
        <div>
          <h3 className="font-display font-bold text-xs text-slate-800">Album Galeri Kegiatan BUMDes</h3>
          <p className="text-[10px] text-slate-500 font-sans mt-0.5">Dokumentasi fisik pekerjaan, rapat pertanggungjawaban, dan kemajuan pembangunan desa.</p>
        </div>

        {canModify && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md shrink-0 cursor-pointer"
          >
            <Plus size={14} /> Unggah Foto Kegiatan
          </button>
        )}
      </div>

      {/* Grid gallery display card cells */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDokumentasi.map((act) => (
          <div key={act.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
            <div>
              {/* Photo placeholder with fine visual background pattern */}
              <div className="h-44 bg-slate-900 flex flex-col items-center justify-center relative group overflow-hidden border-b border-slate-100">
                <ImageIcon size={32} className="text-slate-700 group-hover:scale-110 transition-transform duration-300" />
                <span className="text-[10px] text-slate-500 font-mono mt-1 font-bold">ALBUM: {act.albumFoto.join(", ")}</span>

                <span className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-sm text-white font-mono text-[9px] px-2.5 py-0.5 rounded-full font-bold uppercase">
                  {act.kategori}
                </span>
              </div>

              <div className="p-4 space-y-2.5">
                <h4 className="font-display font-bold text-xs text-slate-900 leading-normal">{act.judul}</h4>
                <p className="text-[11px] text-slate-500 font-normal leading-relaxed">{act.deskripsi}</p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 grid grid-cols-2 gap-2 text-[10px] font-semibold text-slate-500 font-mono">
              <div className="flex items-center gap-1">
                <Calendar size={11} /> {act.tanggal}
              </div>
              <div className="flex items-center gap-1">
                <MapPin size={11} /> {act.lokasi}
              </div>
              <div className="col-span-2 flex items-center gap-1 truncate">
                <User size={11} /> Pj: {act.penanggungJawab} ({act.unitUsahaId.toUpperCase()})
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* MODAL UPLOAD */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">Unggah Foto Dokumentasi Baru</h4>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white font-mono text-xs">&times; Tutup</button>
            </div>
            <form onSubmit={handleSaveActivity} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block mb-1 font-bold">Judul Kegiatan</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Rapat Koordinasi dengan BPD Desa"
                  value={newActivity.judul}
                  onChange={(e) => setNewActivity({ ...newActivity, judul: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Kategori</label>
                  <select
                    value={newActivity.kategori}
                    onChange={(e) => setNewActivity({ ...newActivity, kategori: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="RAPAT">RAPAT / KOORDINASI</option>
                    <option value="PELATIHAN">PELATIHAN STAF</option>
                    <option value="PEMBANGUNAN">PEMBANGUNAN FISIK</option>
                    <option value="OPERASIONAL">KEGIATAN OPERASIONAL</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-bold">Unit Pelaksana</label>
                  <select
                    value={newActivity.unitUsahaId}
                    onChange={(e) => setNewActivity({ ...newActivity, unitUsahaId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="all">Pusat BUMDes</option>
                    <option value="toko">Unit Toko Sembako</option>
                    <option value="air">Unit Air Bersih</option>
                    <option value="sp">Unit Simpan Pinjam</option>
                    <option value="wisata">Unit Jasa Wisata</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Tanggal Kegiatan</label>
                  <input
                    type="date"
                    required
                    value={newActivity.tanggal}
                    onChange={(e) => setNewActivity({ ...newActivity, tanggal: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Penanggung Jawab</label>
                  <input
                    type="text"
                    required
                    value={newActivity.penanggungJawab}
                    onChange={(e) => setNewActivity({ ...newActivity, penanggungJawab: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Lokasi Fisik</label>
                <input
                  type="text"
                  required
                  value={newActivity.lokasi}
                  onChange={(e) => setNewActivity({ ...newActivity, lokasi: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2"
                />
              </div>

              <div>
                <label className="block mb-1 font-bold">Deskripsi Kronologi Singkat</label>
                <textarea
                  rows={2}
                  required
                  value={newActivity.deskripsi}
                  onChange={(e) => setNewActivity({ ...newActivity, deskripsi: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-sans"
                />
              </div>

              {/* DRAG AND DROP SIMULATOR */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed p-4 rounded-lg text-center cursor-pointer transition-all ${
                  dragOver ? "border-emerald-500 bg-emerald-50/55" : "border-slate-300 bg-slate-50 hover:bg-slate-100"
                }`}
              >
                <input
                  type="file"
                  id="gallery-input"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label htmlFor="gallery-input" className="cursor-pointer space-y-1 block">
                  <Upload className="mx-auto text-slate-400" size={20} />
                  <p className="font-bold text-slate-700">Tarik & lepas foto ke sini</p>
                  <p className="text-[10px] text-slate-400 font-normal">atau klik untuk memilih dari komputer</p>
                </label>

                {newActivity.photos.length > 0 && (
                  <div className="mt-3 text-left space-y-1 border-t pt-2 border-slate-200">
                    <p className="text-[10px] font-bold text-slate-500">Berkas Terunggah ({newActivity.photos.length}):</p>
                    {newActivity.photos.map((name, i) => (
                      <p key={i} className="text-[9px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded truncate">
                        ✓ {name}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 font-bold">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded"
                >
                  Simpan Dokumentasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
