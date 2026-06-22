import React, { useState, useRef } from "react";
import { DriveFile, GoogleAccount } from "../types";
import {
  Folder,
  FileText,
  Search,
  Plus,
  Trash2,
  FolderPlus,
  ArrowLeft,
  Lock,
  Unlock,
  Eye,
  Download,
  Filter,
  Layers,
  Sparkles,
  ChevronRight,
  Shield,
  Upload,
  Info,
  MapPin,
  Map,
  Compass,
  Network,
  GitBranch,
  HelpCircle
} from "lucide-react";

interface FileExplorerProps {
  files: DriveFile[];
  accounts: GoogleAccount[];
  currentFolderId: string;
  onNavigateFolder: (id: string) => void;
  onCreateFolder: (name: string, accountId: string) => void;
  onUploadFile: (file: File, isEncrypted: boolean, passphraseText: string, accountId: string) => void;
  onDeleteFile: (id: string) => void;
  onDecryptDownload: (file: DriveFile, passphraseText: string) => void;
}

export default function FileExplorer({
  files,
  accounts,
  currentFolderId,
  onNavigateFolder,
  onCreateFolder,
  onUploadFile,
  onDeleteFile,
  onDecryptDownload
}: FileExplorerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState<string>("all");
  const [showEncryptedOnly, setShowEncryptedOnly] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [selectedAccountForFolder, setSelectedAccountForFolder] = useState("");

  // E2EE States
  const [e2eePassphrase, setE2eePassphrase] = useState("KunciRahasia123");
  const [isE2eeEnabled, setIsE2eeEnabled] = useState(true);
  
  // Decryption popup states
  const [activeDecryptingFile, setActiveDecryptingFile] = useState<DriveFile | null>(null);
  const [decryptPassphraseInput, setDecryptPassphraseInput] = useState("");
  const [decryptError, setDecryptError] = useState("");

  // Custom node map states for the "titik bintik lokasi" explorer
  const [hoveredNode, setHoveredNode] = useState<{ name: string; type: string; account: string } | null>(null);
  const [showNodeMap, setShowNodeMap] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dynamic automatic load balancer account selector
  const getLoadBalancedAccount = (): GoogleAccount | null => {
    if (accounts.length === 0) return null;
    return [...accounts].sort((a, b) => (b.limit - b.usage) - (a.limit - a.usage))[0];
  };

  const currentFolder = files.find((f) => f.id === currentFolderId);

  // Breadcrumbs generator
  const getBreadcrumbs = () => {
    const crumbs = [];
    let curId = currentFolderId;
    while (curId !== "root") {
      const folder = files.find((f) => f.id === curId);
      if (folder) {
        crumbs.unshift(folder);
        curId = folder.parentId;
      } else {
        break;
      }
    }
    return crumbs;
  };

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    const targetAccountId = selectedAccountForFolder || getLoadBalancedAccount()?.id;
    if (!targetAccountId) {
      alert("Harap sambungkan minimal satu akun Google dahulu!");
      return;
    }

    onCreateFolder(newFolderName.trim(), targetAccountId);
    setNewFolderName("");
    setIsCreatingFolder(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    const file = selectedFiles[0];
    const targetAccount = getLoadBalancedAccount();
    if (!targetAccount) {
      alert("Silakan hubungkan akun Google Drive terlebih dahulu!");
      return;
    }

    onUploadFile(file, isE2eeEnabled, e2eePassphrase, targetAccount.id);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDropTrigger = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFiles = e.dataTransfer.files;
    if (!droppedFiles || droppedFiles.length === 0) return;

    const file = droppedFiles[0];
    const targetAccount = getLoadBalancedAccount();
    if (!targetAccount) {
      alert("Silakan hubungkan akun Google Drive terlebih dahulu!");
      return;
    }

    onUploadFile(file, isE2eeEnabled, e2eePassphrase, targetAccount.id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDeleteClick = (file: DriveFile) => {
    const isConfirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus ${file.isFolder ? 'Folder' : 'Berkas'} "${file.name}"? \n\nTindakan ini bersifat permanen dan akan menghapusnya dari Google Drive.`
    );
    if (isConfirmed) {
      onDeleteFile(file.id);
    }
  };

  // Filtered Files & Folders list
  const filteredItems = files.filter((item) => {
    // Current directory check
    if (item.parentId !== currentFolderId) return false;

    // Search term check
    if (searchTerm && !item.name.toLowerCase().includes(searchTerm.toLowerCase())) return false;

    // Selected account check
    if (selectedAccountId !== "all" && item.accountId !== selectedAccountId) return false;

    // Encrypted only toggle
    if (showEncryptedOnly && !item.isEncrypted) return false;

    return true;
  });

  const getAccountEmail = (accountId: string) => {
    return accounts.find((a) => a.id === accountId)?.email || "Akun Tidak Dikenal";
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleDownloadClick = (file: DriveFile) => {
    if (file.isFolder) return;
    if (file.isEncrypted) {
      setActiveDecryptingFile(file);
      setDecryptPassphraseInput(e2eePassphrase); 
      setDecryptError("");
    } else {
      const link = document.createElement("a");
      link.href = "#";
      link.setAttribute("download", file.name);
      document.body.appendChild(link);
      alert(`Berkas "${file.name}" diunduh langsung dari ${getAccountEmail(file.accountId)}`);
      link.click();
      document.body.removeChild(link);
    }
  };

  const executeDecryptDownload = () => {
    if (!activeDecryptingFile) return;
    if (!decryptPassphraseInput.trim()) {
      setDecryptError("Masukkan kata sandi dekripsi!");
      return;
    }

    try {
      onDecryptDownload(activeDecryptingFile, decryptPassphraseInput.trim());
      setActiveDecryptingFile(null);
      setDecryptPassphraseInput("");
    } catch (e: any) {
      setDecryptError(e.message || "Gagal melakukan dekripsi. Sandi salah.");
    }
  };

  // Recursive directory structural trees builder inside the explorer
  const renderSidebarTree = (parentId: string, depth: number) => {
    const foldersOnly = files.filter((f) => f.isFolder && f.parentId === parentId);
    
    return foldersOnly.map((f) => {
      const isActive = currentFolderId === f.id;
      const childCount = files.filter((item) => item.parentId === f.id).length;
      return (
        <div key={f.id} className="space-y-1">
          <div
            onClick={() => onNavigateFolder(f.id)}
            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-all ${
              isActive
                ? "bg-indigo-600 text-white font-semibold shadow-sm"
                : "text-slate-600 hover:bg-slate-50"
            }`}
            style={{ paddingLeft: `${depth * 14 + 10}px` }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-[10px] text-slate-400 shrink-0">
                {depth > 0 ? "├─" : "●"}
              </span>
              <Folder className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-white" : "text-amber-500 fill-amber-300"}`} />
              <span className="truncate">{f.name}</span>
            </div>
            <span className={`text-[9px] font-mono px-1 rounded ${isActive ? "bg-indigo-700 text-white" : "bg-slate-100 text-slate-500"}`}>
              {childCount}
            </span>
          </div>
          {renderSidebarTree(f.id, depth + 1)}
        </div>
      );
    });
  };

  // Split view filters: separate folders and files
  const subFolders = filteredItems.filter((item) => item.isFolder);
  const docFiles = filteredItems.filter((item) => !item.isFolder);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col h-full space-y-6">
      
      {/* Encryption Master Control Card */}
      <div className="p-4 bg-indigo-50/40 rounded-2xl border border-indigo-100/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-xl shrink-0 ${isE2eeEnabled ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-500"}`}>
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">Perisai Kriptografi E2EE</h3>
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${isE2eeEnabled ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>
                {isE2eeEnabled ? "Aktif (AES-GCM)" : "Sembunyi"}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 font-normal">
              File diamankan otomatis secara lokal di peramban Anda dengan kunci PBKDF2 sebelum berpindah ke Google Drive.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 min-w-[140px]">
            <span className="text-[10px] font-medium text-slate-500 whitespace-nowrap">Sandi E2EE:</span>
            <input
              type="password"
              placeholder="Sandi Rahasia"
              value={e2eePassphrase}
              onChange={(e) => setE2eePassphrase(e.target.value)}
              disabled={!isE2eeEnabled}
              className="px-2 py-1 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            />
          </div>
          <button
            onClick={() => setIsE2eeEnabled(!isE2eeEnabled)}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-transform hover:scale-105 cursor-pointer ${
              isE2eeEnabled
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 border border-slate-200"
            }`}
          >
            {isE2eeEnabled ? "Enkripsi Otomatis Aktif" : "Aktifkan Enkripsi"}
          </button>
        </div>
      </div>

      {/* Interactive Storage Topology Dots / Node Map ("Titik bintik lokasinya") */}
      <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50 space-y-3">
        <div className="flex justify-between items-center sm:flex-nowrap">
          <div className="flex items-center gap-2">
            <Network className="w-4.5 h-4.5 text-indigo-600 animate-pulse" />
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Peta Topologi Titik-Titik Lokasi Berkas</h4>
              <p className="text-[10px] text-slate-500 font-normal">Awan grafis representatif visualisasi titik lokasi penyimpanan berkas di Google Drive.</p>
            </div>
          </div>
          <button
            onClick={() => setShowNodeMap(!showNodeMap)}
            className="text-xs px-2.5 py-1 border border-slate-200 hover:border-indigo-600 bg-white hover:text-indigo-600 rounded-lg font-medium transition-colors cursor-pointer"
          >
            {showNodeMap ? "Sembunyikan Peta" : "Tampilkan Peta"}
          </button>
        </div>

        {showNodeMap && (
          <div className="p-4 bg-white rounded-xl border border-slate-150 relative overflow-hidden min-h-[160px] flex flex-col justify-between">
            {/* Legend guide info */}
            <div className="absolute top-2 left-2 z-10 flex flex-wrap gap-2 text-[8px] font-semibold text-slate-400 uppercase tracking-widest bg-slate-50/60 p-1 rounded">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-600 inline-block"></span> Akun Hub</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500 inline-block"></span> Folder Dir</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span> Berkas E2EE</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-400 inline-block"></span> Berkas Umum</span>
            </div>

            {/* Interactive dot nodes plot vector matrix visualization */}
            <div className="w-full flex-1 flex py-6 items-center justify-around flex-wrap gap-6 relative">
              {accounts.map((acc, aIdx) => {
                const accFiles = files.filter(f => f.accountId === acc.id);
                // Position offset circles representing network connection nodes
                return (
                  <div key={acc.id} className="relative group/acc flex flex-col items-center">
                    
                    {/* Core hub dot */}
                    <div 
                      onMouseEnter={() => setHoveredNode({ name: acc.name, type: "Google Drive Account Hub", account: acc.email })}
                      onMouseLeave={() => setHoveredNode(null)}
                      className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold relative z-20 shadow-md ring-4 ring-indigo-50 active:scale-95 cursor-pointer hover:ring-indigo-200 transition-all animate-bounceSlow"
                    >
                      Drive
                    </div>
                    <span className="text-[9px] font-bold text-slate-600 mt-1 max-w-[120px] truncate text-center">{acc.email.split('@')[0]}</span>

                    {/* Radial file node micro dots around account */}
                    <div className="flex gap-1.5 mt-2 justify-center flex-wrap max-w-[160px]">
                      {accFiles.slice(0, 10).map((f) => {
                        const isNodeEncrypted = f.isEncrypted;
                        return (
                          <div
                            key={f.id}
                            onMouseEnter={() => setHoveredNode({ name: f.name, type: f.isFolder ? "Folder Direktori" : "Berkas Penyimpanan", account: acc.email })}
                            onMouseLeave={() => setHoveredNode(null)}
                            onClick={() => {
                              if (f.isFolder) onNavigateFolder(f.id);
                            }}
                            className={`w-3.5 h-3.5 rounded-full ring-2 ring-white flex items-center justify-center cursor-pointer hover:scale-125 transition-transform ${
                              f.isFolder
                                ? "bg-amber-500"
                                : isNodeEncrypted
                                ? "bg-emerald-500 animate-pulse"
                                : "bg-sky-400"
                            }`}
                            title={f.name}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-white block" />
                          </div>
                        );
                      })}
                      {accFiles.length > 10 && (
                        <span className="text-[10px] font-bold font-mono text-slate-400">+{accFiles.length - 10}</span>
                      )}
                    </div>
                  </div>
                );
              })}

              {accounts.length === 0 && (
                <div className="text-center py-6 text-xs text-slate-400 font-normal">
                  Hubungkan akun untuk menghasilkan titik korelasi lokasi file otomatis di sini.
                </div>
              )}
            </div>

            {/* Live Hover Tooltip */}
            <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-center justify-between text-[11px] mt-2">
              <span className="text-slate-500 font-mono text-[9px] uppercase font-bold">Node Telemetri:</span>
              <span className="text-slate-800 font-semibold font-sans">
                {hoveredNode 
                  ? `${hoveredNode.name} (${hoveredNode.type}) - ${hoveredNode.account}`
                  : "Layangkan kursor ke salah satu bintik node untuk memindai koordinat"
                }
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Search Toolbar & Path Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        {/* Navigation Breadcrumbs */}
        <div className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 font-medium bg-slate-50 p-1.5 rounded-lg border border-slate-100">
          <button
            onClick={() => onNavigateFolder("root")}
            className="hover:text-indigo-600 text-[12px] font-bold block px-1.5 text-indigo-700"
          >
            📁 Drive Agregat Utama
          </button>
          {getBreadcrumbs().map((crumb) => (
            <div key={crumb.id} className="flex items-center gap-1">
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <button
                onClick={() => onNavigateFolder(crumb.id)}
                className="hover:text-indigo-600 font-semibold text-slate-700"
              >
                {crumb.name}
              </button>
            </div>
          ))}
          <span className="text-[9px] border bg-indigo-50 font-mono text-indigo-850 px-1 py-0.2 rounded inline-block ml-2">
            ID: {currentFolderId}
          </span>
        </div>

        {/* Create Folder & Upload Buttons */}
        <div className="flex items-center gap-2">
          {accounts.length > 0 && (
            <>
              <button
                onClick={() => {
                  setIsCreatingFolder(true);
                  setSelectedAccountForFolder(accounts[0]?.id || "");
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-all cursor-pointer"
              >
                <FolderPlus className="w-4 h-4 text-slate-500" />
                Folder Baru
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Unggah Berkas
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
              />
            </>
          )}
        </div>
      </div>

      {/* Dual Pane Layout: Navigation Sidebar Tree vs Contents Explorer */}
      <div className="flex flex-col lg:flex-row gap-6 items-stretch min-h-[400px]">
        
        {/* Left Panel Sidebar: Full Directory Hierarchy Tree */}
        <div className="w-full lg:w-64 shrink-0 bg-slate-50/40 rounded-2xl border border-slate-100 p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <GitBranch className="w-4 h-4 text-slate-400" />
              Pohon Struktur Folder
            </h3>
            
            <div className="space-y-1 max-h-96 overflow-y-auto pr-1">
              <div
                onClick={() => onNavigateFolder("root")}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-all ${
                  currentFolderId === "root"
                    ? "bg-indigo-600 text-white font-semibold"
                    : "text-slate-600 hover:bg-slate-50 font-normal"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Compass className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Agregat Root</span>
                </span>
                <span className="text-[9px] bg-slate-200 text-slate-700 px-1 py-0.2 rounded">
                  {files.filter(f => f.parentId === "root").length}
                </span>
              </div>
              
              {/* Recursive loop folders map */}
              <div className="mt-1 border-l border-slate-200/60 ml-2.5">
                {renderSidebarTree("root", 0)}
              </div>
            </div>
          </div>

          <div className="p-3 bg-indigo-50/20 border border-indigo-100/50 rounded-xl">
            <h5 className="text-[10px] uppercase font-bold text-indigo-900 flex items-center gap-1 mb-1">
              <MapPin className="w-3 h-3 text-indigo-500" /> Info Indikator Cabang
            </h5>
            <p className="text-[9px] text-indigo-800 leading-normal">
              Aplikasi ini memecah file Anda ke beberapa Google Drive terhubung secara dinamis dan menampilkannya dalam satu navigasi direktori terintegrasi.
            </p>
          </div>
        </div>

        {/* Right Panel Main View: Operating System Styled File Browser */}
        <div className="flex-1 flex flex-col space-y-6">
          
          {/* Top Panel: Search Filter & Drag-drop targets */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari item di lokasi aktif..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
              />
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="text-xs border border-slate-200 rounded-xl p-1.5 bg-white text-slate-600 font-medium"
              >
                <option value="all">Saring Berdasarkan Akun Google</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.email}
                  </option>
                ))}
              </select>

              <button
                onClick={() => setShowEncryptedOnly(!showEncryptedOnly)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all border cursor-pointer ${
                  showEncryptedOnly
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                    : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                {showEncryptedOnly ? "Terkunci E2EE saja" : "Tampilkan Semua"}
              </button>
            </div>
          </div>

          {/* Interactive Drag & Drop Area */}
          <div
            onDragOver={handleDragOver}
            onDrop={handleDropTrigger}
            className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl p-4 bg-slate-50/30 transition-colors text-center cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <p className="text-xs text-slate-500 font-medium flex items-center justify-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
              Seret dokumen ke sini atau klik untuk unggah file instan ke akun terpilih!
            </p>
          </div>

          {/* Section A: Subfolders Grid View (Tampilan Grid Folder Klasik) */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <span>📂</span> Folder Terunggah ({subFolders.length})
            </h4>
            
            {subFolders.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {subFolders.map((folder) => {
                  const itemsCount = files.filter(f => f.parentId === folder.id).length;
                  return (
                    <div
                      key={folder.id}
                      onDoubleClick={() => onNavigateFolder(folder.id)}
                      onClick={() => onNavigateFolder(folder.id)}
                      className="p-3.5 rounded-xl border border-slate-150 bg-white hover:bg-slate-50 hover:border-indigo-300 transition-all cursor-pointer group flex flex-col justify-between h-28 hover:shadow-sm"
                    >
                      <div className="flex justify-between items-start">
                        <Folder className="w-9 h-9 text-amber-500 fill-amber-300 shrink-0" />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteClick(folder);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 rounded bg-slate-100/50 transition-opacity cursor-pointer"
                          title="Hapus Folder"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="space-y-0.5 mt-2">
                        <h4 className="text-xs font-bold text-slate-800 truncate" title={folder.name}>
                          {folder.name}
                        </h4>
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span className="truncate max-w-[80px]" title={getAccountEmail(folder.accountId)}>
                            {getAccountEmail(folder.accountId).split("@")[0]}
                          </span>
                          <span className="font-mono">{itemsCount} item</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 italic py-2 pl-2">Tidak ada subfolder di direktori ini.</p>
            )}
          </div>

          {/* Section B: Document Files List (Tampilan List Data File OS Explorer) */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <span>📄</span> Koleksi Berkas ({docFiles.length})
            </h4>

            <div className="border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                      <th className="py-3 px-4">Nama Berkas</th>
                      <th className="py-3 px-4 hidden md:table-cell">Lokasi Google Drive</th>
                      <th className="py-3 px-4">Ukuran</th>
                      <th className="py-3 px-4 hidden sm:table-cell">Waktu Unggah</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {/* Kembali ke folder atas */}
                    {currentFolderId !== "root" && (
                      <tr
                        onClick={() => {
                          if (currentFolder) onNavigateFolder(currentFolder.parentId);
                        }}
                        className="hover:bg-slate-50/50 cursor-pointer text-indigo-600 font-semibold"
                      >
                        <td className="py-3 px-4 flex items-center gap-2" colSpan={5}>
                          <ArrowLeft className="w-4 h-4 shrink-0" />
                          <span>... Kembali ke Folder Atas</span>
                        </td>
                      </tr>
                    )}

                    {docFiles.map((file) => {
                      return (
                        <tr
                          key={file.id}
                          className="hover:bg-slate-50/40 transition-colors group"
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5 text-slate-700 min-w-0">
                              <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                              <span className="truncate font-medium" title={file.name}>
                                {file.name}
                              </span>
                              {file.isEncrypted && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[8px] font-bold bg-indigo-50 text-indigo-800 rounded border border-indigo-100/60 font-mono">
                                  <Lock className="w-2.5 h-2.5 text-indigo-600" /> E2EE
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-4 hidden md:table-cell text-slate-500 max-w-[150px] truncate" title={getAccountEmail(file.accountId)}>
                            {getAccountEmail(file.accountId)}
                          </td>

                          <td className="py-3 px-4 text-slate-505 font-mono">
                            {formatSize(file.size)}
                          </td>

                          <td className="py-3 px-4 hidden sm:table-cell text-slate-500 font-mono">
                            {new Date(file.modifiedTime).toLocaleDateString("id-ID", {
                              hour: "2-digit",
                              minute: "2-digit"
                            })}
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleDownloadClick(file)}
                                className="p-1.5 text-slate-400 hover:text-indigo-600 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                                title="Download & Dekripsi E2EE"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteClick(file)}
                                className="p-1.5 text-slate-400 hover:text-red-500 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                                title="Hapus Berkas"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {docFiles.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          Tidak ada berkas terdaftar di sub-lokasi ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* New Folder Modal Panel */}
      {isCreatingFolder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-fadeIn">
          <form
            onSubmit={handleCreateFolderSubmit}
            className="bg-white rounded-2xl p-6 shadow-xl max-w-sm w-full space-y-4 border border-slate-100 animate-scaleUp"
          >
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-indigo-600" />
              Buat Folder Baru
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Nama Folder</label>
                <input
                  type="text"
                  required
                  placeholder="Nama Folder"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Pilih Alokasi Akun</label>
                <select
                  value={selectedAccountForFolder}
                  onChange={(e) => setSelectedAccountForFolder(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white bg-no-repeat"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.email}
                    </option>
                  ))}
                </select>
                <span className="text-[9px] text-slate-400 mt-1 block">
                  Penyimpanan folder baru akan diasosiasikan dengan akun ini.
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreatingFolder(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
              >
                Buat Folder
              </button>
            </div>
          </form>
        </div>
      )}

      {/* End-to-End Decryption Passphrase Verification Widget */}
      {activeDecryptingFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 shadow-xl max-w-sm w-full space-y-4 border border-slate-100 animate-scaleUp">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Unlock className="w-4 h-4 text-indigo-600" />
              Sandi Dekripsi End-to-End Diperlukan
            </h3>
            <p className="text-[11px] text-slate-500">
              Berkas <strong>{activeDecryptingFile.name}</strong> diamankan dengan E2EE. Harap masukkan kata sandi dekripsi yang tepat untuk membukanya secara instan.
            </p>

            <div className="space-y-1">
              <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Kata Sandi Dekripsi</label>
              <input
                type="password"
                required
                placeholder="Sandi Keamanan"
                value={decryptPassphraseInput}
                onChange={(e) => setDecryptPassphraseInput(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {decryptError && (
                <p className="text-[10px] font-medium text-red-600 mt-1">{decryptError}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveDecryptingFile(null);
                  setDecryptPassphraseInput("");
                  setDecryptError("");
                }}
                className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeDecryptDownload}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
              >
                Dekripsi & Unduh
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
