/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import {
  LayoutDashboard,
  Database,
  Wallet,
  BookOpen,
  Package,
  ShoppingCart,
  TrendingUp,
  Coins,
  FileText,
  Briefcase,
  Users,
  Award,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Camera
} from "lucide-react";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  userRole: string;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  collapsed,
  setCollapsed,
  userRole
}: SidebarProps) {
  const menuGroups = [
    {
      title: "NAVIGASI UTAMA",
      items: [
        { id: "dashboard", label: "Dashboard Analitik", icon: LayoutDashboard },
        { id: "master", label: "Master Data & COA", icon: Database },
      ]
    },
    {
      title: "CORE KEUANGAN",
      items: [
        { id: "keuangan", label: "Kas & Cash Flow", icon: Wallet },
        { id: "akuntansi", label: "Akuntansi & Jurnal", icon: BookOpen },
        { id: "aset", label: "Aset & Inventaris", icon: Briefcase },
      ]
    },
    {
      title: "OPERASIONAL UNIT",
      items: [
        { id: "persediaan", label: "Persediaan Barang", icon: Package },
        { id: "penjualan", label: "Penjualan & PO", icon: ShoppingCart },
        { id: "penggajian", label: "Payroll & Gaji", icon: Users },
      ]
    },
    {
      title: "SOSIAL & SIMPAN PINJAM",
      items: [
        { id: "simpanpinjam", label: "Unit Simpan Pinjam", icon: Coins },
      ]
    },
    {
      title: "ADMINISTRASI DESA",
      items: [
        { id: "administrasi", label: "Surat & Anggaran RAB", icon: FileText },
        { id: "dokumentasi", label: "Galeri Dokumentasi", icon: Camera },
      ]
    },
    {
      title: "STRATEGI BISNIS",
      items: [
        { id: "shu", label: "SHU & Analisa AI", icon: Award },
      ]
    }
  ];

  return (
    <aside
      className={`bg-slate-900 text-slate-100 flex flex-col transition-all duration-300 shadow-xl ${
        collapsed ? "w-16" : "w-64"
      } shrink-0 h-screen sticky top-0 overflow-y-auto no-print`}
    >
      {/* Brand Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-bold text-lg shadow">
              G
            </div>
            <div>
              <h1 className="font-display font-semibold text-sm leading-tight text-white tracking-wider">
                GIRI MAKMUR
              </h1>
              <span className="text-[10px] text-emerald-400 font-medium font-mono">
                ERP BUMDes
              </span>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-bold text-lg mx-auto">
            G
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded transition-colors"
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* User Status */}
      {!collapsed && (
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400">
            <ShieldCheck size={20} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-200">
              {userRole === "ADMIN" ? "Administrator" : userRole === "PENGURUS" ? "Pengurus Pusat" : "Kepala Unit"}
            </p>
            <span className="inline-flex items-center gap-1.5 text-[9px] text-emerald-400 font-mono mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Sesi Aktif
            </span>
          </div>
        </div>
      )}

      {/* Navigation List */}
      <nav className="flex-1 p-3 space-y-4">
        {menuGroups.map((group, gIdx) => (
          <div key={gIdx} className="space-y-1">
            {!collapsed && (
              <p className="text-[10px] font-bold text-slate-500 tracking-wider px-3 py-1 font-mono">
                {group.title}
              </p>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium transition-all duration-150 ${
                    isActive
                      ? "bg-emerald-600 text-white shadow-lg shadow-emerald-900/30 font-semibold"
                      : "text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                  }`}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon size={16} className={isActive ? "text-white" : "text-slate-400"} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer Branding */}
      {!collapsed && (
        <div className="p-4 border-t border-slate-800 bg-slate-950/40 text-center">
          <p className="text-[10px] text-slate-500 font-mono">
            Sistem ERP BUMDes v1.0
          </p>
          <p className="text-[9px] text-slate-600 font-mono mt-0.5">
            Giri Makmur, Sleman
          </p>
        </div>
      )}
    </aside>
  );
}
