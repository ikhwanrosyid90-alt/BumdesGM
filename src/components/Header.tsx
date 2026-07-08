/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { UnitUsaha, Role } from "../types";
import { ERPDatabase } from "../utils/db";
import { Bell, Calendar, User, ArrowLeftRight, Settings, Info } from "lucide-react";
import { SyncStatus } from "../utils/supabase";
import SupabaseSyncManager from "./SupabaseSyncManager";

interface HeaderProps {
  units: UnitUsaha[];
  selectedUnit: string;
  setSelectedUnit: (unitId: string) => void;
  userRole: Role;
  setUserRole: (role: Role) => void;
  selectedUserUnit: string;
  setSelectedUserUnit: (unitId: string) => void;
  db: ERPDatabase;
  onStateLoaded: (cloudDb: ERPDatabase) => void;
  syncStatus?: SyncStatus;
  isSyncing?: boolean;
  onManualSync?: () => void;
}

export default function Header({
  units,
  selectedUnit,
  setSelectedUnit,
  userRole,
  setUserRole,
  selectedUserUnit,
  setSelectedUserUnit,
  db,
  onStateLoaded,
  syncStatus,
  isSyncing,
  onManualSync
}: HeaderProps) {
  const [time, setTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false
        }) + " WIB"
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update scope selector automatic alignment if user role is KEPALA_UNIT
  useEffect(() => {
    if (userRole === Role.KEPALA_UNIT && selectedUserUnit !== "all") {
      setSelectedUnit(selectedUserUnit);
    }
  }, [userRole, selectedUserUnit, setSelectedUnit]);

  return (
    <header className="bg-white border-b border-slate-200 h-16 px-6 flex items-center justify-between sticky top-0 z-40 no-print shadow-sm">
      {/* Scope Selector */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold text-slate-500 font-mono tracking-wider flex items-center gap-1.5">
          <ArrowLeftRight size={14} className="text-emerald-500" /> SCOPE DATA:
        </span>
        <select
          value={selectedUnit}
          onChange={(e) => {
            // Kepala unit cannot escape their scope
            if (userRole === Role.KEPALA_UNIT && selectedUserUnit !== "all" && e.target.value !== selectedUserUnit) {
              alert("Sebagai Kepala Unit Usaha, Anda hanya diizinkan mengelola data unit usaha Anda sendiri.");
              return;
            }
            setSelectedUnit(e.target.value);
          }}
          className="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-lg focus:ring-emerald-500 focus:border-emerald-500 p-2 font-medium cursor-pointer"
        >
          {units.map((unit) => (
            <option key={unit.id} value={unit.id} disabled={userRole === Role.KEPALA_UNIT && selectedUserUnit !== "all" && unit.id !== selectedUserUnit}>
              {unit.nama}
            </option>
          ))}
        </select>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-6">
        {/* Real-time Clock */}
        <div className="hidden md:flex items-center gap-2 text-slate-500 text-xs font-mono font-medium">
          <Calendar size={14} className="text-slate-400" />
          <span>8 Juli 2026</span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md font-bold">{time}</span>
        </div>

        {/* Quick Testing RBAC Switcher */}
        <div className="bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-1 flex items-center gap-2">
          <span className="text-[10px] font-bold text-emerald-800 font-mono">SIMULASI AKSES:</span>
          <select
            value={userRole}
            onChange={(e) => {
              const newRole = e.target.value as Role;
              setUserRole(newRole);
              if (newRole === Role.KEPALA_UNIT) {
                setSelectedUserUnit("toko"); // default to toko unit for test
                setSelectedUnit("toko");
              } else {
                setSelectedUserUnit("all");
                setSelectedUnit("all");
              }
            }}
            className="bg-white border border-emerald-200 text-emerald-900 text-[11px] rounded font-semibold p-1 outline-none cursor-pointer"
          >
            <option value={Role.ADMIN}>ADMIN (Full Control)</option>
            <option value={Role.PENGURUS}>PENGURUS (Pusat View & SHU)</option>
            <option value={Role.AUDITOR}>AUDITOR (Read Only)</option>
            <option value={Role.KEPALA_UNIT}>KEPALA UNIT (Terisolasi)</option>
          </select>
          {userRole === Role.KEPALA_UNIT && (
            <select
              value={selectedUserUnit}
              onChange={(e) => {
                setSelectedUserUnit(e.target.value);
                setSelectedUnit(e.target.value);
              }}
              className="bg-white border border-emerald-200 text-emerald-900 text-[11px] rounded font-semibold p-1 outline-none cursor-pointer"
            >
              <option value="toko">Unit Toko</option>
              <option value="air">Unit Air Bersih</option>
              <option value="sp">Unit Simpan Pinjam</option>
              <option value="wisata">Unit Wisata</option>
            </select>
          )}
        </div>

        {/* Supabase Realtime Sync */}
        <SupabaseSyncManager
          db={db}
          onStateLoaded={onStateLoaded}
          onForceSync={async () => {}}
        />

        {/* Notifications and Settings */}
        <div className="flex items-center gap-3">
          <button className="relative p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-full transition-colors" title="Notifikasi Agenda">
            <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
            <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-rose-500"></span>
            <Bell size={18} />
          </button>
          <div className="w-px h-6 bg-slate-200"></div>

          {/* Logged in User Indicator */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-200 text-xs font-bold font-mono">
              IR
            </div>
            <div className="hidden lg:block text-left">
              <p className="text-xs font-bold text-slate-800 leading-tight">Ikhwan Rosyid</p>
              <span className="text-[10px] text-slate-500 font-semibold uppercase font-mono">{userRole}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
