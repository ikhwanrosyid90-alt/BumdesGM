/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { ERPDatabase, dbService, INITIAL_USERS } from "../utils/db";
import { CoaAccount, UnitUsaha, Pegawai, Pengguna, Role } from "../types";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  FolderOpen,
  UserCheck,
  Building,
  Key,
  ShieldAlert,
  Download,
  CheckCircle,
  XCircle
} from "lucide-react";

interface MasterDataViewProps {
  db: ERPDatabase;
  setDb: (db: ERPDatabase) => void;
  selectedUnit: string;
  userRole: Role;
}

export default function MasterDataView({
  db,
  setDb,
  selectedUnit,
  userRole
}: MasterDataViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<"coa" | "unit" | "pegawai" | "user">("coa");
  const [searchQuery, setSearchQuery] = useState("");
  const [coaFilterType, setCoaFilterType] = useState<string>("ALL");

  // State modals & forms
  const [isCoaModalOpen, setIsCoaModalOpen] = useState(false);
  const [editingCoa, setEditingCoa] = useState<CoaAccount | null>(null);
  const [coaForm, setCoaForm] = useState({
    code: "",
    name: "",
    level: 5,
    parentCode: "11110",
    type: "ASET" as any,
    normalBalance: "DEBET" as any,
    initialBalance: 0
  });

  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<UnitUsaha | null>(null);
  const [unitForm, setUnitForm] = useState({
    id: "",
    nama: "",
    kode: "",
    deskripsi: "",
    pj: ""
  });

  const [isPegawaiModalOpen, setIsPegawaiModalOpen] = useState(false);
  const [editingPegawai, setEditingPegawai] = useState<Pegawai | null>(null);
  const [pegForm, setPegForm] = useState({
    id: "",
    nama: "",
    jabatan: "",
    gajiPokok: 2500000,
    tunjangan: 500000,
    potongan: 100000,
    unitUsahaId: "toko",
    rekening: ""
  });

  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Pengguna | null>(null);
  const [userForm, setUserForm] = useState({
    id: "",
    username: "",
    nama: "",
    role: Role.KEPALA_UNIT,
    unitUsahaId: "toko",
    aktif: true
  });

  const [accessSettings, setAccessSettings] = useState(() => {
    const saved = localStorage.getItem("BUMDES_ACCESS_SETTINGS");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // Fallback
      }
    }
    return {
      strictScopeIsolation: true,
      requireDualAuthBudget: false,
      restrictJournalAdjustment: true,
      allowAuditorCsvDownload: true,
      autoLogAuditTrail: true
    };
  });

  const saveAccessSettings = (newSettings: typeof accessSettings) => {
    setAccessSettings(newSettings);
    localStorage.setItem("BUMDES_ACCESS_SETTINGS", JSON.stringify(newSettings));
    dbService.logActivity("Ikhwan Rosyid", userRole, "Memperbarui parameter keamanan & hak akses", "Sistem Akses");
  };

  // Guard Helper for Role Based Access Control
  const canModify = useMemo(() => {
    return userRole === Role.ADMIN || userRole === Role.PENGURUS;
  }, [userRole]);

  const handleActionRestriction = () => {
    alert("🔐 Hak Akses Terbatas: Hanya Administrator atau Pengurus BUMDes yang memiliki wewenang untuk menambah, mengubah, atau menghapus Master Data.");
  };

  // 1. Chart of Accounts (COA) operations
  const filteredCoa = useMemo(() => {
    return db.coa.filter((acc) => {
      const matchesSearch =
        acc.code.includes(searchQuery) ||
        acc.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = coaFilterType === "ALL" || acc.type === coaFilterType;
      return matchesSearch && matchesType;
    });
  }, [db.coa, searchQuery, coaFilterType]);

  const handleSaveCoa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      handleActionRestriction();
      return;
    }

    if (editingCoa) {
      // Edit mode
      const updatedCoa = db.coa.map((c) =>
        c.code === editingCoa.code
          ? {
              ...c,
              name: coaForm.name,
              active: editingCoa.active,
              balance: coaForm.initialBalance,
              initialBalance: coaForm.initialBalance
            }
          : c
      );
      const newDb = { ...db, coa: updatedCoa };
      setDb(newDb);
      dbService.saveDatabase(newDb);
      dbService.logActivity(
        "Ikhwan Rosyid",
        userRole,
        `Mengubah akun COA: ${coaForm.code} - ${coaForm.name}`,
        "Master Data"
      );
    } else {
      // Add mode
      if (db.coa.some((c) => c.code === coaForm.code)) {
        alert("Kode akun sudah digunakan.");
        return;
      }
      const newAccount: CoaAccount = {
        code: coaForm.code,
        name: coaForm.name,
        level: Number(coaForm.level),
        parentCode: coaForm.parentCode || null,
        type: coaForm.type,
        normalBalance: coaForm.normalBalance,
        initialBalance: Number(coaForm.initialBalance),
        balance: Number(coaForm.initialBalance),
        active: true
      };
      const newDb = { ...db, coa: [...db.coa, newAccount].sort((a, b) => a.code.localeCompare(b.code)) };
      setDb(newDb);
      dbService.saveDatabase(newDb);
      dbService.logActivity(
        "Ikhwan Rosyid",
        userRole,
        `Menambahkan akun COA baru: ${coaForm.code} - ${coaForm.name}`,
        "Master Data"
      );
    }
    setIsCoaModalOpen(false);
    setEditingCoa(null);
  };

  const handleToggleCoa = (code: string) => {
    if (!canModify) {
      handleActionRestriction();
      return;
    }
    const updated = db.coa.map((c) => (c.code === code ? { ...c, active: !c.active } : c));
    const newDb = { ...db, coa: updated };
    setDb(newDb);
    dbService.saveDatabase(newDb);
  };

  // 2. Unit Usaha operations
  const handleSaveUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      handleActionRestriction();
      return;
    }

    if (editingUnit) {
      const updated = db.units.map((u) => (u.id === editingUnit.id ? { ...u, nama: unitForm.nama, deskripsi: unitForm.deskripsi, pj: unitForm.pj } : u));
      const newDb = { ...db, units: updated };
      setDb(newDb);
      dbService.saveDatabase(newDb);
      dbService.logActivity("Ikhwan Rosyid", userRole, `Mengubah metadata Unit Usaha: ${unitForm.nama}`, "Master Data");
    } else {
      const newId = `unit_${Date.now()}`;
      const newUnit: UnitUsaha = {
        id: newId,
        nama: unitForm.nama,
        kode: unitForm.kode.toUpperCase(),
        deskripsi: unitForm.deskripsi,
        pj: unitForm.pj
      };
      const newDb = { ...db, units: [...db.units, newUnit] };
      setDb(newDb);
      dbService.saveDatabase(newDb);
      dbService.logActivity("Ikhwan Rosyid", userRole, `Menambahkan Unit Usaha Baru: ${unitForm.nama}`, "Master Data");
    }
    setIsUnitModalOpen(false);
    setEditingUnit(null);
  };

  // 3. Pegawai operations
  const filteredPegawai = useMemo(() => {
    return db.pegawai.filter((peg) => {
      const matchesSearch = peg.nama.toLowerCase().includes(searchQuery.toLowerCase()) || peg.jabatan.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesUnit = selectedUnit === "all" || peg.unitUsahaId === selectedUnit;
      return matchesSearch && matchesUnit;
    });
  }, [db.pegawai, searchQuery, selectedUnit]);

  const handleSavePegawai = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      handleActionRestriction();
      return;
    }

    if (editingPegawai) {
      const updated = db.pegawai.map((p) =>
        p.id === editingPegawai.id
          ? {
              ...p,
              nama: pegForm.nama,
              jabatan: pegForm.jabatan,
              gajiPokok: Number(pegForm.gajiPokok),
              tunjangan: Number(pegForm.tunjangan),
              potongan: Number(pegForm.potongan),
              unitUsahaId: pegForm.unitUsahaId,
              rekening: pegForm.rekening
            }
          : p
      );
      const newDb = { ...db, pegawai: updated };
      setDb(newDb);
      dbService.saveDatabase(newDb);
      dbService.logActivity("Ikhwan Rosyid", userRole, `Mengubah data pegawai: ${pegForm.nama}`, "Master Data");
    } else {
      const newPeg: Pegawai = {
        id: `peg_${Date.now()}`,
        nama: pegForm.nama,
        jabatan: pegForm.jabatan,
        gajiPokok: Number(pegForm.gajiPokok),
        tunjangan: Number(pegForm.tunjangan),
        potongan: Number(pegForm.potongan),
        unitUsahaId: pegForm.unitUsahaId,
        rekening: pegForm.rekening
      };
      const newDb = { ...db, pegawai: [...db.pegawai, newPeg] };
      setDb(newDb);
      dbService.saveDatabase(newDb);
      dbService.logActivity("Ikhwan Rosyid", userRole, `Menambahkan Pegawai Baru: ${pegForm.nama}`, "Master Data");
    }
    setIsPegawaiModalOpen(false);
    setEditingPegawai(null);
  };

  const handleDeletePegawai = (id: string, nama: string) => {
    if (!canModify) {
      handleActionRestriction();
      return;
    }
    if (!confirm(`Apakah Anda yakin ingin menghapus pegawai ${nama}?`)) return;
    const updated = db.pegawai.filter((p) => p.id !== id);
    const newDb = { ...db, pegawai: updated };
    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity("Ikhwan Rosyid", userRole, `Menghapus Pegawai: ${nama}`, "Master Data");
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      handleActionRestriction();
      return;
    }

    if (editingUser) {
      const updated = db.users.map((u) =>
        u.id === editingUser.id
          ? {
              ...u,
              username: userForm.username.toLowerCase().trim(),
              nama: userForm.nama.trim(),
              role: userForm.role,
              unitUsahaId: userForm.unitUsahaId,
              aktif: userForm.aktif
            }
          : u
      );
      const newDb = { ...db, users: updated };
      setDb(newDb);
      dbService.saveDatabase(newDb);
      dbService.logActivity("Ikhwan Rosyid", userRole, `Mengubah data pengguna: ${userForm.nama}`, "Sistem Akses");
    } else {
      // Check if username already exists
      const isExist = db.users.some(u => u.username.toLowerCase() === userForm.username.toLowerCase().trim());
      if (isExist) {
        alert("⚠️ Username sudah terdaftar! Gunakan username lain.");
        return;
      }

      const newUser: Pengguna = {
        id: `u_${Date.now()}`,
        username: userForm.username.toLowerCase().trim(),
        nama: userForm.nama.trim(),
        role: userForm.role,
        unitUsahaId: userForm.unitUsahaId,
        aktif: userForm.aktif
      };
      const newDb = { ...db, users: [...db.users, newUser] };
      setDb(newDb);
      dbService.saveDatabase(newDb);
      dbService.logActivity("Ikhwan Rosyid", userRole, `Menambahkan Pengguna Baru: ${userForm.nama}`, "Sistem Akses");
    }
    setIsUserModalOpen(false);
    setEditingUser(null);
  };

  const handleDeleteUser = (id: string, username: string) => {
    if (!canModify) {
      handleActionRestriction();
      return;
    }
    if (username === "admin") {
      alert("⚠️ Akun administrator utama tidak dapat dihapus demi keamanan sistem.");
      return;
    }
    if (!confirm(`Apakah Anda yakin ingin menghapus akses pengguna '${username}'?`)) return;
    const updated = db.users.filter((u) => u.id !== id);
    const newDb = { ...db, users: updated };
    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity("Ikhwan Rosyid", userRole, `Menghapus Pengguna: ${username}`, "Sistem Akses");
  };

  // CSV Export utility
  const handleExportCsv = (type: string) => {
    let headers = "";
    let rows = [];
    let filename = "";

    if (type === "coa") {
      headers = "Kode Akun,Nama Akun,Level,Tipe Akun,Saldo Normal,Saldo Awal\n";
      rows = db.coa.map((c) => `"${c.code}","${c.name}",${c.level},"${c.type}","${c.normalBalance}",${c.balance}`);
      filename = "COA_Giri_Makmur.csv";
    } else {
      headers = "Nama,Jabatan,Gaji Pokok,Tunjangan,Potongan,Unit Usaha\n";
      rows = db.pegawai.map((p) => `"${p.nama}","${p.jabatan}",${p.gajiPokok},${p.tunjangan},${p.potongan},"${p.unitUsahaId}"`);
      filename = "Pegawai_Giri_Makmur.csv";
    }

    const blob = new Blob([headers + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    link.click();
  };

  return (
    <div className="space-y-6 fade-in p-1">
      {/* Sub Tabs controller */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto no-print">
        <button
          onClick={() => {
            setActiveSubTab("coa");
            setSearchQuery("");
          }}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "coa" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FolderOpen size={15} /> Buku Bagan Akun (COA)
        </button>
        <button
          onClick={() => {
            setActiveSubTab("unit");
            setSearchQuery("");
          }}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "unit" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Building size={15} /> Unit Usaha BUMDes
        </button>
        <button
          onClick={() => {
            setActiveSubTab("pegawai");
            setSearchQuery("");
          }}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "pegawai" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <UserCheck size={15} /> Pegawai & Jabatan
        </button>
        <button
          onClick={() => {
            setActiveSubTab("user");
            setSearchQuery("");
          }}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "user" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Key size={15} /> Pengguna & RBAC
        </button>
      </div>

      {/* Control Actions bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm no-print">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-sm">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <Search size={14} />
            </span>
            <input
              type="text"
              placeholder={`Cari master data...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full pl-9 p-2.5"
            />
          </div>

          {activeSubTab === "coa" && (
            <select
              value={coaFilterType}
              onChange={(e) => setCoaFilterType(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-700 text-xs rounded-lg p-2.5 font-medium cursor-pointer"
            >
              <option value="ALL">Semua Jenis Akun</option>
              <option value="ASET">Aset</option>
              <option value="KEWAJIBAN">Kewajiban</option>
              <option value="EKUITAS">Ekuitas</option>
              <option value="PENDAPATAN">Pendapatan</option>
              <option value="BEBAN">Beban</option>
            </select>
          )}
        </div>

        <div className="flex items-center gap-2">
          {activeSubTab === "coa" && (
            <>
              <button
                onClick={() => handleExportCsv("coa")}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3.5 py-2.5 rounded-lg flex items-center gap-1.5 transition-all"
              >
                <Download size={14} /> Ekspor CSV
              </button>
              <button
                onClick={() => {
                  if (!canModify) {
                    handleActionRestriction();
                    return;
                  }
                  setEditingCoa(null);
                  setCoaForm({ code: "", name: "", level: 5, parentCode: "11110", type: "ASET", normalBalance: "DEBET", initialBalance: 0 });
                  setIsCoaModalOpen(true);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md"
              >
                <Plus size={14} /> Tambah Akun COA
              </button>
            </>
          )}

          {activeSubTab === "unit" && (
            <button
              onClick={() => {
                if (!canModify) {
                  handleActionRestriction();
                  return;
                }
                setEditingUnit(null);
                setUnitForm({ id: "", nama: "", kode: "", deskripsi: "", pj: "" });
                setIsUnitModalOpen(true);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md"
            >
              <Plus size={14} /> Registrasi Unit Usaha
            </button>
          )}

          {activeSubTab === "pegawai" && (
            <>
              <button
                onClick={() => handleExportCsv("pegawai")}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3.5 py-2.5 rounded-lg flex items-center gap-1.5 transition-all"
              >
                <Download size={14} /> Ekspor CSV
              </button>
              <button
                onClick={() => {
                  if (!canModify) {
                    handleActionRestriction();
                    return;
                  }
                  setEditingPegawai(null);
                  setPegForm({ id: "", nama: "", jabatan: "", gajiPokok: 2200000, tunjangan: 400000, potongan: 100000, unitUsahaId: selectedUnit === "all" ? "toko" : selectedUnit, rekening: "" });
                  setIsPegawaiModalOpen(true);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-all shadow-md"
              >
                <Plus size={14} /> Tambah Roster Pegawai
              </button>
            </>
          )}
        </div>
      </div>

      {/* SUB-TAB CONTENTS */}

      {/* 1. Bagan Akun (COA) */}
      {activeSubTab === "coa" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Kode Akun</th>
                  <th className="p-3.5">Nama Rekening Bagan</th>
                  <th className="p-3.5 text-center">Level</th>
                  <th className="p-3.5">Klasifikasi</th>
                  <th className="p-3.5">Saldo Normal</th>
                  <th className="p-3.5 text-right">Saldo Buku</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium">
                {filteredCoa.map((acc) => {
                  const paddingClass =
                    acc.level === 1
                      ? "font-extrabold text-slate-900 bg-slate-50/50"
                      : acc.level === 2
                      ? "pl-6 font-bold text-slate-800 bg-slate-50/10"
                      : acc.level === 3
                      ? "pl-10 text-slate-700 font-semibold"
                      : acc.level === 4
                      ? "pl-14 text-slate-500 font-medium"
                      : "pl-20 text-slate-600 font-normal font-mono";

                  return (
                    <tr key={acc.code} className="hover:bg-slate-50 transition-colors">
                      <td className={`p-3.5 font-mono font-bold text-slate-800 ${paddingClass}`}>
                        {acc.code}
                      </td>
                      <td className="p-3.5 text-slate-800">{acc.name}</td>
                      <td className="p-3.5 text-center">
                        <span className="inline-block bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px] font-mono">
                          L{acc.level}
                        </span>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-500 text-[10px]">{acc.type}</td>
                      <td className="p-3.5 font-mono text-slate-500 text-[10px]">{acc.normalBalance}</td>
                      <td className="p-3.5 text-right font-bold font-mono text-slate-900">
                        Rp {acc.balance.toLocaleString("id-ID")}
                      </td>
                      <td className="p-3.5 text-center">
                        <button
                          onClick={() => handleToggleCoa(acc.code)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold ${
                            acc.active ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                          }`}
                        >
                          {acc.active ? <CheckCircle size={12} /> : <XCircle size={12} />}
                          {acc.active ? "Aktif" : "Nonaktif"}
                        </button>
                      </td>
                      <td className="p-3.5 text-center">
                        {acc.level === 5 ? (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => {
                                if (!canModify) {
                                  handleActionRestriction();
                                  return;
                                }
                                setEditingCoa(acc);
                                setCoaForm({
                                  code: acc.code,
                                  name: acc.name,
                                  level: acc.level,
                                  parentCode: acc.parentCode || "",
                                  type: acc.type,
                                  normalBalance: acc.normalBalance,
                                  initialBalance: acc.initialBalance
                                });
                                setIsCoaModalOpen(true);
                              }}
                              className="p-1 text-slate-500 hover:text-emerald-600 rounded hover:bg-slate-100"
                            >
                              <Edit2 size={13} />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-mono italic">System-Locked</span>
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

      {/* 2. Unit Usaha */}
      {activeSubTab === "unit" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {db.units.map((unit) => (
            <div key={unit.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-bold font-mono text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                    Kode: {unit.kode}
                  </span>
                  <Building size={18} className="text-slate-400" />
                </div>
                <h4 className="font-display font-bold text-sm text-slate-900">{unit.nama}</h4>
                <p className="text-xs text-slate-500 leading-relaxed">{unit.deskripsi}</p>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider font-sans">Penanggung Jawab</p>
                  <p className="text-xs font-bold text-slate-700">{unit.pj}</p>
                </div>
                {canModify && unit.id !== "all" && (
                  <button
                    onClick={() => {
                      setEditingUnit(unit);
                      setUnitForm({ id: unit.id, nama: unit.nama, kode: unit.kode, deskripsi: unit.deskripsi, pj: unit.pj });
                      setIsUnitModalOpen(true);
                    }}
                    className="p-1.5 text-slate-500 hover:text-emerald-600 rounded hover:bg-slate-100 transition-colors"
                  >
                    <Edit2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Pegawai */}
      {activeSubTab === "pegawai" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-[11px] font-bold font-mono uppercase tracking-wider">
                  <th className="p-3.5">Nama Pegawai</th>
                  <th className="p-3.5">Jabatan</th>
                  <th className="p-3.5">Unit Penempatan</th>
                  <th className="p-3.5 text-right">Gaji Pokok</th>
                  <th className="p-3.5 text-right">Tunjangan</th>
                  <th className="p-3.5 text-right">Potongan</th>
                  <th className="p-3.5">Nomor Rekening</th>
                  <th className="p-3.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
                {filteredPegawai.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{p.nama}</td>
                    <td className="p-3.5 text-slate-600">{p.jabatan}</td>
                    <td className="p-3.5 uppercase font-mono text-[10px] text-emerald-800">
                      {p.unitUsahaId.toUpperCase()}
                    </td>
                    <td className="p-3.5 text-right font-mono font-semibold">Rp {p.gajiPokok.toLocaleString("id-ID")}</td>
                    <td className="p-3.5 text-right font-mono font-semibold text-emerald-600">+Rp {p.tunjangan.toLocaleString("id-ID")}</td>
                    <td className="p-3.5 text-right font-mono font-semibold text-rose-600">-Rp {p.potongan.toLocaleString("id-ID")}</td>
                    <td className="p-3.5 text-slate-500 font-mono">{p.rekening || "-"}</td>
                    <td className="p-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            if (!canModify) {
                              handleActionRestriction();
                              return;
                            }
                            setEditingPegawai(p);
                            setPegForm({
                              id: p.id,
                              nama: p.nama,
                              jabatan: p.jabatan,
                              gajiPokok: p.gajiPokok,
                              tunjangan: p.tunjangan,
                              potongan: p.potongan,
                              unitUsahaId: p.unitUsahaId,
                              rekening: p.rekening
                            });
                            setIsPegawaiModalOpen(true);
                          }}
                          className="p-1 text-slate-500 hover:text-emerald-600 rounded hover:bg-slate-100 transition-colors"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => handleDeletePegawai(p.id, p.nama)}
                          className="p-1 text-slate-500 hover:text-rose-600 rounded hover:bg-slate-100 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Pengguna & RBAC Board */}
      {activeSubTab === "user" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: User list */}
            <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-display font-bold text-sm text-slate-800">
                    Manajemen Pengguna & Kredensial Akses
                  </h4>
                  <p className="text-[11px] text-slate-500 font-medium">Buat, kelola, dan batasi wilayah kerja operasional staf BUMDes.</p>
                </div>
                <button
                  onClick={() => {
                    if (!canModify) {
                      handleActionRestriction();
                      return;
                    }
                    setEditingUser(null);
                    setUserForm({
                      id: "",
                      username: "",
                      nama: "",
                      role: Role.KEPALA_UNIT,
                      unitUsahaId: "toko",
                      aktif: true
                    });
                    setIsUserModalOpen(true);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all shadow-sm"
                >
                  <Plus size={14} /> Tambah Kredensial
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-bold">
                      <th className="py-2.5 px-3">Nama Pengguna</th>
                      <th className="py-2.5 px-3">Username</th>
                      <th className="py-2.5 px-3">Role Sistem</th>
                      <th className="py-2.5 px-3">Wilayah Kerja (Scope)</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {db.users.map((usr) => {
                      const unit = db.units.find(u => u.id === usr.unitUsahaId);
                      return (
                        <tr key={usr.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3 px-3 font-bold text-slate-900">{usr.nama}</td>
                          <td className="py-3 px-3 font-mono text-slate-600">{usr.username}</td>
                          <td className="py-3 px-3">
                            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded ${
                              usr.role === Role.ADMIN
                                ? "bg-rose-50 text-rose-700 border border-rose-100"
                                : usr.role === Role.PENGURUS
                                ? "bg-blue-50 text-blue-700 border border-blue-100"
                                : usr.role === Role.AUDITOR
                                ? "bg-amber-50 text-amber-700 border border-amber-100"
                                : "bg-purple-50 text-purple-700 border border-purple-100"
                            }`}>
                              {usr.role}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-mono text-[11px] text-slate-600">
                              {unit ? unit.nama : "Global / Konsolidasi"}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${usr.aktif ? "text-emerald-700" : "text-rose-700"}`}>
                              {usr.aktif ? (
                                <>
                                  <CheckCircle size={12} className="text-emerald-500" /> Aktif
                                </>
                              ) : (
                                <>
                                  <XCircle size={12} className="text-rose-400" /> Non-Aktif
                                </>
                              )}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => {
                                  if (!canModify) {
                                    handleActionRestriction();
                                    return;
                                  }
                                  setEditingUser(usr);
                                  setUserForm({
                                    id: usr.id,
                                    username: usr.username,
                                    nama: usr.nama,
                                    role: usr.role,
                                    unitUsahaId: usr.unitUsahaId,
                                    aktif: usr.aktif
                                  });
                                  setIsUserModalOpen(true);
                                }}
                                className="p-1 text-slate-500 hover:text-emerald-600 rounded hover:bg-slate-100 transition-colors"
                                title="Ubah User"
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                onClick={() => handleDeleteUser(usr.id, usr.username)}
                                className="p-1 text-slate-500 hover:text-rose-600 rounded hover:bg-slate-100 transition-colors"
                                title="Hapus User"
                                disabled={usr.username === "admin"}
                              >
                                <Trash2 size={13} className={usr.username === "admin" ? "opacity-30" : ""} />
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

            {/* Right Column: Roles Matrix & Config */}
            <div className="space-y-6">
              {/* Access Policy Parameter */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <h4 className="font-display font-bold text-sm text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-3">
                  <CheckCircle className="text-emerald-500" size={16} /> Parameter Hak Akses & Keamanan
                </h4>
                <div className="space-y-4 text-xs font-semibold text-slate-700">
                  <div className="flex items-start gap-3 p-2.5 bg-slate-50 rounded-lg hover:bg-slate-100/80 transition-colors">
                    <input
                      id="strictScopeIsolation"
                      type="checkbox"
                      checked={accessSettings.strictScopeIsolation}
                      onChange={(e) => saveAccessSettings({ ...accessSettings, strictScopeIsolation: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 mt-0.5 cursor-pointer"
                    />
                    <div className="flex-1">
                      <label htmlFor="strictScopeIsolation" className="font-bold text-slate-800 cursor-pointer">
                        Isolasi Wilayah Kerja Kepala Unit (Strict)
                      </label>
                      <p className="text-[10px] text-slate-500 font-medium mt-0.5 leading-relaxed">
                        Membatasi Kepala Unit agar hanya dapat melihat laporan finansial, kas, dan persediaan pada unit usahanya sendiri.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-2.5 bg-slate-50 rounded-lg hover:bg-slate-100/80 transition-colors">
                    <input
                      id="requireDualAuthBudget"
                      type="checkbox"
                      checked={accessSettings.requireDualAuthBudget}
                      onChange={(e) => saveAccessSettings({ ...accessSettings, requireDualAuthBudget: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 mt-0.5 cursor-pointer"
                    />
                    <div className="flex-1">
                      <label htmlFor="requireDualAuthBudget" className="font-bold text-slate-800 cursor-pointer">
                        Otorisasi Ganda Pencairan &gt; IDR 50.000.000
                      </label>
                      <p className="text-[10px] text-slate-500 font-medium mt-0.5 leading-relaxed">
                        Memerlukan verifikasi ganda (Admin + Direktur Pengurus) untuk menyetujui anggaran belanja desa melebihi nominal 50 juta rupiah.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-2.5 bg-slate-50 rounded-lg hover:bg-slate-100/80 transition-colors">
                    <input
                      id="restrictJournalAdjustment"
                      type="checkbox"
                      checked={accessSettings.restrictJournalAdjustment}
                      onChange={(e) => saveAccessSettings({ ...accessSettings, restrictJournalAdjustment: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 mt-0.5 cursor-pointer"
                    />
                    <div className="flex-1">
                      <label htmlFor="restrictJournalAdjustment" className="font-bold text-slate-800 cursor-pointer">
                        Batasi Penyesuaian Jurnal Manual
                      </label>
                      <p className="text-[10px] text-slate-500 font-medium mt-0.5 leading-relaxed">
                        Mencegah posting penyesuaian jurnal manual oleh staf non-akunting di luar transaksi kas yang terdaftar resmi.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-2.5 bg-slate-50 rounded-lg hover:bg-slate-100/80 transition-colors">
                    <input
                      id="allowAuditorCsvDownload"
                      type="checkbox"
                      checked={accessSettings.allowAuditorCsvDownload}
                      onChange={(e) => saveAccessSettings({ ...accessSettings, allowAuditorCsvDownload: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 mt-0.5 cursor-pointer"
                    />
                    <div className="flex-1">
                      <label htmlFor="allowAuditorCsvDownload" className="font-bold text-slate-800 cursor-pointer">
                        Izinkan Auditor Mengunduh Laporan
                      </label>
                      <p className="text-[10px] text-slate-500 font-medium mt-0.5 leading-relaxed">
                        Mengaktifkan hak unduh berkas CSV/Excel Buku Besar dan Jurnal bagi Dewan Pengawas / Auditor Desa.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Roles Matrix Description */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <h4 className="font-display font-bold text-sm text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-3">
                  <Key className="text-emerald-500" size={16} /> Hierarki Hak Akses Sistem (RBAC)
                </h4>
                <div className="space-y-3 text-xs">
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg">
                    <p className="font-bold text-emerald-900 uppercase">Role: ADMIN</p>
                    <p className="text-emerald-800 text-[10px] mt-0.5 leading-relaxed">Akses mutlak terhadap semua unit, jurnal umum, COA, otorisasi kepegawaian, modifikasi struktur database, dan kontrol akses pengguna.</p>
                  </div>
                  <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                    <p className="font-bold text-blue-900 uppercase">Role: PENGURUS</p>
                    <p className="text-blue-800 text-[10px] mt-0.5 leading-relaxed">Akses penuh operasional keuangan, pencetakan slip gaji, pencatatan jurnal, realisasi SHU, upload dokumen arsip, dan perencanaan RAB.</p>
                  </div>
                  <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg">
                    <p className="font-bold text-amber-900 uppercase">Role: AUDITOR</p>
                    <p className="text-amber-800 text-[10px] mt-0.5 leading-relaxed">Read-Only. Hak pantau seluruh modul laporan laba rugi, neraca konsolidasi, rincian simpan pinjam untuk transparansi dewan pengawas desa.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COA MODAL */}
      {isCoaModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">
                {editingCoa ? "Ubah Akun Detail (Level 5)" : "Tambah Akun Bagan (Level 5)"}
              </h4>
              <button onClick={() => setIsCoaModalOpen(false)} className="text-slate-400 hover:text-white text-xs font-mono">&times; Tutup</button>
            </div>
            <form onSubmit={handleSaveCoa} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Kode Rekening COA</label>
                  <input
                    type="text"
                    disabled={!!editingCoa}
                    required
                    placeholder="Contoh: 11106"
                    value={coaForm.code}
                    onChange={(e) => setCoaForm({ ...coaForm, code: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Level Akun</label>
                  <input
                    type="number"
                    disabled
                    value={coaForm.level}
                    className="w-full bg-slate-100 border border-slate-200 rounded p-2 font-mono text-slate-500"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Nama Akun Bagan</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Kas Kecil Unit Wisata"
                  value={coaForm.name}
                  onChange={(e) => setCoaForm({ ...coaForm, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Jenis Klasifikasi</label>
                  <select
                    disabled={!!editingCoa}
                    value={coaForm.type}
                    onChange={(e) => setCoaForm({ ...coaForm, type: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800"
                  >
                    <option value="ASET">ASET</option>
                    <option value="KEWAJIBAN">KEWAJIBAN</option>
                    <option value="EKUITAS">EKUITAS</option>
                    <option value="PENDAPATAN">PENDAPATAN</option>
                    <option value="BEBAN">BEBAN</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-bold">Saldo Normal</label>
                  <select
                    disabled={!!editingCoa}
                    value={coaForm.normalBalance}
                    onChange={(e) => setCoaForm({ ...coaForm, normalBalance: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800"
                  >
                    <option value="DEBET">DEBET (Penambahan Kiri)</option>
                    <option value="KREDIT">KREDIT (Penambahan Kanan)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Saldo Awal Buku (Rupiah)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={coaForm.initialBalance}
                  onChange={(e) => setCoaForm({ ...coaForm, initialBalance: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 focus:ring-1 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCoaModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded font-bold"
                >
                  Simpan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UNIT MODAL */}
      {isUnitModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">
                {editingUnit ? "Ubah Metadata Unit Usaha" : "Registrasi Unit Usaha Baru"}
              </h4>
              <button onClick={() => setIsUnitModalOpen(false)} className="text-slate-400 hover:text-white text-xs font-mono">&times; Tutup</button>
            </div>
            <form onSubmit={handleSaveUnit} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Kode Singkatan</label>
                  <input
                    type="text"
                    disabled={!!editingUnit}
                    required
                    placeholder="CONTOH: USP"
                    value={unitForm.kode}
                    onChange={(e) => setUnitForm({ ...unitForm, kode: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Penanggung Jawab (Pj)</label>
                  <input
                    type="text"
                    required
                    placeholder="Nama Kepala Unit"
                    value={unitForm.pj}
                    onChange={(e) => setUnitForm({ ...unitForm, pj: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Nama Unit Usaha</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Unit Toko Desa & Tani"
                  value={unitForm.nama}
                  onChange={(e) => setUnitForm({ ...unitForm, nama: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block mb-1 font-bold">Deskripsi Operasional</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Tuliskan lingkup bisnis unit..."
                  value={unitForm.deskripsi}
                  onChange={(e) => setUnitForm({ ...unitForm, deskripsi: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500 font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUnitModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded font-bold"
                >
                  Simpan Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PEGAWAI MODAL */}
      {isPegawaiModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">
                {editingPegawai ? "Ubah Roster Pegawai" : "Registrasi Pegawai Baru"}
              </h4>
              <button onClick={() => setIsPegawaiModalOpen(false)} className="text-slate-400 hover:text-white text-xs font-mono">&times; Tutup</button>
            </div>
            <form onSubmit={handleSavePegawai} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block mb-1 font-bold">Nama Lengkap Pegawai</label>
                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap & Gelar"
                  value={pegForm.nama}
                  onChange={(e) => setPegForm({ ...pegForm, nama: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Jabatan Kerja</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Staf Operasional"
                    value={pegForm.jabatan}
                    onChange={(e) => setPegForm({ ...pegForm, jabatan: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Unit Kerja Penempatan</label>
                  <select
                    value={pegForm.unitUsahaId}
                    onChange={(e) => setPegForm({ ...pegForm, unitUsahaId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    {db.units.map((u) => (
                      <option key={u.id} value={u.id}>{u.nama}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block mb-1 font-bold text-[11px]">Gaji Pokok (IDR)</label>
                  <input
                    type="number"
                    value={pegForm.gajiPokok}
                    onChange={(e) => setPegForm({ ...pegForm, gajiPokok: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold text-[11px]">Tunjangan (IDR)</label>
                  <input
                    type="number"
                    value={pegForm.tunjangan}
                    onChange={(e) => setPegForm({ ...pegForm, tunjangan: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold text-[11px]">Potongan BPJS (IDR)</label>
                  <input
                    type="number"
                    value={pegForm.potongan}
                    onChange={(e) => setPegForm({ ...pegForm, potongan: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Metode / No Rekening Gaji</label>
                <input
                  type="text"
                  placeholder="Contoh: Mandiri 14200112233"
                  value={pegForm.rekening}
                  onChange={(e) => setPegForm({ ...pegForm, rekening: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPegawaiModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded font-bold"
                >
                  Simpan Roster
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* USER MODAL */}
      {isUserModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in no-print">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex items-center justify-between">
              <h4 className="font-display font-semibold text-sm">
                {editingUser ? "Ubah Kredensial Akses Pengguna" : "Daftarkan Kredensial Akses Baru"}
              </h4>
              <button
                onClick={() => {
                  setIsUserModalOpen(false);
                  setEditingUser(null);
                }}
                className="text-slate-400 hover:text-white text-xs font-mono"
              >
                &times; Tutup
              </button>
            </div>
            <form onSubmit={handleSaveUser} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block mb-1 font-bold">Nama Lengkap Pengguna</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Sukiman Santoso"
                  value={userForm.nama}
                  onChange={(e) => setUserForm({ ...userForm, nama: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block mb-1 font-bold">Username Akun</label>
                <input
                  type="text"
                  required
                  disabled={editingUser?.username === "admin"}
                  placeholder="Contoh: sukiman_wisata"
                  value={userForm.username}
                  onChange={(e) => setUserForm({ ...userForm, username: e.target.value.toLowerCase().replace(/\s+/g, '') })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 focus:ring-1 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Role Sistem</label>
                  <select
                    disabled={editingUser?.username === "admin"}
                    value={userForm.role}
                    onChange={(e) => {
                      const selectedRole = e.target.value as Role;
                      setUserForm({
                        ...userForm,
                        role: selectedRole,
                        unitUsahaId: selectedRole === Role.KEPALA_UNIT ? "toko" : "all"
                      });
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value={Role.ADMIN}>ADMIN (Full Access)</option>
                    <option value={Role.PENGURUS}>PENGURUS (Keuangan)</option>
                    <option value={Role.AUDITOR}>AUDITOR (Read Only)</option>
                    <option value={Role.KEPALA_UNIT}>KEPALA UNIT (Terisolasi)</option>
                  </select>
                </div>

                <div>
                  <label className="block mb-1 font-bold">Status Akun</label>
                  <select
                    disabled={editingUser?.username === "admin"}
                    value={userForm.aktif ? "true" : "false"}
                    onChange={(e) => setUserForm({ ...userForm, aktif: e.target.value === "true" })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="true">Aktif (Diberikan Akses)</option>
                    <option value="false">Non-Aktif (Ditangguhkan)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Wilayah Kerja / Unit Penempatan</label>
                <select
                  disabled={userForm.role !== Role.KEPALA_UNIT || editingUser?.username === "admin"}
                  value={userForm.unitUsahaId}
                  onChange={(e) => setUserForm({ ...userForm, unitUsahaId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="all">BUMDes Giri Makmur (Pusat)</option>
                  {db.units.filter(u => u.id !== "all").map((u) => (
                    <option key={u.id} value={u.id}>{u.nama}</option>
                  ))}
                </select>
                {userForm.role !== Role.KEPALA_UNIT && (
                  <p className="text-[10px] text-slate-400 font-medium mt-1">Role Admin/Pengurus/Auditor secara default memiliki scope konsolidasi pusat.</p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsUserModalOpen(false);
                    setEditingUser(null);
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded font-bold"
                >
                  Simpan Kredensial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
