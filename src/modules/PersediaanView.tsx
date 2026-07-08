/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { ERPDatabase, dbService } from "../utils/db";
import { BarangInventory, InventoryLog, Role } from "../types";
import {
  Package,
  AlertOctagon,
  RefreshCw,
  Search,
  Plus,
  ArrowRightLeft,
  Settings,
  ShieldAlert,
  ClipboardList,
  CheckCircle,
  FileSpreadsheet
} from "lucide-react";

interface PersediaanProps {
  db: ERPDatabase;
  setDb: (db: ERPDatabase) => void;
  selectedUnit: string;
  userRole: Role;
}

export default function PersediaanView({
  db,
  setDb,
  selectedUnit,
  userRole
}: PersediaanProps) {
  const [activeSubTab, setActiveSubTab] = useState<"daftar" | "kartustok" | "opname">("daftar");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBarangId, setSelectedBarangId] = useState<string>("inv_001");

  // State forms & modals
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BarangInventory | null>(null);
  const [itemForm, setItemForm] = useState({
    sku: "",
    nama: "",
    kategori: "PUPUK",
    stok: 100,
    stokMin: 10,
    hargaBeli: 120000,
    hargaJual: 140000,
    gudang: "Gudang Utama Desa"
  });

  const [isOpnameModalOpen, setIsOpnameModalOpen] = useState(false);
  const [opnameForm, setOpnameForm] = useState({
    barangId: "inv_001",
    stokFisik: 48,
    keterangan: "Suhu lembab di sudut gudang menyebabkan karung rusak"
  });

  const canModify = useMemo(() => {
    return userRole === Role.ADMIN || userRole === Role.PENGURUS || (userRole === Role.KEPALA_UNIT && selectedUnit === "toko");
  }, [userRole, selectedUnit]);

  // Filters
  const filteredInventory = useMemo(() => {
    return db.inventory.filter((item) => {
      const matchesSearch =
        item.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.kategori.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [db.inventory, searchQuery]);

  // Low Stock Items Selector
  const lowStockItems = useMemo(() => {
    return db.inventory.filter((item) => item.stok <= item.stokMin);
  }, [db.inventory]);

  // 1. Save / Edit Item
  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      alert("🔐 Hak Akses Terbatas untuk mengelola Persediaan.");
      return;
    }

    if (editingItem) {
      const updated = db.inventory.map((item) =>
        item.id === editingItem.id
          ? {
              ...item,
              nama: itemForm.nama,
              kategori: itemForm.kategori,
              stokMin: Number(itemForm.stokMin),
              hargaBeli: Number(itemForm.hargaBeli),
              hargaJual: Number(itemForm.hargaJual),
              gudang: itemForm.gudang
            }
          : item
      );
      const newDb = { ...db, inventory: updated };
      setDb(newDb);
      dbService.saveDatabase(newDb);
      dbService.logActivity("Ikhwan Rosyid", userRole, `Mengubah metadata barang SKU: ${itemForm.sku}`, "Inventory");
    } else {
      const isSkuExist = db.inventory.some((i) => i.sku.toUpperCase() === itemForm.sku.toUpperCase());
      if (isSkuExist) {
        alert("Kode SKU sudah terdaftar.");
        return;
      }
      const newItem: BarangInventory = {
        id: `inv_${Date.now()}`,
        sku: itemForm.sku.toUpperCase(),
        nama: itemForm.nama,
        kategori: itemForm.kategori,
        stok: Number(itemForm.stok),
        stokMin: Number(itemForm.stokMin),
        hargaBeli: Number(itemForm.hargaBeli),
        hargaJual: Number(itemForm.hargaJual),
        gudang: itemForm.gudang
      };

      // Add Stock-in log
      const initialLog: InventoryLog = {
        id: `log_${Date.now()}`,
        barangId: newItem.id,
        tanggal: "2026-07-08",
        tipe: "IN",
        jumlah: newItem.stok,
        keterangan: "Inisialisasi Stok Awal Barang Masuk",
        operator: "Ikhwan Rosyid"
      };

      const newDb = {
        ...db,
        inventory: [...db.inventory, newItem],
        inventoryLog: [initialLog, ...db.inventoryLog]
      };
      setDb(newDb);
      dbService.saveDatabase(newDb);
      dbService.logActivity("Ikhwan Rosyid", userRole, `Menambah Barang Dagang Baru: ${itemForm.nama}`, "Inventory");
    }
    setIsItemModalOpen(false);
    setEditingItem(null);
  };

  // 2. Perform Stock Opname Adjustment
  const handleSaveOpname = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      alert("🔐 Hak Akses Terbatas untuk penyesuaian stock opname.");
      return;
    }

    const targetBarang = db.inventory.find((i) => i.id === opnameForm.barangId);
    if (!targetBarang) return;

    const selisih = opnameForm.stokFisik - targetBarang.stok;
    const todayStr = "2026-07-08";

    // Adjust stock log
    const logType = selisih >= 0 ? "IN" : "OUT";
    const opnameLog: InventoryLog = {
      id: `log_${Date.now()}`,
      barangId: targetBarang.id,
      tanggal: todayStr,
      tipe: logType as any,
      jumlah: Math.abs(selisih),
      keterangan: `Penyesuaian Stock Opname Fisik: ${opnameForm.keterangan}. Selisih: ${selisih}`,
      operator: "Ikhwan Rosyid"
    };

    const updatedInventory = db.inventory.map((item) =>
      item.id === targetBarang.id ? { ...item, stok: opnameForm.stokFisik } : item
    );

    // Dynamic double entry posting for variance (loss / gain)
    const journalId = `jr_opn_${Date.now()}`;
    const jrNo = `JR-OPN-${Math.floor(100 + Math.random() * 900)}`;

    let journalDebit: any;
    let journalKredit: any;

    if (selisih < 0) {
      // Stock loss (Beban Penurunan Nilai Persediaan)
      journalDebit = {
        id: `${journalId}_db`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: "STOCK-OPNAME",
        keterangan: `Selisih Kurang Opname ${targetBarang.nama}`,
        unitUsahaId: "toko",
        coaCode: "51501", // Beban umum
        debet: Math.abs(selisih) * targetBarang.hargaBeli,
        kredit: 0,
        posted: true
      };
      // Credit: Persediaan Barang Dagang
      journalKredit = {
        id: `${journalId}_kr`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: "STOCK-OPNAME",
        keterangan: `Selisih Kurang Opname ${targetBarang.nama}`,
        unitUsahaId: "toko",
        coaCode: "11401", // Persediaan barang
        debet: 0,
        kredit: Math.abs(selisih) * targetBarang.hargaBeli,
        posted: true
      };
    } else {
      // Stock gain
      journalDebit = {
        id: `${journalId}_db`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: "STOCK-OPNAME",
        keterangan: `Selisih Lebih Opname ${targetBarang.nama}`,
        unitUsahaId: "toko",
        coaCode: "11401",
        debet: Math.abs(selisih) * targetBarang.hargaBeli,
        kredit: 0,
        posted: true
      };
      journalKredit = {
        id: `${journalId}_kr`,
        tanggal: todayStr,
        noBukti: jrNo,
        referensi: "STOCK-OPNAME",
        keterangan: `Selisih Lebih Opname ${targetBarang.nama}`,
        unitUsahaId: "toko",
        coaCode: "41101", // Pendapatan
        debet: 0,
        kredit: Math.abs(selisih) * targetBarang.hargaBeli,
        posted: true
      };
    }

    const newDb: ERPDatabase = {
      ...db,
      inventory: updatedInventory,
      inventoryLog: [opnameLog, ...db.inventoryLog],
      jurnal: [...db.jurnal, journalDebit, journalKredit]
    };

    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity("Ikhwan Rosyid", userRole, `Stock opname SKU: ${targetBarang.sku}. Hasil fisik: ${opnameForm.stokFisik}`, "Inventory");

    setIsOpnameModalOpen(false);
  };

  return (
    <div className="space-y-6 fade-in p-1">
      {/* Scope Block alerts */}
      {selectedUnit !== "all" && selectedUnit !== "toko" && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl flex items-start gap-3 text-xs">
          <AlertOctagon size={16} className="shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-bold">Informasi Gudang Terisolasi</p>
            <p className="font-medium">Unit Usaha yang Anda pilih ({selectedUnit.toUpperCase()}) tidak mengoperasikan persediaan barang dagang langsung. Modul ini terikat sepenuhnya pada <strong>Unit Toko Sembako & Sarana Tani Desa Giri Makmur</strong>.</p>
          </div>
        </div>
      )}

      {/* Sub tabs controllers */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto no-print">
        <button
          onClick={() => setActiveSubTab("daftar")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "daftar" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Package size={15} /> Daftar Persediaan Sembako & Tani
        </button>
        <button
          onClick={() => setActiveSubTab("kartustok")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "kartustok" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <ClipboardList size={15} /> Histori Kartu Stok
        </button>
        <button
          onClick={() => setActiveSubTab("opname")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "opname" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <RefreshCw size={15} /> Stock Opname Fisik
        </button>
      </div>

      {/* Low Stock Banner alerts */}
      {lowStockItems.length > 0 && activeSubTab === "daftar" && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-3.5 text-xs">
          <AlertOctagon size={18} className="text-rose-600 shrink-0 mt-0.5 animate-pulse" />
          <div className="space-y-1">
            <h5 className="font-bold text-rose-900">🚨 Peringatan Limit Stok Minimum Terlampaui ({lowStockItems.length} Barang)</h5>
            <p className="text-rose-800 leading-normal">
              Item berikut berada di bawah ambang batas minimum dan memerlukan Purchase Order (PO) segera ke supplier: {" "}
              {lowStockItems.map((i) => (
                <strong key={i.id} className="font-extrabold font-mono bg-rose-100 text-rose-900 px-1.5 py-0.5 rounded border border-rose-200 mx-1">
                  {i.nama} ({i.stok} pcs)
                </strong>
              ))}
            </p>
          </div>
        </div>
      )}

      {/* Action panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm no-print">
        <div className="relative flex-1 max-w-sm">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search size={14} />
          </span>
          <input
            type="text"
            placeholder="Cari SKU atau nama barang..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full pl-9 p-2.5"
          />
        </div>

        <div className="flex gap-2">
          {activeSubTab === "daftar" && (
            <button
              onClick={() => {
                if (!canModify) {
                  alert("🔐 Role Anda tidak memiliki wewenang menambah barang.");
                  return;
                }
                setEditingItem(null);
                setItemForm({ sku: "", nama: "", kategori: "PUPUK", stok: 100, stokMin: 15, hargaBeli: 80000, hargaJual: 95000, gudang: "Gudang Utama Desa" });
                setIsItemModalOpen(true);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md shrink-0"
            >
              <Plus size={14} /> Tambah Item SKU
            </button>
          )}

          {activeSubTab === "opname" && (
            <button
              onClick={() => {
                if (!canModify) {
                  alert("🔐 Role Anda tidak memiliki wewenang opname.");
                  return;
                }
                setIsOpnameModalOpen(true);
              }}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md shrink-0"
            >
              <RefreshCw size={14} /> Input Opname Baru
            </button>
          )}
        </div>
      </div>

      {/* SUB-TAB RENDERS */}

      {/* Tab 1: SKU List */}
      {activeSubTab === "daftar" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Kode SKU</th>
                  <th className="p-3.5">Nama Item</th>
                  <th className="p-3.5">Kategori</th>
                  <th className="p-3.5 text-right">Stok Komputer</th>
                  <th className="p-3.5 text-right">Stok Minimum</th>
                  <th className="p-3.5 text-right">Harga Beli</th>
                  <th className="p-3.5 text-right">Harga Jual</th>
                  <th className="p-3.5">Penempatan Rak</th>
                  <th className="p-3.5 text-center">Status Limit</th>
                  <th className="p-3.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold font-sans text-slate-600">
                {filteredInventory.map((item) => {
                  const isLow = item.stok <= item.stokMin;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3.5 font-mono font-bold text-slate-900">{item.sku}</td>
                      <td className="p-3.5 text-slate-800">{item.nama}</td>
                      <td className="p-3.5">
                        <span className="bg-slate-100 text-slate-700 text-[9px] font-mono px-2 py-0.5 rounded-full font-bold">
                          {item.kategori}
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-slate-900">{item.stok} pcs</td>
                      <td className="p-3.5 text-right font-mono text-slate-400">{item.stokMin} pcs</td>
                      <td className="p-3.5 text-right font-mono">Rp {item.hargaBeli.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 text-right font-mono text-emerald-700">Rp {item.hargaJual.toLocaleString("id-ID")}</td>
                      <td className="p-3.5 font-mono text-slate-500">{item.gudang}</td>
                      <td className="p-3.5 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold ${
                          isLow ? "bg-rose-50 text-rose-800 border border-rose-200" : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        }`}>
                          {isLow ? "CRITICAL LOW" : "AMAN"}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        {canModify && (
                          <button
                            onClick={() => {
                              setEditingItem(item);
                              setItemForm({
                                sku: item.sku,
                                nama: item.nama,
                                kategori: item.kategori,
                                stok: item.stok,
                                stokMin: item.stokMin,
                                hargaBeli: item.hargaBeli,
                                hargaJual: item.hargaJual,
                                gudang: item.gudang
                              });
                              setIsItemModalOpen(true);
                            }}
                            className="bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 px-2 py-1 rounded font-bold border"
                          >
                            Edit
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Kartu Stok */}
      {activeSubTab === "kartustok" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 h-fit">
            <h4 className="font-display font-bold text-xs text-slate-800 border-b border-slate-100 pb-2">
              Pilih SKU Barang
            </h4>
            <div className="space-y-1">
              {db.inventory.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedBarangId(item.id)}
                  className={`w-full text-left p-2.5 rounded text-xs transition-all flex justify-between items-center ${
                    selectedBarangId === item.id ? "bg-slate-900 text-white font-bold" : "hover:bg-slate-100 text-slate-700"
                  }`}
                >
                  <span className="truncate">{item.nama}</span>
                  <span className="font-mono text-[10px] ml-2 shrink-0">{item.sku}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden lg:col-span-2">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h4 className="font-display font-bold text-xs text-slate-800">
                Aliran Log Kartu Stok: {db.inventory.find(i => i.id === selectedBarangId)?.nama}
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[10px] font-bold font-mono uppercase tracking-wider">
                    <th className="p-3">Tanggal</th>
                    <th className="p-3">Jenis Aliran</th>
                    <th className="p-3 text-right">Qty</th>
                    <th className="p-3">Keterangan</th>
                    <th className="p-3">Operator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-600 font-mono">
                  {db.inventoryLog.filter(l => l.barangId === selectedBarangId).map((log) => {
                    const isIn = log.tipe === "IN";
                    return (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="p-3 text-slate-400">{log.tanggal}</td>
                        <td className="p-3">
                          <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold ${
                            isIn ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-rose-50 text-rose-800 border border-rose-200"
                          }`}>
                            {isIn ? "PERS. MASUK (+)" : "PERS. KELUAR (-)"}
                          </span>
                        </td>
                        <td className={`p-3 text-right font-bold ${isIn ? "text-emerald-700" : "text-rose-600"}`}>
                          {isIn ? "+" : "-"}{log.jumlah} pcs
                        </td>
                        <td className="p-3 text-slate-600 font-sans">{log.keterangan}</td>
                        <td className="p-3 text-slate-500 font-sans">{log.operator}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Stock Opname history list */}
      {activeSubTab === "opname" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 font-display font-bold text-xs text-slate-800">
            Penyesuaian Fisik Gudang & Selisih Opname Terbaru
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[10px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Tanggal</th>
                  <th className="p-3.5">Item Barang</th>
                  <th className="p-3.5">ID SKU</th>
                  <th className="p-3.5 text-right">Varian Selisih Qty</th>
                  <th className="p-3.5">Penyebab Selisih Fisik</th>
                  <th className="p-3.5">Operator Audit</th>
                  <th className="p-3.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-600 font-mono">
                {db.inventoryLog.filter(l => l.keterangan.toLowerCase().includes("opname")).map((log) => {
                  const item = db.inventory.find(i => i.id === log.barangId);
                  return (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="p-3.5 text-slate-400">{log.tanggal}</td>
                      <td className="p-3.5 font-sans font-bold text-slate-800">{item?.nama || "Unknown"}</td>
                      <td className="p-3.5">{item?.sku || "-"}</td>
                      <td className="p-3.5 text-right font-bold text-rose-600">
                        {log.jumlah} pcs
                      </td>
                      <td className="p-3.5 text-slate-600 font-sans max-w-md truncate">{log.keterangan}</td>
                      <td className="p-3.5 font-sans text-slate-500">{log.operator}</td>
                      <td className="p-3.5 text-center">
                        <span className="bg-emerald-50 text-emerald-800 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold">
                          TERSTABILISASI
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

      {/* SKU ITEM MODAL */}
      {isItemModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">
                {editingItem ? "Ubah Metadata SKU Barang" : "Registrasi SKU Barang Baru"}
              </h4>
              <button onClick={() => setIsItemModalOpen(false)} className="text-slate-400 hover:text-white font-mono text-xs">&times; Tutup</button>
            </div>
            <form onSubmit={handleSaveItem} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Kode SKU Barang</label>
                  <input
                    type="text"
                    disabled={!!editingItem}
                    required
                    placeholder="Contoh: PLK-001"
                    value={itemForm.sku}
                    onChange={(e) => setItemForm({ ...itemForm, sku: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Kategori Sembako/Tani</label>
                  <select
                    value={itemForm.kategori}
                    onChange={(e) => setItemForm({ ...itemForm, kategori: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="PUPUK">PUPUK & PERTANIAN</option>
                    <option value="BERAS">BERAS & KARBOHIDRAT</option>
                    <option value="SEMBAKO">MINYAK & SEMBAKO</option>
                    <option value="GAS">GAS LPG & BAHAN BAKAR</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Nama Komersial Barang</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pupuk Urea Bersubsidi 50kg"
                  value={itemForm.nama}
                  onChange={(e) => setItemForm({ ...itemForm, nama: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Stok Awal Masuk</label>
                  <input
                    type="number"
                    disabled={!!editingItem}
                    required
                    value={itemForm.stok}
                    onChange={(e) => setItemForm({ ...itemForm, stok: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Batas Stok Minimum</label>
                  <input
                    type="number"
                    required
                    value={itemForm.stokMin}
                    onChange={(e) => setItemForm({ ...itemForm, stokMin: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Harga Kulakan Beli (IDR)</label>
                  <input
                    type="number"
                    required
                    value={itemForm.hargaBeli}
                    onChange={(e) => setItemForm({ ...itemForm, hargaBeli: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Harga Jual Konsumen (IDR)</label>
                  <input
                    type="number"
                    required
                    value={itemForm.hargaJual}
                    onChange={(e) => setItemForm({ ...itemForm, hargaJual: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Lokasi Rak / Gudang</label>
                <input
                  type="text"
                  required
                  placeholder="Gudang Sektor A Rak 4"
                  value={itemForm.gudang}
                  onChange={(e) => setItemForm({ ...itemForm, gudang: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsItemModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded font-bold"
                >
                  Simpan SKU
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OPNAME MODAL */}
      {isOpnameModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">Penyesuaian Hasil Audit Fisik Gudang</h4>
              <button onClick={() => setIsOpnameModalOpen(false)} className="text-slate-400 hover:text-white font-mono text-xs">&times; Tutup</button>
            </div>
            <form onSubmit={handleSaveOpname} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block mb-1 font-bold">Pilih Item Diaudit</label>
                <select
                  value={opnameForm.barangId}
                  onChange={(e) => setOpnameForm({ ...opnameForm, barangId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                >
                  {db.inventory.map((item) => (
                    <option key={item.id} value={item.id}>{item.nama} [Computer Qty: {item.stok} pcs]</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 font-bold">Stok Fisik Sebenarnya (Audit)</label>
                <input
                  type="number"
                  required
                  value={opnameForm.stokFisik}
                  onChange={(e) => setOpnameForm({ ...opnameForm, stokFisik: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block mb-1 font-bold">Keterangan / Berita Acara Selisih</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Contoh: Pecah 2 botol saat pemindahan palet"
                  value={opnameForm.keterangan}
                  onChange={(e) => setOpnameForm({ ...opnameForm, keterangan: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500 font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsOpnameModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded font-bold"
                >
                  Simpan Stock Opname
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
