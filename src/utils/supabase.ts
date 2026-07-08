import { ERPDatabase } from "./db";

export interface SyncStatus {
  connected: boolean;
  tableExists: boolean;
  lastSynced: string | null;
  error: string | null;
}

export async function loadStateFromSupabase(): Promise<{ data: ERPDatabase | null; status: SyncStatus }> {
  try {
    const res = await fetch("/api/supabase/state");
    const data = await res.json();
    
    if (data.success) {
      return {
        data: data.data,
        status: {
          connected: true,
          tableExists: true,
          lastSynced: data.updatedAt ? new Date(data.updatedAt).toLocaleString("id-ID") : "Baru saja",
          error: null
        }
      };
    } else {
      return {
        data: null,
        status: {
          connected: !data.needsTableCreation,
          tableExists: !data.needsTableCreation,
          lastSynced: null,
          error: data.error || "Gagal memuat data dari Supabase."
        }
      };
    }
  } catch (error: any) {
    return {
      data: null,
      status: {
        connected: false,
        tableExists: false,
        lastSynced: null,
        error: error.message || "Gagal menghubungi server proxy."
      }
    };
  }
}

export async function saveStateToSupabase(state: ERPDatabase): Promise<SyncStatus> {
  try {
    const res = await fetch("/api/supabase/state", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ state })
    });
    const data = await res.json();
    
    if (data.success) {
      return {
        connected: true,
        tableExists: true,
        lastSynced: new Date().toLocaleString("id-ID"),
        error: null
      };
    } else {
      return {
        connected: !data.needsTableCreation,
        tableExists: !data.needsTableCreation,
        lastSynced: null,
        error: data.error || "Gagal menyimpan data ke Supabase."
      };
    }
  } catch (error: any) {
    return {
      connected: false,
      tableExists: false,
      lastSynced: null,
      error: error.message || "Gagal menghubungi server proxy."
    };
  }
}
