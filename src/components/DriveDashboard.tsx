import { GoogleAccount, StorageStats, DriveFile } from "../types";
import { HardDrive, AlertTriangle, ShieldCheck, Wifi, CloudLightning, Activity } from "lucide-react";

interface DriveDashboardProps {
  accounts: GoogleAccount[];
  files: DriveFile[];
  stats: StorageStats;
}

export default function DriveDashboard({ accounts, files, stats }: DriveDashboardProps) {
  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const isNearlyFull = stats.usagePercentage >= 85;
  const isExtremelyHigh = stats.usagePercentage >= 95;

  return (
    <div className="space-y-6">
      {/* Aggregated Capacity Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Unified Circular / Linear progress card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 lg:col-span-2 flex flex-col md:flex-row items-center gap-6">
          {/* Circular Graph */}
          <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
            {/* SVG circle generator */}
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="42"
                className="stroke-slate-100 fill-none"
                strokeWidth="8"
              />
              <circle
                cx="50"
                cy="50"
                r="42"
                className={`fill-none stroke-indigo-600 transition-all duration-1000 ${
                  isExtremelyHigh
                    ? "stroke-red-500"
                    : isNearlyFull
                    ? "stroke-amber-500"
                    : "stroke-indigo-600"
                }`}
                strokeWidth="8"
                strokeDasharray="264"
                strokeDashoffset={264 - (264 * Math.min(100, stats.usagePercentage)) / 100}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-2xl font-extrabold text-slate-800 font-sans tracking-tight">
                {stats.usagePercentage.toFixed(0)}%
              </span>
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Terpakai</p>
            </div>
          </div>

          {/* Aggregated Details */}
          <div className="w-full space-y-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-indigo-50 text-indigo-700">
                Penyimpanan Agregat Bersatu
              </span>
              <h1 className="text-2xl font-bold font-sans text-slate-900 tracking-tight mt-1 flex items-center gap-2">
                <HardDrive className="w-6 h-6 text-indigo-600" />
                {formatSize(stats.totalLimit)}
              </h1>
              <p className="text-xs text-slate-500">
                Menggabungkan {accounts.length} akun Google Drive ke dalam satu drive virtual raksasa yang transparan.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100/60">
                <span className="text-[10px] font-medium text-slate-400 block uppercase">Total Terisi</span>
                <span className="text-xs font-bold text-slate-800 font-mono">{formatSize(stats.totalUsage)}</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100/60">
                <span className="text-[10px] font-medium text-slate-400 block uppercase">Tersedia</span>
                <span className="text-xs font-bold text-slate-800 font-mono">{formatSize(stats.totalFree)}</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100/60">
                <span className="text-[10px] font-medium text-slate-400 block uppercase">Total Berkas</span>
                <span className="text-xs font-bold text-slate-800 font-mono">{files.filter(f => !f.isFolder).length} item</span>
              </div>
            </div>
          </div>
        </div>

        {/* Security & System Info Status Widget */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Status Sistem</h3>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-bold text-slate-500 uppercase">Aktif</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2.5 p-2 bg-emerald-50/40 rounded-lg">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="text-[11px] text-emerald-800">
                  <span className="font-semibold block">E2EE Enkripsi Terproteksi</span>
                  Enkripsi browser AES-GCM 256-bit diaktifkan otomatis.
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2 bg-indigo-50/40 rounded-lg">
                <Wifi className="w-4 h-4 text-indigo-600 shrink-0" />
                <div className="text-[11px] text-indigo-800">
                  <span className="font-semibold block">Sinkronisasi Real-time</span>
                  Daemon sinkronisasi berjalan aktif di latar belakang.
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100/60 mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CloudLightning className="w-4 h-4 text-indigo-600 animate-pulse" />
              <div className="text-[10px] font-bold text-slate-500 font-mono uppercase tracking-tight">
                Smart Load Balancer
              </div>
            </div>
            <span className="text-[9px] text-slate-400 block text-right font-medium">Beban Terbagi Rata</span>
          </div>
        </div>
      </div>

      {/* Near capacity alerts */}
      {isNearlyFull && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200/60 text-amber-900 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-bounceSlow">
          <div className="flex gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-amber-800">Ruang Penyimpanan Gabungan Mendekati Penuh</h4>
              <p className="text-[11px] text-amber-700 font-normal">
                Penyimpanan gabungan Anda telah terisi {stats.usagePercentage.toFixed(1)}%. Harap daftarkan atau buat akun Google baru untuk menaikkan kapasitas secara gratis.
              </p>
            </div>
          </div>
          <button className="px-3.5 py-1 text-xs shrink-0 bg-amber-600 text-white hover:bg-amber-700 font-medium rounded-lg transition-colors cursor-pointer">
            Panduan Tambah Kapasitas
          </button>
        </div>
      )}

      {/* Account Allocation breakdown graph */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2 mb-4">
          <Activity className="w-4 h-4 text-indigo-600" />
          Alokasi Kapasitas per Akun Drive
        </h3>

        <div className="space-y-4">
          {accounts.map((acc, index) => {
            const pct = (acc.usage / acc.limit) * 100;
            return (
              <div key={acc.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-700">{acc.email}</span>
                    <span className="text-[10px] text-slate-400 font-normal">({acc.name})</span>
                  </div>
                  <span className="font-mono text-slate-500 font-medium">
                    {formatSize(acc.usage)} / {formatSize(acc.limit)} ({pct.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-full ${
                      pct >= 90 ? "bg-red-500" : pct >= 75 ? "bg-amber-500" : "bg-indigo-600"
                    }`}
                  />
                </div>
              </div>
            );
          })}

          {accounts.length === 0 && (
            <p className="text-xs text-slate-400 text-center py-4">Hubungkan akun Google Drive untuk melihat visual alokasi penyimpanan.</p>
          )}
        </div>
      </div>
    </div>
  );
}
