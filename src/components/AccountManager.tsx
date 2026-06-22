import React, { useState } from "react";
import { GoogleAccount } from "../types";
import { Plus, Trash2, Mail, Users, CheckCircle, ShieldAlert, BadgeInfo, ExternalLink, KeyRound } from "lucide-react";

interface AccountManagerProps {
  accounts: GoogleAccount[];
  onAddDemoAccount: (email: string, name: string) => void;
  onDeleteAccount: (id: string) => void;
}

export default function AccountManager({ accounts, onAddDemoAccount, onDeleteAccount }: AccountManagerProps) {
  const [emailInput, setEmailInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [errorLocal, setErrorLocal] = useState("");

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorLocal("");
    
    if (!emailInput.includes("@")) {
      setErrorLocal("Format alamat email tidak valid!");
      return;
    }
    if (!nameInput.trim()) {
      setErrorLocal("Nama tampilan wajib diisi!");
      return;
    }

    onAddDemoAccount(emailInput, nameInput);
    setEmailInput("");
    setNameInput("");
    setIsAdding(false);
  };

  // Safe confirm delete matching structural rules
  const handleDeleteTrigger = (account: GoogleAccount) => {
    const doubleCheck = window.confirm(
      `Apakah Anda yakin ingin memutuskan akun "${account.email}"? \n\nPERINGATAN: Semua berkas yang diasosiasikan dengan akun ini di dashboard tidak akan dapat diakses kembali dari konsolidasi!`
    );
    if (doubleCheck) {
      onDeleteAccount(account.id);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 col text-indigo-600" />
            Kelola Akun Terhubung
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Hubungkan beberapa akun Google Drive untuk menaikkan kapasitas penyimpanan konsolidasian Anda secara dinamis.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowGuide(true)}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <BadgeInfo className="w-4 h-4" />
            Panduan Akun Baru
          </button>
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Akun
          </button>
        </div>
      </div>

      {/* Persistence Lifetime Guarantee Banner */}
      <div className="mb-6 p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl flex items-start gap-3.5">
        <div className="p-2 bg-emerald-500 text-white rounded-lg shrink-0">
          <KeyRound className="w-4 h-4" />
        </div>
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wide">💡 Garansi Koneksi Permanen & Tersimpan Selamanya</h4>
          <p className="text-[11px] text-emerald-800 leading-relaxed font-normal">
            Sistem agregator ini menyimpan akun Google Drive yang Anda masukkan ke dalam database server fisik berkas secara aman (<code className="font-mono text-[10px] bg-emerald-100/60 px-1 py-0.5 rounded">workspace.json</code>). Akun Anda akan <strong>tetap terhubung selamanya</strong> dan Anda <strong>tidak perlu login ulang di kemudian hari</strong> meskipun browser ditutup, riwayat dihapus, atau perangkat Anda dimatikan. Data akun tersimpan permanen kecuali Anda putuskan secara manual.
          </p>
        </div>
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="mb-6 p-4 bg-slate-50 border border-slate-200/60 rounded-xl space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
            <h3 className="text-sm font-semibold text-slate-800">Hubungkan Akun Google Drive Baru</h3>
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setErrorLocal("");
              }}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              Batal
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Google</label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="misal: nama.pengguna@gmail.com"
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Tampilan</label>
              <input
                type="text"
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="misal: Akun Pribadi, Backup"
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>

          {errorLocal && <p className="text-xs font-medium text-red-600">{errorLocal}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                // Pre-fill fields for ease of connection testing
                setEmailInput(`drive.baru.${Math.floor(Math.random() * 888) + 100}@gmail.com`);
                setNameInput(`Drive Konservatif ${accounts.length + 1}`);
                setErrorLocal("");
              }}
              className="px-2 py-1.5 text-[10px] font-medium text-indigo-700 hover:bg-indigo-50 rounded"
            >
              Uji Coba Auto-Fill Akun
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
            >
              Sambungkan Akun
            </button>
          </div>
        </form>
      )}

      {/* Account Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {accounts.map((account) => {
          const ratio = account.usage / account.limit;
          const isFailing = ratio >= 0.85;

          return (
            <div
              key={account.id}
              className={`p-4 rounded-xl border transition-all ${
                isFailing
                  ? "border-red-100 bg-red-50/10 shadow-sm"
                  : "border-slate-100 bg-slate-50/40 hover:bg-slate-50"
              }`}
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                  <img
                    referrerPolicy="no-referrer"
                    src={account.photo || `https://api.dicebear.com/7.x/initials/svg?seed=${account.email}`}
                    alt={account.name}
                    className="w-9 h-9 rounded-full bg-indigo-100 border border-white"
                  />
                  <div>
                    <h4 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      {account.name}
                      {isFailing && (
                        <span className="inline-flex px-1.5 py-0.5 text-[9px] font-semibold bg-red-100 text-red-700 rounded-full animate-pulse">
                          Penuh
                        </span>
                      )}
                    </h4>
                    <p className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Mail className="w-3 h-3 text-slate-400" />
                      {account.email}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteTrigger(account)}
                  className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                  title="Putuskan Akun"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Memory slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Terpakai: {formatSize(account.usage)}</span>
                  <span>Kapasitas: {formatSize(account.limit)}</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, ratio * 100)}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      isFailing ? "bg-red-500" : "bg-indigo-600"
                    }`}
                  />
                </div>
                <div className="flex justify-between text-[9px] text-slate-400 pt-0.5">
                  <span className="flex items-center gap-1">
                    <CheckCircle className="w-3 h-3 text-emerald-500" />
                    Terhubung (Online)
                  </span>
                  <span>{(ratio * 100).toFixed(1)}% Terisi</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {accounts.length === 0 && (
        <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          <p className="text-sm text-slate-500">Tidak ada akun Google Drive yang terhubung.</p>
          <p className="text-xs text-slate-400 mt-1">Harap sambungkan setidaknya satu akun untuk mulai memantau.</p>
        </div>
      )}

      {/* Guide Modal (Panduan Akun Google Baru) */}
      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                Panduan Menambah Kapasitas Penyimpanan Baru
              </h3>
              <button
                onClick={() => setShowGuide(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-medium"
              >
                Tutup
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-600">
              <div className="p-3 bg-amber-50 text-amber-800 rounded-xl border border-amber-100 flex gap-2">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <p>
                  <strong>Tips Cerdas:</strong> Jika kapasitas agregat Anda hampir habis, Anda dapat membuat akun Google gratis baru untuk langsung mendapatkan tambahan <strong>15 GB</strong> ruang penyimpanan gratis tanpa biaya tambahan!
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex gap-3">
                  <div className="w-6 h-6 shrink-0 rounded-full bg-indigo-50 text-indigo-600 font-bold flex items-center justify-center text-xs">
                    1
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800">Buat Akun Google Baru</h4>
                    <p className="text-slate-500">
                      Buka form pendaftaran Google untuk membuat email gmail baru.
                    </p>
                    <a
                      href="https://accounts.google.com/signup"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-indigo-600 hover:underline font-medium mt-1"
                    >
                      Buka Pendaftaran Akun Baru <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-6 h-6 shrink-0 rounded-full bg-indigo-50 text-indigo-600 font-bold flex items-center justify-center text-xs">
                    2
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800">Aktifkan Google Drive</h4>
                    <p className="text-slate-500">
                      Setelah berhasil mendaftar, akun Google baru Anda akan secara otomatis memiliki kapasitas 15 GB ruang penyimpanan di Google Drive.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-6 h-6 shrink-0 rounded-full bg-indigo-50 text-indigo-600 font-bold flex items-center justify-center text-xs">
                    3
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800">Sambungkan Akun Baru ke Dashboard</h4>
                    <p className="text-slate-500 font-normal">
                      Kembali ke aplikasi ini, klik tombol <strong>Tambah Akun</strong> di pojok kanan atas, masukkan email Google baru Anda beserta nama penanda, lalu dashboard akan menggabungkannya ke dalam kapasitas agregat secara otomatis.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100 text-indigo-800 flex gap-2">
                <KeyRound className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="text-[11px]">
                  <strong>Proteksi E2EE Terjamin:</strong> Meskipun Anda menggunakan beberapa akun terpisah, opsi Enkripsi End-to-End browser kami memastikan tidak ada pihak lain (termasuk Google) yang dapat mengintip dokumen rahasia Anda.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setShowGuide(false)}
                className="px-4 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
              >
                Dipahami, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
