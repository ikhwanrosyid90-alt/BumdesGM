/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import DashboardView from "./modules/DashboardView";
import MasterDataView from "./modules/MasterDataView";
import KeuanganView from "./modules/KeuanganView";
import AkuntansiView from "./modules/AkuntansiView";
import PersediaanView from "./modules/PersediaanView";
import PembelianPenjualanView from "./modules/PembelianPenjualanView";
import SimpanPinjamView from "./modules/SimpanPinjamView";
import AsetPayrollView from "./modules/AsetPayrollView";
import AdministrasiView from "./modules/AdministrasiView";
import DokumentasiView from "./modules/DokumentasiView";
import SHUAnalysisView from "./modules/SHUAnalysisView";
import { ERPDatabase, dbService } from "./utils/db";
import { Role } from "./types";
import { loadStateFromSupabase, saveStateToSupabase, SyncStatus } from "./utils/supabase";

export default function App() {
  const [db, setDb] = useState<ERPDatabase>(() => dbService.getDatabase());
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  // Unified Scope and Role states for RBAC
  const [selectedUnit, setSelectedUnit] = useState<string>("all");
  const [userRole, setUserRole] = useState<Role>(Role.ADMIN);
  const [selectedUserUnit, setSelectedUserUnit] = useState<string>("all");

  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    connected: false,
    tableExists: false,
    lastSynced: null,
    error: null
  });
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Load from Supabase on startup
  useEffect(() => {
    async function initSupabase() {
      setIsSyncing(true);
      const { data, status } = await loadStateFromSupabase();
      setSyncStatus(status);
      setIsSyncing(false);
      if (data) {
        // Run migration safeguard
        if (data.inventory) {
          data.inventory = data.inventory.map(item => ({
            ...item,
            sku: item.sku || item.kode,
            stokMin: item.stokMin !== undefined ? item.stokMin : item.minStok
          }));
        }
        if (data.barang) {
          data.barang = data.barang.map(item => ({
            ...item,
            sku: item.sku || item.kode,
            stokMin: item.stokMin !== undefined ? item.stokMin : item.minStok
          }));
        }
        setDb(data);
        dbService.saveDatabase(data);
      }
    }
    initSupabase();
  }, []);

  // Keep state sync'd with local storage and Supabase
  const handleSetDb = async (newDb: ERPDatabase) => {
    setDb(newDb);
    dbService.saveDatabase(newDb);

    setIsSyncing(true);
    const status = await saveStateToSupabase(newDb);
    setSyncStatus(status);
    setIsSyncing(false);
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    const status = await saveStateToSupabase(db);
    setSyncStatus(status);
    setIsSyncing(false);
  };

  // Render correct main module based on active tab
  const renderActiveView = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <DashboardView
            db={db}
            selectedUnit={selectedUnit}
            setActiveTab={setActiveTab}
          />
        );
      case "master":
        return (
          <MasterDataView
            db={db}
            setDb={handleSetDb}
            selectedUnit={selectedUnit}
            userRole={userRole}
          />
        );
      case "keuangan":
        return (
          <KeuanganView
            db={db}
            setDb={handleSetDb}
            selectedUnit={selectedUnit}
            userRole={userRole}
          />
        );
      case "akuntansi":
        return (
          <AkuntansiView
            db={db}
            selectedUnit={selectedUnit}
            userRole={userRole}
          />
        );
      case "aset":
        return (
          <AsetPayrollView
            db={db}
            setDb={handleSetDb}
            selectedUnit={selectedUnit}
            userRole={userRole}
            initialSubTab="aset"
          />
        );
      case "persediaan":
        return (
          <PersediaanView
            db={db}
            setDb={handleSetDb}
            selectedUnit={selectedUnit}
            userRole={userRole}
          />
        );
      case "penjualan":
        return (
          <PembelianPenjualanView
            db={db}
            setDb={handleSetDb}
            selectedUnit={selectedUnit}
            userRole={userRole}
          />
        );
      case "penggajian":
        return (
          <AsetPayrollView
            db={db}
            setDb={handleSetDb}
            selectedUnit={selectedUnit}
            userRole={userRole}
            initialSubTab="payroll"
          />
        );
      case "simpanpinjam":
        return (
          <SimpanPinjamView
            db={db}
            setDb={handleSetDb}
            selectedUnit={selectedUnit}
            userRole={userRole}
          />
        );
      case "administrasi":
        return (
          <AdministrasiView
            db={db}
            setDb={handleSetDb}
            selectedUnit={selectedUnit}
            userRole={userRole}
          />
        );
      case "dokumentasi":
        return (
          <DokumentasiView
            db={db}
            setDb={handleSetDb}
            selectedUnit={selectedUnit}
            userRole={userRole}
          />
        );
      case "shu":
        return (
          <SHUAnalysisView
            db={db}
            setDb={handleSetDb}
            selectedUnit={selectedUnit}
            userRole={userRole}
          />
        );
      default:
        return (
          <DashboardView
            db={db}
            selectedUnit={selectedUnit}
            setActiveTab={setActiveTab}
          />
        );
    }
  };

  return (
    <div className="flex bg-slate-100 min-h-screen text-slate-900 font-sans antialiased overflow-hidden">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        userRole={userRole}
      />

      {/* Main Container Viewport */}
      <div className="flex-1 flex flex-col min-h-screen overflow-y-auto">
        {/* Top Header Controls bar */}
        <Header
          units={db.units}
          selectedUnit={selectedUnit}
          setSelectedUnit={setSelectedUnit}
          userRole={userRole}
          setUserRole={setUserRole}
          selectedUserUnit={selectedUserUnit}
          setSelectedUserUnit={setSelectedUserUnit}
          db={db}
          onStateLoaded={handleSetDb}
          syncStatus={syncStatus}
          isSyncing={isSyncing}
          onManualSync={handleManualSync}
        />

        {/* Content Panel Frame */}
        <main className="p-6 md:p-8 flex-1 space-y-6 max-w-7xl w-full mx-auto pb-12">
          {renderActiveView()}
        </main>
      </div>
    </div>
  );
}
