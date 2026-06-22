import { SyncJob } from "../types";
import { RefreshCw, Play, CheckCircle2, RotateCcw, AlertTriangle, CloudRain, Sparkles, HelpCircle } from "lucide-react";

interface SyncQueueProps {
  jobs: SyncJob[];
  onClearQueue: () => void;
}

export default function SyncQueue({ jobs, onClearQueue }: SyncQueueProps) {
  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const activeJobsCount = jobs.filter(j => j.status === 'syncing' || j.status === 'encrypting').length;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
            <RefreshCw className={`w-5 h-5 text-indigo-600 ${activeJobsCount > 0 ? "animate-spin" : ""}`} />
            Sikronisasi Real-time
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar tugas sinkronisasi otomatis yang dijadwalkan secara langsung (real-time queue).
          </p>
        </div>
        {jobs.length > 0 && (
          <button
            onClick={onClearQueue}
            className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 bg-slate-50 border border-slate-200/60 rounded-lg transition-all cursor-pointer"
          >
            Bersihkan Riwayat
          </button>
        )}
      </div>

      <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
        {jobs.map((job) => {
          return (
            <div
              key={job.id}
              className={`p-3.5 rounded-xl border transition-all ${
                job.status === "completed"
                  ? "bg-slate-50/20 border-slate-100"
                  : job.status === "failed"
                  ? "bg-red-50/10 border-red-100"
                  : "bg-indigo-50/5 border-indigo-100/60 shadow-sm"
              }`}
            >
              <div className="flex justify-between items-start gap-3 mb-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      title="File Name"
                      className="font-semibold text-xs text-slate-800 truncate block"
                    >
                      {job.name}
                    </span>
                    {job.isEncrypted && (
                      <span className="shrink-0 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide bg-indigo-50 text-indigo-700 rounded-full border border-indigo-100/40 font-mono">
                        E2EE Encrypted
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400 font-mono">
                    <span>Ukuran: {formatSize(job.size)}</span>
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-500" />
                      Balancing: {job.accountEmail}
                    </span>
                    {job.speed && job.status === "syncing" && (
                      <span className="text-indigo-600 font-semibold">{job.speed}</span>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  {job.status === "completed" && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Berhasil
                    </span>
                  )}
                  {job.status === "failed" && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 uppercase tracking-widest bg-red-50 px-2 py-0.5 rounded-full">
                      <AlertTriangle className="w-3.5 h-3.5" /> Gagal
                    </span>
                  )}
                  {job.status === "encrypting" && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 uppercase tracking-widest bg-amber-50 px-2 py-0.5 rounded-full animate-pulse">
                      <RotateCcw className="w-3.5 h-3.5 animate-spin" /> Enkripsi...
                    </span>
                  )}
                  {job.status === "syncing" && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 uppercase tracking-widest bg-indigo-50 px-2 py-0.5 rounded-full">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Sinkron...
                    </span>
                  )}
                  {job.status === "pending" && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded-full">
                      <Play className="w-3 h-3" /> Antre
                    </span>
                  )}
                </div>
              </div>

              {/* Progress bar container */}
              {(job.status === "syncing" || job.status === "encrypting") && (
                <div className="space-y-1">
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${job.progress}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${
                        job.status === "encrypting" ? "bg-amber-500" : "bg-indigo-600"
                      }`}
                    />
                  </div>
                  <div className="flex justify-between items-center text-[9px] text-slate-400 font-mono">
                    <span>
                      {job.status === "encrypting" ? "Mengamankan data lokal..." : "Mengunggah berkas..."}
                    </span>
                    <span>{job.progress}%</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {jobs.length === 0 && (
          <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <CloudRain className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-medium text-slate-500">Antrean Sinkronisasi Kosong</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Setiap kali Anda mengunggah atau memindahkan file, tugas sinkron real-time akan muncul di sini.
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 p-3 bg-indigo-50/50 rounded-xl border border-indigo-100/50 text-[11px] text-indigo-800 flex gap-2">
        <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
        <p>
          <strong>Sistem Load-Balancing Pintar:</strong> Antrean secara otomatis menghitung ruang kosong di setiap akun Google Drive Anda, lalu mendistribusikan file baru ke akun yang paling longgar agar seluruh kapasitas termanfaatkan secara seimbang.
        </p>
      </div>
    </div>
  );
}
