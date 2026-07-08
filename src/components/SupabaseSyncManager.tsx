import React, { useState, useEffect, useRef } from "react";
import { Database, CloudLightning, RefreshCw, Check, AlertCircle, Copy, ExternalLink, HardDrive } from "lucide-react";
import { ERPDatabase } from "../utils/db";

interface SupabaseSyncManagerProps {
  db: ERPDatabase;
  onStateLoaded: (cloudDb: ERPDatabase) => void;
  onForceSync: () => Promise<void>;
}

export default function SupabaseSyncManager({ db, onStateLoaded, onForceSync }: SupabaseSyncManagerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isConfigured, setIsConfigured] = useState(false);
  const [url, setUrl] = useState<string>("");
  const [syncStatus, setSyncStatus] = useState<"idle" | "loading" | "syncing" | "success" | "error" | "table_missing">("idle");
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [sqlCode, setSqlCode] = useState<string>("");
  const [copied, setCopied] = useState(false);

  // Prevent initial mount trigger from auto-saving
  const isFirstMount = useRef(true);
  // Debounce saving timer
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Check Server Configuration on Mount
  useEffect(() => {
    checkConfig();
  }, []);

  const checkConfig = async () => {
    try {
      const res = await fetch("/api/supabase/config");
      const data = await res.json();
      if (data.configured) {
        setIsConfigured(true);
        setUrl(data.url || "");
        // If configured, check for state and initial sync
        fetchCloudState();
      } else {
        setIsConfigured(false);
      }
    } catch (e) {
      console.error("Config check failed", e);
      setIsConfigured(false);
    }
  };

  // 2. Fetch State from Cloud
  const fetchCloudState = async (silent = false) => {
    if (!silent) setSyncStatus("loading");
    try {
      const res = await fetch("/api/supabase/state");
      const data = await res.json();
      
      if (!data.success) {
        if (data.needsTableCreation) {
          setSyncStatus("table_missing");
          setSqlCode(data.sql || "");
          setErrorMessage(data.error);
        } else {
          setSyncStatus("error");
          setErrorMessage(data.error || "Gagal menghubungi Supabase");
        }
        return;
      }

      setSyncStatus("idle");
      if (data.data) {
        // Cloud state found!
        const cloudDb: ERPDatabase = data.data;
        const cloudTime = data.updatedAt ? new Date(data.updatedAt).getTime() : 0;
        
        // Read local storage saved timestamp if any, or just check
        const localSaved = localStorage.getItem("BUMDES_ERP_DATABASE_V1_TIMESTAMP");
        const localTime = localSaved ? parseInt(localSaved) : 0;

        setLastSynced(data.updatedAt ? new Date(data.updatedAt).toLocaleString("id-ID") : "Baru saja");

        // If cloud data is newer or local is initial, prompt or sync automatically
        if (cloudTime > localTime) {
          if (confirm(`🔄 Data Cloud Terdeteksi Lebih Baru!\n\nSupabase Cloud memiliki data per tanggal ${new Date(cloudTime).toLocaleString("id-ID")}.\nData lokal Anda terakhir diperbarui: ${localTime ? new Date(localTime).toLocaleString("id-ID") : "Awal"}.\n\nApakah Anda ingin memuat data dari Supabase Cloud?`)) {
            onStateLoaded(cloudDb);
            localStorage.setItem("BUMDES_ERP_DATABASE_V1_TIMESTAMP", cloudTime.toString());
            alert("✓ Berhasil memuat data terbaru dari Supabase Cloud!");
          }
        }
      } else {
        // No state in cloud yet, let's sync local state to cloud as initialization
        triggerCloudSave(db, true);
      }
    } catch (e: any) {
      console.error("Fetch state failed", e);
      setSyncStatus("error");
      setErrorMessage(e.message || "Gagal mengambil data dari server proxy.");
    }
  };

  // 3. Trigger Save State to Cloud
  const triggerCloudSave = async (stateToSave: ERPDatabase, isInitial = false) => {
    setSyncStatus("syncing");
    try {
      const res = await fetch("/api/supabase/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: stateToSave })
      });
      const data = await res.json();
      if (data.success) {
        setSyncStatus("success");
        const now = new Date();
        setLastSynced(now.toLocaleString("id-ID"));
        localStorage.setItem("BUMDES_ERP_DATABASE_V1_TIMESTAMP", now.getTime().toString());
        setTimeout(() => setSyncStatus("idle"), 3000);
      } else {
        if (data.needsTableCreation) {
          setSyncStatus("table_missing");
          setSqlCode(data.sql || "");
          setErrorMessage(data.error);
        } else {
          setSyncStatus("error");
          setErrorMessage(data.error || "Gagal menyimpan data");
        }
      }
    } catch (e: any) {
      console.error("Save state failed", e);
      setSyncStatus("error");
      setErrorMessage(e.message || "Gagal melakukan sinkronisasi");
    }
  };

  // 4. Autosave logic on DB state changes (debounced)
  useEffect(() => {
    if (!isConfigured) return;
    
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    setSyncStatus("syncing");
    saveTimeoutRef.current = setTimeout(() => {
      triggerCloudSave(db);
    }, 2000); // 2 seconds debounce

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [db, isConfigured]);

  const handleCopySql = () => {
    navigator.clipboard.writeText(sqlCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleManualSync = async () => {
    setSyncStatus("syncing");
    await triggerCloudSave(db);
  };

  return (
    <div className="relative font-sans text-xs">
      {/* Sync Badge Trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-all shadow-sm ${
          !isConfigured
            ? "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
            : syncStatus === "syncing"
            ? "bg-blue-50 border-blue-200 text-blue-700 animate-pulse"
            : syncStatus === "loading"
            ? "bg-indigo-50 border-indigo-200 text-indigo-700 animate-pulse"
            : syncStatus === "error" || syncStatus === "table_missing"
            ? "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100/80 animate-bounce"
            : "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100/80"
        }`}
        title="Status Database Supabase"
      >
        <Database size={13} className={syncStatus === "syncing" || syncStatus === "loading" ? "animate-spin" : ""} />
        <span className="hidden sm:inline">
          {!isConfigured ? "Supabase Offline" : syncStatus === "syncing" ? "Menyinkronkan..." : syncStatus === "table_missing" ? "Konfigurasi Tabel" : "Supabase Cloud Aktif"}
        </span>
        <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
      </button>

      {/* Sync Dropdown / Dialog Overlay */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 shadow-xl rounded-xl p-4 z-50 space-y-4 text-slate-700 animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h5 className="font-display font-bold text-slate-900 flex items-center gap-1.5">
              <CloudLightning className="text-emerald-500" size={15} /> Database Cloud Supabase
            </h5>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-slate-600 font-bold font-mono text-xs"
            >
              &times;
            </button>
          </div>

          {/* Configuration State */}
          <div className="space-y-3">
            {!isConfigured ? (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                <p className="font-medium text-slate-600 text-[11px]">
                  Kredensial Supabase terdeteksi, tetapi server belum di-restart atau nilai kredensial tidak valid.
                </p>
                <div className="text-[10px] text-slate-400 leading-relaxed bg-white p-2 border border-slate-100 rounded">
                  <span className="font-bold text-slate-500">Petunjuk:</span> Kredensial Anda telah disimpan di file <span className="font-mono">.env</span>. Silakan restart dev server Anda jika belum tersambung secara instan.
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Connected Stats */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium text-[10px]">Project ID:</span>
                    <span className="font-mono text-[10px] font-bold text-slate-700">miixwcgxojgjminobkoy</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium text-[10px]">Engine Status:</span>
                    <span className="font-bold text-emerald-700 flex items-center gap-1">
                      <Check size={11} /> ONLINE (Active Sync)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium text-[10px]">Update Terakhir:</span>
                    <span className="font-mono font-bold text-slate-700 text-[10px]">
                      {lastSynced || "Sedang memuat..."}
                    </span>
                  </div>
                </div>

                {/* Status-specific Alerts */}
                {syncStatus === "table_missing" && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-lg space-y-2">
                    <p className="font-bold flex items-center gap-1 text-[11px]">
                      <AlertCircle size={13} className="text-amber-500" /> Tabel Belum Ada di Supabase!
                    </p>
                    <p className="text-[10px] text-amber-800 leading-relaxed font-medium">
                      Silakan masuk ke Dashboard Supabase Anda, buka **SQL Editor**, buat query baru, tempel kode di bawah ini, lalu jalankan (**Run**):
                    </p>
                    <div className="relative bg-slate-900 text-slate-300 font-mono text-[9px] p-2 rounded overflow-x-auto max-h-24">
                      <pre>{sqlCode}</pre>
                      <button
                        onClick={handleCopySql}
                        className="absolute top-1 right-1 bg-slate-800 hover:bg-slate-700 text-white px-1.5 py-0.5 rounded text-[9px] border border-slate-700 flex items-center gap-0.5"
                      >
                        <Copy size={9} /> {copied ? "Tersalin!" : "Salin"}
                      </button>
                    </div>
                  </div>
                )}

                {syncStatus === "error" && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-lg text-[11px] font-semibold space-y-1">
                    <p className="font-bold flex items-center gap-1">
                      <AlertCircle size={13} className="text-rose-500" /> Gagal Sinkronisasi
                    </p>
                    <p className="text-[10px] text-rose-600 font-medium font-mono">{errorMessage}</p>
                  </div>
                )}

                {/* Manual triggers */}
                <div className="grid grid-cols-2 gap-2 pt-1 font-bold">
                  <button
                    onClick={() => fetchCloudState()}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors border border-slate-200 cursor-pointer"
                  >
                    <RefreshCw size={12} className={syncStatus === "loading" ? "animate-spin" : ""} /> Muat Cloud
                  </button>
                  <button
                    onClick={handleManualSync}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white p-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                  >
                    <Database size={12} className={syncStatus === "syncing" ? "animate-spin" : ""} /> Simpan Cloud
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer branding */}
          <div className="border-t border-slate-100 pt-2 text-[10px] font-medium text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1 text-slate-400">
              <HardDrive size={11} className="text-slate-300" /> Storage Lokal Aktif
            </span>
            <a
              href="https://supabase.com"
              target="_blank"
              rel="noreferrer"
              className="text-emerald-600 hover:underline flex items-center gap-0.5 font-bold"
            >
              Supabase <ExternalLink size={9} />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
