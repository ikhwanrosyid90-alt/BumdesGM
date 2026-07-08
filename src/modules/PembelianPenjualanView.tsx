/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { ERPDatabase, dbService } from "../utils/db";
import { BarangInventory, TransaksiKeuangan, JurnalEntry, Role } from "../types";
import {
  ShoppingCart,
  Plus,
  Trash2,
  FileCheck,
  Search,
  Users,
  Percent,
  CheckCircle,
  FileText,
  Truck
} from "lucide-react";

interface TradeProps {
  db: ERPDatabase;
  setDb: (db: ERPDatabase) => void;
  selectedUnit: string;
  userRole: Role;
}

export default function PembelianPenjualanView({
  db,
  setDb,
  selectedUnit,
  userRole
}: TradeProps) {
  const [activeSubTab, setActiveSubTab] = useState<"penjualan" | "pembelian">("penjualan");

  // Invoice State
  const [invoiceCart, setInvoiceCart] = useState<{ id: string; qty: number }[]>([
    { id: "inv_001", qty: 2 } // pre-filled for nice UX
  ]);
  const [invoiceCustomer, setInvoiceCustomer] = useState("Bpk. Joko (Kios Tani)");
  const [invoiceTerm, setInvoiceTerm] = useState<"TUNAI" | "KREDIT">("TUNAI");

  // Purchase Order State
  const [poForm, setPoForm] = useState({
    barangId: "inv_001",
    qty: 50,
    supplier: "PT Pupuk Sriwidjaja (Pusri)",
    term: "KREDIT" as "TUNAI" | "KREDIT"
  });

  const canModify = useMemo(() => {
    return userRole === Role.ADMIN || userRole === Role.PENGURUS || (userRole === Role.KEPALA_UNIT && selectedUnit === "toko");
  }, [userRole, selectedUnit]);

  // Invoice calculations
  const invoiceSummary = useMemo(() => {
    let subtotal = 0;
    invoiceCart.forEach((item) => {
      const dbItem = db.inventory.find((i) => i.id === item.id);
      if (dbItem) {
        subtotal += dbItem.hargaJual * item.qty;
      }
    });
    const ppn = subtotal * 0.11; // Standard 11% Indonesian VAT
    return {
      subtotal,
      ppn,
      total: subtotal + ppn
    };
  }, [invoiceCart, db.inventory]);

  // Invoice Cart handlers
  const handleAddCartItem = () => {
    const available = db.inventory.find((i) => !invoiceCart.some((c) => c.id === i.id));
    if (available) {
      setInvoiceCart([...invoiceCart, { id: available.id, qty: 1 }]);
    } else {
      alert("Seluruh SKU persediaan sudah dimasukkan ke dalam keranjang.");
    }
  };

  const handleRemoveCartItem = (idx: number) => {
    setInvoiceCart(invoiceCart.filter((_, i) => i !== idx));
  };

  const handleUpdateCartQty = (idx: number, qty: number) => {
    if (qty < 1) return;
    const updated = [...invoiceCart];
    const targetItem = db.inventory.find((i) => i.id === updated[idx].id);
    if (targetItem && qty > targetItem.stok) {
      alert(`Stok tidak mencukupi. Stok maksimal: ${targetItem.stok} pcs`);
      return;
    }
    updated[idx].qty = qty;
    setInvoiceCart(updated);
  };

  // Submit Invoice billing & triggers real-time stock/accounting mutations
  const handlePostInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      alert("🔐 Hak Akses Terbatas untuk memproses Invoice.");
      return;
    }
    if (invoiceCart.length === 0) {
      alert("Keranjang belanja masih kosong.");
      return;
    }

    const todayStr = "2026-07-08";
    const invoiceNo = `INV-TKO-${Math.floor(1000 + Math.random() * 9000)}`;
    const txId = `tx_inv_${Date.now()}`;

    // 1. DRAFT LEDGER TRANSAKSI KAS
    const newTx: TransaksiKeuangan = {
      id: txId,
      tanggal: todayStr,
      noKwitansi: invoiceNo,
      tipe: "MASUK",
      kategori: "PENJUALAN",
      jumlah: invoiceSummary.total,
      keterangan: `Penjualan Invoice ${invoiceNo} ke ${invoiceCustomer}`,
      unitUsahaId: "toko",
      metodePembayaran: invoiceTerm,
      sumberRekening: invoiceTerm === "TUNAI" ? "Kas Unit Toko" : "Piutang Usaha Toko",
      lampiran: [`Invoice_${invoiceNo}.pdf`]
    };

    // 2. DEPLETE SKU STOCK INVENTORY + LOG CART CARDS
    const updatedInventory = db.inventory.map((item) => {
      const cartItem = invoiceCart.find((c) => c.id === item.id);
      if (cartItem) {
        return {
          ...item,
          stok: item.stok - cartItem.qty
        };
      }
      return item;
    });

    const newInventoryLogs = invoiceCart.map((cartItem) => {
      const item = db.inventory.find((i) => i.id === cartItem.id);
      return {
        id: `log_inv_${Date.now()}_${cartItem.id}`,
        barangId: cartItem.id,
        tanggal: todayStr,
        tipe: "OUT" as const,
        jumlah: cartItem.qty,
        keterangan: `Penjualan Invoice ${invoiceNo} ke ${invoiceCustomer}`,
        operator: "Ikhwan Rosyid"
      };
    });

    // 3. GENERATE ACCURATE DOUBLE ENTRY GENERAL JOURNAL
    const journalId = `jr_inv_${Date.now()}`;
    const jrNo = `JR-SLS-${Math.floor(100 + Math.random() * 900)}`;

    // Debit Account: 11102 (Kas Toko) if Cash, or 11301 (Piutang Dagang) if Credit
    const debitCoa = invoiceTerm === "TUNAI" ? "11102" : "11301";

    const journalDebit: JurnalEntry = {
      id: `${journalId}_db`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: invoiceNo,
      keterangan: `Penjualan Invoice ${invoiceNo} ke ${invoiceCustomer}`,
      unitUsahaId: "toko",
      coaCode: debitCoa,
      debet: invoiceSummary.total,
      kredit: 0,
      posted: true
    };

    // Credit Account: 41101 (Pendapatan Toko)
    const journalKredit: JurnalEntry = {
      id: `${journalId}_kr`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: invoiceNo,
      keterangan: `Penjualan Invoice ${invoiceNo} ke ${invoiceCustomer}`,
      unitUsahaId: "toko",
      coaCode: "41101",
      debet: 0,
      kredit: invoiceSummary.total,
      posted: true
    };

    // Cost of Goods Sold (COGS / HPP) transaction automatic drafting
    let totalHpp = 0;
    invoiceCart.forEach((item) => {
      const dbItem = db.inventory.find((i) => i.id === item.id);
      if (dbItem) {
        totalHpp += dbItem.hargaBeli * item.qty;
      }
    });

    const journalHppDebit: JurnalEntry = {
      id: `${journalId}_hpp_db`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: invoiceNo,
      keterangan: `HPP Jurnal Penjualan ${invoiceNo}`,
      unitUsahaId: "toko",
      coaCode: "51401", // Beban HPP
      debet: totalHpp,
      kredit: 0,
      posted: true
    };

    const journalHppKredit: JurnalEntry = {
      id: `${journalId}_hpp_kr`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: invoiceNo,
      keterangan: `Kredit Persediaan Jurnal Penjualan ${invoiceNo}`,
      unitUsahaId: "toko",
      coaCode: "11401", // Persediaan Barang Dagang
      debet: 0,
      kredit: totalHpp,
      posted: true
    };

    // Update balances of COA Accounts
    const updatedCoa = db.coa.map((acc) => {
      if (acc.code === debitCoa) {
        return { ...acc, balance: acc.balance + invoiceSummary.total };
      }
      if (acc.code === "41101") {
        return { ...acc, balance: acc.balance + invoiceSummary.total };
      }
      if (acc.code === "51401") {
        return { ...acc, balance: acc.balance + totalHpp };
      }
      if (acc.code === "11401") {
        return { ...acc, balance: acc.balance - totalHpp };
      }
      return acc;
    });

    const newDb: ERPDatabase = {
      ...db,
      transaksi: [newTx, ...db.transaksi],
      inventory: updatedInventory,
      inventoryLog: [...newInventoryLogs, ...db.inventoryLog],
      jurnal: [...db.jurnal, journalDebit, journalKredit, journalHppDebit, journalHppKredit],
      coa: updatedCoa
    };

    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity(
      "Ikhwan Rosyid",
      userRole,
      `Menerbitkan Invoice ${invoiceNo}: Rp ${invoiceSummary.total.toLocaleString("id-ID")}`,
      "Trade"
    );

    alert(`🎉 Invoice ${invoiceNo} berhasil diterbitkan & saldo keuangan beserta stok barang terupdate otomatis!`);
    setInvoiceCart([]);
  };

  // Submit Purchase Order (PO) to Restock
  const handlePostPO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) {
      alert("🔐 Hak Akses Terbatas untuk memesan restock.");
      return;
    }

    const todayStr = "2026-07-08";
    const poNo = `PO-TKO-${Math.floor(1000 + Math.random() * 9000)}`;
    const targetBarang = db.inventory.find((i) => i.id === poForm.barangId);
    if (!targetBarang) return;

    const totalBeli = targetBarang.hargaBeli * poForm.qty;
    const ppn = totalBeli * 0.11;
    const totalPo = totalBeli + ppn;

    // 1. ADD QUANTITY TO STOCK IMMEDIATELY
    const updatedInventory = db.inventory.map((item) =>
      item.id === poForm.barangId ? { ...item, stok: item.stok + poForm.qty } : item
    );

    const poLog = {
      id: `log_po_${Date.now()}`,
      barangId: poForm.barangId,
      tanggal: todayStr,
      tipe: "IN" as const,
      jumlah: poForm.qty,
      keterangan: `Restok Pembelian Supplier ${poForm.supplier} via PO ${poNo}`,
      operator: "Ikhwan Rosyid"
    };

    // 2. DOUBLE ENTRY JOURNALS
    const journalId = `jr_po_${Date.now()}`;
    const jrNo = `JR-PUR-${Math.floor(100 + Math.random() * 900)}`;

    // Debit: 11401 (Persediaan Barang Dagang)
    const journalDebit = {
      id: `${journalId}_db`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: poNo,
      keterangan: `Restok Pembelian SKU: ${targetBarang.sku} via PO ${poNo}`,
      unitUsahaId: "toko",
      coaCode: "11401",
      debet: totalPo,
      kredit: 0,
      posted: true
    };

    // Credit: 21101 (Hutang Dagang) if Credit, or 11102 (Kas Toko) if Cash
    const creditCoa = poForm.term === "KREDIT" ? "21101" : "11102";
    const journalKredit = {
      id: `${journalId}_kr`,
      tanggal: todayStr,
      noBukti: jrNo,
      referensi: poNo,
      keterangan: `Mengkredit Rekening Pembayaran PO ${poNo}`,
      unitUsahaId: "toko",
      coaCode: creditCoa,
      debet: 0,
      kredit: totalPo,
      posted: true
    };

    // Update balances of COA Accounts
    const updatedCoa = db.coa.map((acc) => {
      if (acc.code === "11401") {
        return { ...acc, balance: acc.balance + totalPo };
      }
      if (acc.code === creditCoa) {
        return { ...acc, balance: acc.balance + totalPo }; // Hutang increases
      }
      return acc;
    });

    const newDb: ERPDatabase = {
      ...db,
      inventory: updatedInventory,
      inventoryLog: [poLog, ...db.inventoryLog],
      jurnal: [...db.jurnal, journalDebit, journalKredit],
      coa: updatedCoa
    };

    setDb(newDb);
    dbService.saveDatabase(newDb);
    dbService.logActivity(
      "Ikhwan Rosyid",
      userRole,
      `Restok PO ${poNo}: ${poForm.qty} pcs ${targetBarang.nama}`,
      "Trade"
    );

    alert(`🎉 Purchase Order ${poNo} diterbitkan. ${poForm.qty} unit ${targetBarang.nama} sudah masuk ke Gudang Utama!`);
  };

  return (
    <div className="space-y-6 fade-in p-1">
      {/* Sub tabs controllers */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto no-print">
        <button
          onClick={() => setActiveSubTab("penjualan")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "penjualan" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <ShoppingCart size={15} /> Penerbitan Invoice Penjualan (Billing)
        </button>
        <button
          onClick={() => setActiveSubTab("pembelian")}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
            activeSubTab === "pembelian" ? "border-emerald-500 text-emerald-600 font-bold" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Truck size={15} /> Purchase Order & Pembelian (Restock)
        </button>
      </div>

      {/* SUB TAB PENJUALAN */}
      {activeSubTab === "penjualan" && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left: Cart creator */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm lg:col-span-3 space-y-4">
            <h4 className="font-display font-bold text-sm text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-3">
              <ShoppingCart className="text-emerald-500" size={16} /> Kasir Kas Toko Sembako & Tani
            </h4>

            <form onSubmit={handlePostInvoice} className="space-y-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Nama Klien / Pembeli</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Koperasi Dusun"
                    value={invoiceCustomer}
                    onChange={(e) => setInvoiceCustomer(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Termin Pembayaran</label>
                  <select
                    value={invoiceTerm}
                    onChange={(e) => setInvoiceTerm(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="TUNAI">TUNAI (Cash Kasir)</option>
                    <option value="KREDIT">KREDIT (Piutang Dagang 30 Hari)</option>
                  </select>
                </div>
              </div>

              {/* Multiple Item Roster Rows inside invoice cart */}
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800">Daftar Item Belanja</span>
                  <button
                    type="button"
                    onClick={handleAddCartItem}
                    className="text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded transition-all"
                  >
                    + Tambah Item Barang
                  </button>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {invoiceCart.map((cartItem, idx) => {
                    const dbItem = db.inventory.find((i) => i.id === cartItem.id);
                    return (
                      <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between gap-3">
                        <div className="flex-1">
                          <select
                            value={cartItem.id}
                            onChange={(e) => {
                              const updated = [...invoiceCart];
                              updated[idx].id = e.target.value;
                              setInvoiceCart(updated);
                            }}
                            className="w-full bg-white border border-slate-300 rounded p-1.5 text-[11px] font-semibold text-slate-800 cursor-pointer"
                          >
                            {db.inventory.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.sku} - {item.nama} [Stok: {item.stok} pcs]
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="w-20 text-center">
                          <input
                            type="number"
                            required
                            min={1}
                            value={cartItem.qty}
                            onChange={(e) => handleUpdateCartQty(idx, Number(e.target.value))}
                            className="w-full bg-white border border-slate-300 rounded p-1.5 text-center font-mono font-bold"
                          />
                        </div>

                        <div className="w-28 text-right font-mono font-bold text-slate-800 text-[11px]">
                          Rp {dbItem ? (dbItem.hargaJual * cartItem.qty).toLocaleString("id-ID") : 0}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveCartItem(idx)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition-all shadow-md"
                >
                  Proses & Terbitkan Invoice
                </button>
              </div>
            </form>
          </div>

          {/* Right: Modern Invoice Preview Bill */}
          <div className="bg-slate-900 text-slate-100 p-5 rounded-xl border border-slate-800 shadow-xl lg:col-span-2 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <h5 className="font-display font-bold text-xs text-white">BILLING PENJUALAN</h5>
                  <p className="text-[10px] text-emerald-400 font-mono mt-0.5">BUMDes Giri Makmur</p>
                </div>
                <ShoppingCart size={18} className="text-emerald-500" />
              </div>

              <div className="space-y-2 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">Pembeli:</span>
                  <span className="font-bold text-white">{invoiceCustomer}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tipe Pembayaran:</span>
                  <span className="font-bold text-emerald-400 font-mono">{invoiceTerm}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tanggal Transaksi:</span>
                  <span className="font-mono text-white">2026-07-08</span>
                </div>
              </div>

              <div className="border-t border-b border-slate-800 py-3 space-y-1.5 text-[11px]">
                {invoiceCart.map((item, i) => {
                  const dbItem = db.inventory.find((bi) => bi.id === item.id);
                  return (
                    <div key={i} className="flex justify-between font-mono">
                      <span className="text-slate-400 font-sans">{dbItem?.nama || "Barang"} (x{item.qty})</span>
                      <span>Rp {dbItem ? (dbItem.hargaJual * item.qty).toLocaleString("id-ID") : 0}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-slate-800 pt-3 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Subtotal:</span>
                <span className="font-mono">Rp {invoiceSummary.subtotal.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">PPN Masukan (11%):</span>
                <span className="font-mono">Rp {invoiceSummary.ppn.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-emerald-400 border-t border-slate-800 pt-2.5">
                <span>TOTAL AKHIR:</span>
                <span className="font-mono text-lg">Rp {invoiceSummary.total.toLocaleString("id-ID")}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB TAB PEMBELIAN (RESTOCK PO) */}
      {activeSubTab === "pembelian" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Create Purchase order */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h4 className="font-display font-bold text-sm text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-3">
              <Truck className="text-emerald-500" size={16} /> Buat Purchase Order (PO)
            </h4>

            <form onSubmit={handlePostPO} className="space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block mb-1 font-bold">Pilih Barang Restock</label>
                <select
                  value={poForm.barangId}
                  onChange={(e) => setPoForm({ ...poForm, barangId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                >
                  {db.inventory.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama} [SKU: {item.sku} | Stok Saat Ini: {item.stok} pcs]
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-bold">Kuantitas Pembelian (Pcs)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={poForm.qty}
                    onChange={(e) => setPoForm({ ...poForm, qty: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold">Term Pembelian</label>
                  <select
                    value={poForm.term}
                    onChange={(e) => setPoForm({ ...poForm, term: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 cursor-pointer"
                  >
                    <option value="TUNAI">TUNAI (Langsung Potong Kas)</option>
                    <option value="KREDIT">KREDIT (Masuk Hutang Supplier)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">Nama Supplier</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: PT Pupuk Indonesia"
                  value={poForm.supplier}
                  onChange={(e) => setPoForm({ ...poForm, supplier: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-slate-800 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-lg transition-all shadow-md"
                >
                  Kirim PO & Terima Barang Masuk
                </button>
              </div>
            </form>
          </div>

          {/* Supplier contracts overview */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h4 className="font-display font-bold text-sm text-slate-800 border-b border-slate-100 pb-3">
              Daftar Supplier Utama
            </h4>
            <div className="space-y-3.5">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <h5 className="font-bold text-xs text-slate-900">PT Pupuk Sriwidjaja (Pusri)</h5>
                    <p className="text-[10px] text-slate-400 font-sans mt-0.5">Sektor: Saprotan & Pupuk Bersubsidi</p>
                  </div>
                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded text-[9px] font-bold font-mono">MITRA UTAMA</span>
                </div>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <h5 className="font-bold text-xs text-slate-900">Distributor Sembako Sinar Mas</h5>
                    <p className="text-[10px] text-slate-400 font-sans mt-0.5">Sektor: Sembako & Kebutuhan Rumah Tangga Desa</p>
                  </div>
                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded text-[9px] font-bold font-mono">MITRA UTAMA</span>
                </div>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <h5 className="font-bold text-xs text-slate-900">PT Pertamina Retail Regional IV</h5>
                    <p className="text-[10px] text-slate-400 font-sans mt-0.5">Sektor: Agen Gas LPG 3Kg Bersubsidi</p>
                  </div>
                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded text-[9px] font-bold font-mono">KONTRAK AKTIF</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
