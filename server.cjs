var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_dotenv = __toESM(require("dotenv"), 1);
var import_genai = require("@google/genai");
var import_supabase_js = require("@supabase/supabase-js");
import_dotenv.default.config();
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json({ limit: "10mb" }));
var supabaseClient = null;
function getSupabaseClient() {
  if (supabaseClient) return supabaseClient;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key || url === "MY_SUPABASE_URL" || key === "MY_SUPABASE_ANON_KEY") {
    return null;
  }
  let cleanUrl = url.trim();
  if (cleanUrl.endsWith("/rest/v1/")) {
    cleanUrl = cleanUrl.substring(0, cleanUrl.length - 9);
  } else if (cleanUrl.endsWith("/rest/v1")) {
    cleanUrl = cleanUrl.substring(0, cleanUrl.length - 8);
  } else if (cleanUrl.endsWith("/")) {
    cleanUrl = cleanUrl.substring(0, cleanUrl.length - 1);
  }
  supabaseClient = (0, import_supabase_js.createClient)(cleanUrl, key.trim());
  return supabaseClient;
}
app.get("/api/supabase/config", (req, res) => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  const isConfigured = !!(url && key && url !== "MY_SUPABASE_URL" && key !== "MY_SUPABASE_ANON_KEY");
  res.json({
    configured: isConfigured,
    url: isConfigured ? url : void 0
  });
});
app.get("/api/supabase/state", async (req, res) => {
  const client = getSupabaseClient();
  if (!client) {
    return res.json({
      success: false,
      error: "Supabase belum terkonfigurasi di panel Secrets atau .env"
    });
  }
  try {
    const { data, error } = await client.from("bumdes_kv").select("value, updated_at").eq("key", "BUMDES_ERP_DATABASE_V1").maybeSingle();
    if (error) {
      if (error.code === "42P01" || error.message?.toLowerCase().includes("relation") || error.message?.toLowerCase().includes("does not exist")) {
        return res.json({
          success: false,
          needsTableCreation: true,
          error: "Tabel 'bumdes_kv' belum dibuat di database Supabase Anda.",
          sql: `create table if not exists bumdes_kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table bumdes_kv disable row level security;`
        });
      }
      return res.status(500).json({ success: false, error: error.message });
    }
    const row = data;
    return res.json({ success: true, data: row?.value || null, updatedAt: row?.updated_at || null });
  } catch (err) {
    console.error("Supabase GET Error:", err);
    return res.status(500).json({ success: false, error: err?.message || "Kesalahan server internal" });
  }
});
app.post("/api/supabase/state", async (req, res) => {
  const client = getSupabaseClient();
  if (!client) {
    return res.json({
      success: false,
      error: "Supabase belum terkonfigurasi di panel Secrets atau .env"
    });
  }
  const { state } = req.body;
  if (!state) {
    return res.status(400).json({ success: false, error: "Data state harus dilampirkan" });
  }
  try {
    const { error } = await client.from("bumdes_kv").upsert({
      key: "BUMDES_ERP_DATABASE_V1",
      value: state,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    if (error) {
      if (error.code === "42P01" || error.message?.toLowerCase().includes("relation") || error.message?.toLowerCase().includes("does not exist")) {
        return res.json({
          success: false,
          needsTableCreation: true,
          error: "Tabel 'bumdes_kv' belum dibuat di database Supabase Anda.",
          sql: `create table if not exists bumdes_kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table bumdes_kv disable row level security;`
        });
      }
      return res.status(500).json({ success: false, error: error.message });
    }
    return res.json({ success: true, message: "Sinkronisasi ke Supabase berhasil!" });
  } catch (err) {
    console.error("Supabase POST Error:", err);
    return res.status(500).json({ success: false, error: err?.message || "Kesalahan server internal" });
  }
});
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
});
app.post("/api/analyze", async (req, res) => {
  const { dataSummary } = req.body;
  if (!dataSummary) {
    return res.status(400).json({ error: "Data Summary is required" });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return res.json({
      success: true,
      isFallback: true,
      analysis: `### \u{1F4CA} [FALLBACK ANALISA] ANALISIS KELAYAKAN USAHA 3 TAHUN (SISTEM ATURAN MANDIRI)
**SISTEM INFORMASI BUMDes GIRI MAKMUR**

*Catatan: Deteksi kunci API Gemini belum terkonfigurasi di Panel Secrets. Laporan ini dibuat secara otomatis menggunakan kalkulator finansial terintegrasi.*

---

#### 1. Ringkasan Tren Keuangan saat ini:
* **Total Aset BUMDes**: Rp ${dataSummary.totalAset.toLocaleString("id-ID")}
* **Total Kas & Bank**: Rp ${dataSummary.totalKasBank.toLocaleString("id-ID")}
* **Total Piutang Berjalan**: Rp ${dataSummary.totalPiutang.toLocaleString("id-ID")}
* **Total Laba Bersih Tahunan**: Rp ${dataSummary.labaBersih.toLocaleString("id-ID")}

---

#### 2. Proyeksi Pertumbuhan 3 Tahun (Estimasi Konservatif +15% per tahun):
* **Tahun 1 (Sekarang)**:
  * Pendapatan: Rp ${dataSummary.totalPendapatan.toLocaleString("id-ID")}
  * Pengeluaran: Rp ${dataSummary.totalPengeluaran.toLocaleString("id-ID")}
  * Laba Bersih: Rp ${dataSummary.labaBersih.toLocaleString("id-ID")}
* **Tahun 2 (Proyeksi)**:
  * Pendapatan: Rp ${(dataSummary.totalPendapatan * 1.15).toLocaleString("id-ID")}
  * Pengeluaran: Rp ${(dataSummary.totalPengeluaran * 1.08).toLocaleString("id-ID")}
  * Estimasi Laba Bersih: Rp ${(dataSummary.labaBersih * 1.25).toLocaleString("id-ID")}
* **Tahun 3 (Proyeksi)**:
  * Pendapatan: Rp ${(dataSummary.totalPendapatan * 1.32).toLocaleString("id-ID")}
  * Pengeluaran: Rp ${(dataSummary.totalPengeluaran * 1.16).toLocaleString("id-ID")}
  * Estimasi Laba Bersih: Rp ${(dataSummary.labaBersih * 1.55).toLocaleString("id-ID")}

---

#### 3. Indikator Kelayakan Finansial:
* **Net Profit Margin (NPM)**: ${(dataSummary.labaBersih / (dataSummary.totalPendapatan || 1) * 100).toFixed(2)}%
* **Return on Investment (ROI)**: ${(dataSummary.labaBersih / (dataSummary.totalAset || 1) * 100).toFixed(2)}%
* **Payback Period**: ${(dataSummary.totalAset / (dataSummary.labaBersih || 1)).toFixed(1)} Tahun
* **Rekomendasi Kondisi Usaha**: **${dataSummary.labaBersih > 1e7 ? "LAYAK & SEHAT (KONDISI BAIK)" : "CUKUP (PERLU PERHATIAN KHUSUS)"}**

---

#### 4. Rekomendasi Strategis untuk Pengurus BUMDes:
1. **Unit Toko Desa**: Optimalkan persediaan sembako dan kurangi piutang macet pelanggan melalui skema penagihan terjadwal.
2. **Unit Air Bersih**: Lakukan perluasan sambungan rumah tangga di Dusun Sendang untuk meningkatkan pendapatan berulang (recurring revenue).
3. **Unit Simpan Pinjam**: Perketat evaluasi kredit kelayakan sebelum pencairan untuk mempertahankan denda/kredit bermasalah di bawah 1%.
4. **Administrasi & LPJ**: Teruskan pengunggahan laporan pertanggungjawaban terpadu demi menjaga akuntabilitas publik dan transparansi desa.

*Untuk mendapatkan analisis narasi mendalam yang dibuat penuh oleh AI, silakan masukkan **GEMINI_API_KEY** yang valid di panel **Settings > Secrets** di sebelah kanan atas Google AI Studio.*`
    });
  }
  try {
    const ai = new import_genai.GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
    const prompt = `Bertindaklah sebagai Financial Analyst Senior, Ahli ERP, dan Konsultan BUMDes Indonesia dengan pengalaman lebih dari 20 tahun.
Buat laporan Analisis Kelayakan Usaha, Proyeksi Keuangan 3 Tahun, dan Rekomendasi Bisnis formal berbasis data keuangan aktual BUMDes Giri Makmur berikut:

--- DATA KEUANGAN AKTUAL BUMDES ---
- Total Aset: Rp ${dataSummary.totalAset.toLocaleString("id-ID")}
- Total Saldo Kas & Bank: Rp ${dataSummary.totalKasBank.toLocaleString("id-ID")}
- Total Piutang Aktif: Rp ${dataSummary.totalPiutang.toLocaleString("id-ID")}
- Total Hutang Aktif: Rp ${dataSummary.totalHutang.toLocaleString("id-ID")}
- Total Pendapatan Operasional: Rp ${dataSummary.totalPendapatan.toLocaleString("id-ID")}
- Total Pengeluaran Operasional: Rp ${dataSummary.totalPengeluaran.toLocaleString("id-ID")}
- Laba Bersih Saat Ini (SHU Berjalan): Rp ${dataSummary.labaBersih.toLocaleString("id-ID")}
- Jumlah Unit Usaha Aktif: ${dataSummary.jumlahUnitUsaha} unit (Unit Toko, Air Bersih, Simpan Pinjam, Jasa Wisata)
- Jumlah Anggota Aktif: ${dataSummary.jumlahAnggota} orang
- Jumlah Pegawai: ${dataSummary.jumlahPegawai} orang

--- KETENTUAN OUTPUT ---
1. Tulis laporan sepenuhnya dalam Bahasa Indonesia formal, profesional, mendalam, taktis, dan mudah dipahami oleh Pengurus BUMDes, Kepala Desa, dan Dewan Pengawas.
2. Hitung rasio keuangan penting: Net Profit Margin (NPM), Return on Investment (ROI), Break Even Point (BEP) estimasi, dan Payback Period.
3. Buat rincian proyeksi pendapatan, pengeluaran, dan laba bersih untuk Tahun Ke-1, Tahun Ke-2, dan Tahun Ke-3 (tunjukkan hitungan perkiraan dalam rupiah).
4. Berikan kesimpulan status kelayakan usaha (Sangat Layak, Layak, Perlu Perhatian, atau Tidak Layak).
5. Berikan minimal 4 rekomendasi taktis terperinci untuk masing-masing Unit Usaha dan Tata Kelola Keuangan BUMDes.
6. Gunakan format Markdown yang rapi dengan heading, bullet points, dan penekanan tebal (bold). Jangan gunakan format HTML.`;
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        temperature: 0.7
      }
    });
    res.json({
      success: true,
      isFallback: false,
      analysis: response.text || "Tidak ada analisis yang dihasilkan."
    });
  } catch (error) {
    console.error("Gemini API Error in backend:", error);
    res.status(500).json({ error: error?.message || "Gagal melakukan analisis menggunakan AI." });
  }
});
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
    console.log("Vite development server loaded as middleware.");
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
    console.log("Serving static production assets from dist/.");
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BUMDes Giri Makmur Server running at http://0.0.0.0:${PORT}`);
  });
}
startServer();
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
//# sourceMappingURL=server.cjs.map
