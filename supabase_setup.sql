-- ==========================================
-- SQL Setup Script for ERP BUMDes Database
-- Table: bumdes_kv (Key-Value Store)
-- Description: Table for storing the JSONB serialized state of the entire BUMDes ERP.
-- ==========================================

-- 1. Create the key-value store table
CREATE TABLE IF NOT EXISTS bumdes_kv (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Configure Row Level Security (RLS)
-- If you want anyone with the anon key to read/write state (convenient for prototyping & sandbox environments):
ALTER TABLE bumdes_kv DISABLE ROW LEVEL SECURITY;

-- 3. Grant API Access Permissions (Fixes "permission denied for table")
-- Memberikan hak akses penuh kepada role API bawaan Supabase
GRANT ALL ON TABLE bumdes_kv TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 4. [OPTIONAL] Alternative Secure RLS Policies (uncomment if you want to enable security rules instead of disabling RLS):
-- ALTER TABLE bumdes_kv ENABLE ROW LEVEL SECURITY;
-- 
-- CREATE POLICY "Allow public read access" 
-- ON bumdes_kv FOR SELECT 
-- USING (true);
-- 
-- CREATE POLICY "Allow public insert/update access" 
-- ON bumdes_kv FOR ALL 
-- USING (true) 
-- WITH CHECK (true);

-- ==========================================
-- Cara Penggunaan di Supabase:
-- 1. Masuk ke Dashboard Supabase Anda (https://supabase.com).
-- 2. Pilih Project Anda (miixwcgxojgjminobkoy).
-- 3. Klik menu "SQL Editor" di panel sebelah kiri.
-- 4. Klik "New Query" / "New blank query".
-- 5. Salin dan tempel (paste) seluruh query di atas ke dalam editor.
-- 6. Klik tombol "Run" di kanan bawah editor.
-- 7. Setelah sukses, database siap digunakan untuk sinkronisasi cloud real-time!
-- ==========================================
