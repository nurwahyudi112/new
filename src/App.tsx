import { useState, useEffect } from "react";
import { GoogleAccount, DriveFile, SyncJob, SystemNotification, StorageStats } from "./types";
import { encryptFile, decryptBuffer } from "./encryptionUtils";
import DriveDashboard from "./components/DriveDashboard";
import FileExplorer from "./components/FileExplorer";
import AccountManager from "./components/AccountManager";
import SyncQueue from "./components/SyncQueue";
import NotificationCenter from "./components/NotificationCenter";
import {
  Shield,
  Menu,
  FileCode2,
  Bell,
  Activity,
  User,
  ExternalLink,
  ChevronDown
} from "lucide-react";

export default function App() {
  const [accounts, setAccounts] = useState<GoogleAccount[]>([]);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [jobs, setJobs] = useState<SyncJob[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<string>("root");
  
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<"dashboard" | "files" | "accounts" | "sync" | "notifications">("dashboard");

  // Load overall system states
  const fetchAllData = async () => {
    try {
      const accountsRes = await fetch("/api/accounts");
      const filesRes = await fetch("/api/files");
      const notifsRes = await fetch("/api/notifications");

      if (accountsRes.ok) setAccounts(await accountsRes.json());
      if (filesRes.ok) setFiles(await filesRes.json());
      if (notifsRes.ok) setNotifications(await notifsRes.json());
    } catch (error) {
      console.error("Gagal memuat data dari server:", error);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Compute aggregated stats
  const stats: StorageStats = (() => {
    const totalLimit = accounts.reduce((sum, acc) => sum + acc.limit, 0);
    const totalUsage = accounts.reduce((sum, acc) => sum + acc.usage, 0);
    const totalFree = Math.max(0, totalLimit - totalUsage);
    const usagePercentage = totalLimit > 0 ? (totalUsage / totalLimit) * 100 : 0;
    
    return {
      totalLimit,
      totalUsage,
      totalFree,
      usagePercentage,
    };
  })();

  // 1. Add connected Google account (simulated)
  const handleAddDemoAccount = async (email: string, name: string) => {
    try {
      const res = await fetch("/api/accounts/add-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Gagal menyambungkan akun");
        return;
      }

      await fetchAllData();
    } catch (error) {
      console.error("Error adding account:", error);
    }
  };

  // 2. Disconnect Google account
  const handleDeleteAccount = async (id: string) => {
    try {
      const res = await fetch("/api/accounts/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: id }),
      });

      if (res.ok) {
        await fetchAllData();
        // Go back up to root folder if files got lost
        setCurrentFolderId("root");
      }
    } catch (error) {
      console.error("Error deleting account:", error);
    }
  };

  // 3. Create folder
  const handleCreateFolder = async (name: string, accountId: string) => {
    try {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          parentId: currentFolderId,
          accountId,
        }),
      });

      if (res.ok) {
        await fetchAllData();
      }
    } catch (error) {
      console.error("Error creating folder:", error);
    }
  };

  // 4. Delete file or folder
  const handleDeleteFile = async (id: string) => {
    try {
      const res = await fetch(`/api/files/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        await fetchAllData();
      }
    } catch (error) {
      console.error("Error deleting file:", error);
    }
  };

  // 5. Action: E2EE Direct Download and Decrypt Client-side
  const handleDecryptDownload = async (file: DriveFile, passphraseText: string) => {
    try {
      // Step 1: Fetch encrypted raw blob bytes from server
      const fileRes = await fetch(`/api/files/download/${file.id}`);
      if (!fileRes.ok) throw new Error("Gagal mengambil file terenkripsi dari server");

      const encryptedBuffer = await fileRes.arrayBuffer();

      // Step 2: Decrypt locally inside the sandbox peramban (Zero knowledge server)
      // Extract original file type if possible (or keep pdf, jpeg, etc. depending on naming)
      const decryptedBlob = await decryptBuffer(
        encryptedBuffer,
        passphraseText,
        file.name.endsWith(".enc") ? "application/octet-stream" : file.mimeType
      );

      // Step 3: Trigger client download link
      const blobUrl = URL.createObjectURL(decryptedBlob);
      const downloadLink = document.createElement("a");
      downloadLink.href = blobUrl;
      // Truncate .enc extension if present for clean restore filename
      const cleanName = file.name.endsWith(".enc") ? file.name.slice(0, -4) : file.name;
      downloadLink.setAttribute("download", cleanName);
      
      document.body.appendChild(downloadLink);
      downloadLink.click();
      
      // Clean up assets
      document.body.removeChild(downloadLink);
      URL.revokeObjectURL(blobUrl);
    } catch (err: any) {
      console.error("Kesalahan dekripsi download:", err);
      throw err; // Bubbles decryption error to explorer popup
    }
  };

  // 6. Action: Secure real-time upload queue with load balancer distributing
  const handleUploadFile = async (file: File, isEncrypted: boolean, passphraseText: string, accountId: string) => {
    const jobId = "job_" + Math.random().toString(36).substr(2, 9);
    const targetAccount = accounts.find((a) => a.id === accountId);
    if (!targetAccount) return;

    // Create job listing in sync daemon queue
    const newJob: SyncJob = {
      id: jobId,
      name: file.name + (isEncrypted ? ".enc" : ""),
      size: file.size,
      progress: 0,
      status: "pending",
      accountId,
      accountEmail: targetAccount.email,
      isEncrypted,
      startedAt: new Date().toISOString(),
    };

    setJobs((prev) => [newJob, ...prev]);

    // Navigate user to sync drawer tab to view progress
    setActiveTab("sync");

    try {
      let finalBlob: Blob = file;
      let uploadSize = file.size;

      // Stage A: Client-side E2EE processing
      if (isEncrypted) {
        setJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, status: "encrypting", progress: 30 } : j))
        );
        // Delay 800ms to show the elegant cryptographic preparation sequence
        await new Promise((resolve) => setTimeout(resolve, 800));
        
        // Execute real AES-GCM encryption in browser SubtleCrypto
        finalBlob = await encryptFile(file, passphraseText);
        uploadSize = finalBlob.size;
      }

      // Stage B: Real-time network sync simulation
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: "syncing", progress: 0 } : j))
      );

      // Increment progress bar sequentially to simulate true real-time uploads
      for (let p = 10; p <= 100; p += 10) {
        await new Promise((resolve) => setTimeout(resolve, 250)); // Sync speed simulations
        setJobs((prev) =>
          prev.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  progress: p,
                  speed: `${(Math.random() * 4.5 + 1.2).toFixed(1)} MB/s`,
                }
              : j
          )
        );
      }

      // Stage C: Finalize server storage integration
      // Construct url queries
      const queryParams = new URLSearchParams({
        name: file.name + (isEncrypted ? ".enc" : ""),
        size: uploadSize.toString(),
        mimeType: file.type,
        parentId: currentFolderId,
        accountId,
        isEncrypted: isEncrypted.toString(),
        encryptionMode: isEncrypted ? "AES-GCM" : "NONE",
      });

      const res = await fetch(`/api/files/upload-blob?${queryParams}`, {
        method: "POST",
        body: finalBlob,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal mengunggah berkas ke server");
      }

      // Update UI Job status to Completed
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: "completed", progress: 100 } : j))
      );

      // Refresh accounts and files database
      await fetchAllData();
    } catch (error) {
      console.error("Sync error:", error);
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: "failed" } : j))
      );
    }
  };

  // 7. Marks all notifications as read
  const handleMarkNotificationsRead = async () => {
    try {
      const res = await fetch("/api/notifications/read", { method: "POST" });
      if (res.ok) {
        await fetchAllData();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans">
      
      {/* Top Header Rail */}
      <header className="sticky top-0 bg-white border-b border-slate-100 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-xl text-white shadow-sm">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block leading-tight">Project Agregasi</span>
              <h1 className="text-base font-bold text-slate-800 tracking-tight">Cloud Storage Aggregator</h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Sync active indicator in Header */}
            {jobs.some(j => j.status === 'syncing' || j.status === 'encrypting') && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 animate-pulse">
                <Activity className="w-3.5 h-3.5 animate-spin" /> Sedang Mensinkronkan
              </span>
            )}

            {/* Notifications Button */}
            <button
              onClick={() => setActiveTab("notifications")}
              className="relative p-2 text-slate-500 hover:text-indigo-600 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Bell className="w-4.5 h-4.5" />
              {unreadNotifsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-amber-500 text-white font-bold font-mono text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center">
                  {unreadNotifsCount}
                </span>
              )}
            </button>

            {/* Connected Accounts Indicator */}
            <div
              onClick={() => setActiveTab("accounts")}
              className="flex items-center gap-2 px-3 py-1.5 border border-slate-200/60 hover:border-slate-300 rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors"
            >
              <span className="font-mono text-[10px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded">
                {accounts.length} Akun
              </span>
              <div className="text-xs font-semibold text-slate-700 font-sans hidden sm:block">
                Quota: {((stats.totalUsage / (stats.totalLimit || 1)) * 100).toFixed(0)}%
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Grid Workspace */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 flex flex-col md:flex-row gap-8">
        {/* Left Side Navigation Control Panel */}
        <aside className="w-full md:w-64 shrink-0">
          <nav className="space-y-1.5 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider px-3 mb-2 block">Menu Utama</span>
            
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center gap-3 px-3.5 py-2 text-xs font-semibold rounded-xl text-left transition-colors cursor-pointer ${
                activeTab === "dashboard"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <FileCode2 className="w-4 h-4" />
              Overview Dashboard
            </button>

            <button
              onClick={() => setActiveTab("files")}
              className={`w-full flex items-center gap-3 px-3.5 py-2 text-xs font-semibold rounded-xl text-left transition-colors cursor-pointer ${
                activeTab === "files"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Shield className="w-4 h-4" />
              File Explorer (E2EE)
            </button>

            <button
              onClick={() => setActiveTab("accounts")}
              className={`w-full flex items-center gap-3 px-3.5 py-2 text-xs font-semibold rounded-xl text-left transition-colors cursor-pointer ${
                activeTab === "accounts"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <User className="w-4 h-4" />
              Hubungkan Multi-Akun
            </button>

            <button
              onClick={() => setActiveTab("sync")}
              className={`w-full flex items-center gap-3 px-3.5 py-2 text-xs font-semibold rounded-xl text-left transition-all justify-between cursor-pointer ${
                activeTab === "sync"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-3">
                <Activity className="w-4 h-4" />
                Antrean Sinkronisasi
              </span>
              {jobs.length > 0 && (
                <span className="font-mono text-[9px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded-full">
                  {jobs.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("notifications")}
              className={`w-full flex items-center gap-3 px-3.5 py-2 text-xs font-semibold rounded-xl text-left transition-all justify-between cursor-pointer ${
                activeTab === "notifications"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-3">
                <Bell className="w-4 h-4" />
                Sistem Notifikasi
              </span>
              {unreadNotifsCount > 0 && (
                <span className="font-mono text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full">
                  {unreadNotifsCount}
                </span>
              )}
            </button>
          </nav>
        </aside>

        {/* Right Content Workspace Section */}
        <section className="flex-1 min-w-0">
          {activeTab === "dashboard" && (
            <div className="space-y-6 animate-fadeIn">
              <DriveDashboard accounts={accounts} files={files} stats={stats} />
              
              {/* Connected Account Mini list block */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <SyncQueue jobs={jobs.slice(0, 3)} onClearQueue={() => setJobs([])} />
                <NotificationCenter notifications={notifications.slice(0, 3)} onMarkAllRead={handleMarkNotificationsRead} />
              </div>
            </div>
          )}

          {activeTab === "files" && (
            <div className="h-full animate-fadeIn">
              <FileExplorer
                files={files}
                accounts={accounts}
                currentFolderId={currentFolderId}
                onNavigateFolder={setCurrentFolderId}
                onCreateFolder={handleCreateFolder}
                onUploadFile={handleUploadFile}
                onDeleteFile={handleDeleteFile}
                onDecryptDownload={handleDecryptDownload}
              />
            </div>
          )}

          {activeTab === "accounts" && (
            <div className="animate-fadeIn">
              <AccountManager
                accounts={accounts}
                onAddDemoAccount={handleAddDemoAccount}
                onDeleteAccount={handleDeleteAccount}
              />
            </div>
          )}

          {activeTab === "sync" && (
            <div className="animate-fadeIn">
              <SyncQueue jobs={jobs} onClearQueue={() => setJobs([])} />
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="animate-fadeIn">
              <NotificationCenter notifications={notifications} onMarkAllRead={handleMarkNotificationsRead} />
            </div>
          )}
        </section>
      </main>

      {/* Footer System Branding */}
      <footer className="bg-white border-t border-slate-100 text-slate-400 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Sistem Agregator Google Drive Enkripsi Ujung-Ke-Ujung (E2EE) • Versi 1.4.0
          </p>
          <p className="text-[10px] text-slate-400">
            Dikelola dengan enkripsi peramban mandiri PBKDF2 & AES-GCM 256-bit secara lokal.
          </p>
        </div>
      </footer>
    </div>
  );
}
