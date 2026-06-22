import { SystemNotification } from "../types";
import { Bell, Check, AlertCircle, Info, Trophy, Trash2, MailWarning } from "lucide-react";

interface NotificationCenterProps {
  notifications: SystemNotification[];
  onMarkAllRead: () => void;
}

export default function NotificationCenter({ notifications, onMarkAllRead }: NotificationCenterProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-600 shrink-0" />
            Notifikasi & Keamanan
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 rounded-full">
                {unreadCount} Baru
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pemberitahuan peringatan kapasitas akun, tips enkripsi, dan kondisi sistem.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={onMarkAllRead}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Tandai Terbaca
          </button>
        )}
      </div>

      <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
        {notifications.map((notif) => {
          return (
            <div
              key={notif.id}
              className={`p-3.5 rounded-xl border transition-all flex gap-3.5 ${
                notif.read
                  ? "bg-slate-50/20 border-slate-100 opacity-70"
                  : notif.type === "warning"
                  ? "bg-amber-50/10 border-amber-100/60 shadow-sm"
                  : "bg-indigo-50/5 border-indigo-100/60 shadow-sm"
              }`}
            >
              <div className="shrink-0 mt-0.5">
                {notif.type === "warning" ? (
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                ) : notif.type === "success" ? (
                  <Trophy className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Info className="w-4 h-4 text-indigo-500" />
                )}
              </div>

              <div className="space-y-1 flex-1">
                <div className="flex justify-between items-start gap-2">
                  <h4 className="text-xs font-semibold text-slate-800">{notif.title}</h4>
                  <span className="text-[9px] font-mono text-slate-400 whitespace-nowrap">
                    {new Date(notif.timestamp).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 font-normal leading-relaxed">{notif.message}</p>
              </div>
            </div>
          );
        })}

        {notifications.length === 0 && (
          <p className="text-center py-8 text-xs text-slate-400">Belum ada notifikasi baru.</p>
        )}
      </div>
    </div>
  );
}
