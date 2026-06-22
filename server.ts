import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleAccount, DriveFile, SystemNotification } from "./src/types";

const PORT = 3000;
const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "workspace.json");
const BLOBS_DIR = path.join(DATA_DIR, "blobs");

// Ensure directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(BLOBS_DIR)) {
  fs.mkdirSync(BLOBS_DIR, { recursive: true });
}

interface WorkspaceState {
  accounts: GoogleAccount[];
  files: DriveFile[];
  notifications: SystemNotification[];
}

// Initial mock data with real stored mock blobs for stellar reliability
const defaultState: WorkspaceState = {
  accounts: [
    {
      id: "acc_1",
      email: "kerja.drive@gmail.com",
      name: "Work Drive (Google Workspace)",
      photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=150&auto=format&fit=crop",
      limit: 15 * 1024 * 1024 * 1024, // 15 GB
      usage: 12.8 * 1024 * 1024 * 1024, // 12.8 GB (warning state! > 85%)
      isDemo: true,
    },
    {
      id: "acc_2",
      email: "pribadi.storage@gmail.com",
      name: "Personal Cloud (Google Drive)",
      photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=150&auto=format&fit=crop",
      limit: 15 * 1024 * 1024 * 1024, // 15 GB
      usage: 3.4 * 1024 * 1024 * 1024, // 3.4 GB
      isDemo: true,
    },
  ],
  files: [
    {
      id: "file_default_1",
      name: "Rencana_Proyek_Penting.txt",
      mimeType: "text/plain",
      size: 152, // 152 Bytes
      modifiedTime: new Date(Date.now() - 2 * 3600000).toISOString(),
      accountId: "acc_1",
      isEncrypted: false,
      encryptionMode: "NONE",
      parentId: "root",
      isFolder: false,
    },
    {
      id: "folder_1",
      name: "Dokumen Pribadi",
      mimeType: "application/vnd.google-apps.folder",
      size: 0,
      modifiedTime: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
      accountId: "acc_2",
      isEncrypted: false,
      encryptionMode: "NONE",
      parentId: "root",
      isFolder: true,
    },
  ],
  notifications: [
    {
      id: "not_1",
      title: "Ruang Penyimpanan Hampir Penuh",
      message: "Akun kerja.drive@gmail.com telah mencapai 85% dari total kapasitas. Pertimbangkan untuk menambahkan akun baru agar ruang penyimpanan tetap optimal.",
      type: "warning",
      timestamp: new Date().toISOString(),
      read: false,
    },
    {
      id: "not_2",
      title: "Enkripsi E2EE Kriptografis Siap",
      message: "Dukungan penuh enkripsi ujung-ke-ujung (end-to-end encryption) aktif. Setiap berkas yang dienkripsi diamankan seutuhnya di browser Anda sebelum terunggah.",
      type: "success",
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      read: false,
    },
  ],
};

function readState(): WorkspaceState {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(defaultState, null, 2), "utf-8");
      
      // Seed default files in blobs directory so downloading works flawlessly
      const p1 = path.join(BLOBS_DIR, "file_default_1");
      if (!fs.existsSync(p1)) {
        fs.writeFileSync(p1, "Format Rencana Proyek 2026: Tambahkan kapasitas Cloud Storage Aggregator, maksimalkan E2EE, integrasikan sinkronisasi otomatis.");
      }
      return defaultState;
    }
    const content = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(content);
  } catch (error) {
    console.error("Error reading storage file:", error);
    return defaultState;
  }
}

function writeState(state: WorkspaceState) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing storage file:", error);
  }
}

async function startServer() {
  const app = express();
  
  // RAW body parser for direct binary blob uploading
  app.use("/api/files/upload-blob", express.raw({ type: "*/*", limit: "100mb" }));
  app.use(express.json());

  // Configuration check
  app.get("/api/config", (req, res) => {
    res.json({
      isOAuthConfigured: false,
      demoMode: true,
      appUrl: process.env.APP_URL || `http://localhost:${PORT}`,
    });
  });

  // 1. API: Get Accounts
  app.get("/api/accounts", (req, res) => {
    const state = readState();
    res.json(state.accounts);
  });

  // 2. API: Connect Demo Account
  app.post("/api/accounts/add-demo", (req, res) => {
    const { email, name } = req.body;
    if (!email || !name) {
      return res.status(400).json({ error: "Email dan Nama diperlukan" });
    }

    const state = readState();
    if (state.accounts.some(acc => acc.email.toLowerCase() === email.toLowerCase())) {
      return res.status(400).json({ error: "Akun dengan email ini sudah terhubung!" });
    }

    const newAccount: GoogleAccount = {
      id: "acc_" + Math.random().toString(36).substr(2, 9),
      email,
      name,
      photo: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
      limit: 15 * 1024 * 1024 * 1024,
      usage: 0,
      isDemo: true,
    };

    state.accounts.push(newAccount);

    state.notifications.unshift({
      id: "not_" + Date.now(),
      title: "Kapasitas Penyimpanan Ditambahkan",
      message: `Berhasil menghubungkan akun ${email}. Kapasitas teragregasi Anda bertambah sebesar 15 GB!`,
      type: "success",
      timestamp: new Date().toISOString(),
      read: false,
    });

    writeState(state);
    res.json(newAccount);
  });

  // 3. API: Delete Account
  app.post("/api/accounts/delete", (req, res) => {
    const { accountId } = req.body;
    const state = readState();
    const accountIndex = state.accounts.findIndex(acc => acc.id === accountId);
    
    if (accountIndex === -1) {
      return res.status(404).json({ error: "Akun tidak ditemukan" });
    }

    const account = state.accounts[accountIndex];
    state.accounts.splice(accountIndex, 1);

    // Filter files associated with this account and delete corresponding physical blobs
    const filesToDelete = state.files.filter(f => f.accountId === accountId);
    filesToDelete.forEach(f => {
      const blobPath = path.join(BLOBS_DIR, f.id);
      if (fs.existsSync(blobPath)) {
        try { fs.unlinkSync(blobPath); } catch (e) { console.error(e); }
      }
    });

    state.files = state.files.filter(f => f.accountId !== accountId);

    state.notifications.unshift({
      id: "not_" + Date.now(),
      title: "Akun Diputus Hubungan",
      message: `Akun Google Drive ${account.email} berhasil dicabut dari panel agregator.`,
      type: "info",
      timestamp: new Date().toISOString(),
      read: false,
    });

    writeState(state);
    res.json({ success: true, accountId });
  });

  // 4. API: Get Files Metadata
  app.get("/api/files", (req, res) => {
    const state = readState();
    res.json(state.files);
  });

  // 5. API: Upload raw binary file content
  app.post("/api/files/upload-blob", (req, res) => {
    const name = req.query.name as string;
    const size = parseInt(req.query.size as string, 10);
    const mimeType = req.query.mimeType as string;
    const parentId = (req.query.parentId as string) || "root";
    const accountId = req.query.accountId as string;
    const isEncrypted = req.query.isEncrypted === "true";
    const encryptionMode = (req.query.encryptionMode as string) || "NONE";

    if (!name || isNaN(size) || !accountId) {
      return res.status(400).json({ error: "Metadata berkas tidak valid" });
    }

    const state = readState();
    const account = state.accounts.find(acc => acc.id === accountId);
    if (!account) {
      return res.status(404).json({ error: "Akun tujuan beralokasi tidak ditemukan" });
    }

    // Check storage limits
    if (account.usage + size > account.limit) {
      return res.status(400).json({ error: "Kapasitas penyimpanan akun tidak cukup!" });
    }

    const fileId = "file_" + Math.random().toString(36).substr(2, 9);
    
    // Save physical file content
    const blobPath = path.join(BLOBS_DIR, fileId);
    fs.writeFileSync(blobPath, req.body);

    // Update account usage storage
    account.usage += size;

    // Build database item
    const newFile: DriveFile = {
      id: fileId,
      name,
      size,
      mimeType,
      modifiedTime: new Date().toISOString(),
      accountId,
      isEncrypted,
      encryptionMode: encryptionMode as any,
      parentId,
      isFolder: false,
    };

    state.files.push(newFile);

    // Trigger high utilization alert if >85%
    const usagePct = account.usage / account.limit;
    if (usagePct >= 0.85) {
      state.notifications.unshift({
        id: "not_" + Date.now(),
        title: "Kapasitas Hampir Penuh!",
        message: `Akun ${account.email} telah mencapai ${(usagePct * 100).toFixed(0)}% penggunaan. Segera tambahkan akun Google baru untuk melegakan penyimpanan.`,
        type: "warning",
        timestamp: new Date().toISOString(),
        read: false,
      });
    }

    writeState(state);
    res.json(newFile);
  });

  // 6. API: Download binary file content
  app.get("/api/files/download/:id", (req, res) => {
    const fileId = req.params.id;
    const blobPath = path.join(BLOBS_DIR, fileId);

    if (!fs.existsSync(blobPath)) {
      return res.status(404).json({ error: "Konten berkas fisik tidak ditemukan di server" });
    }

    res.sendFile(blobPath);
  });

  // 7. API: Create Folder Metadata
  app.post("/api/folders", (req, res) => {
    const { name, parentId, accountId } = req.body;
    if (!name || !accountId) {
      return res.status(400).json({ error: "Folder data tidak lengkap" });
    }

    const state = readState();
    const newFolder: DriveFile = {
      id: "folder_" + Math.random().toString(36).substr(2, 9),
      name,
      size: 0,
      mimeType: "application/vnd.google-apps.folder",
      modifiedTime: new Date().toISOString(),
      accountId,
      isEncrypted: false,
      encryptionMode: "NONE",
      parentId: parentId || "root",
      isFolder: true,
    };

    state.files.push(newFolder);
    writeState(state);
    res.json(newFolder);
  });

  // 8. API: Delete File or Folder
  app.delete("/api/files/:id", (req, res) => {
    const fileId = req.params.id;
    const state = readState();
    const fileIndex = state.files.findIndex(f => f.id === fileId);

    if (fileIndex === -1) {
      return res.status(404).json({ error: "Metadata berkas tidak ditemukan" });
    }

    const file = state.files[fileIndex];

    const removeFileAndBlob = (fItem: DriveFile) => {
      // Free storage quota
      if (!fItem.isFolder) {
        const acc = state.accounts.find(a => a.id === fItem.accountId);
        if (acc) {
          acc.usage = Math.max(0, acc.usage - fItem.size);
        }
        // Delete blob from disk
        const bp = path.join(BLOBS_DIR, fItem.id);
        if (fs.existsSync(bp)) {
          try { fs.unlinkSync(bp); } catch (e) { console.error(e); }
        }
      }
    };

    if (file.isFolder) {
      // Recursive structure deletion
      const deleteChildren = (folderId: string) => {
        const children = state.files.filter(f => f.parentId === folderId);
        children.forEach(c => {
          if (c.isFolder) {
            deleteChildren(c.id);
          } else {
            removeFileAndBlob(c);
          }
          const idx = state.files.findIndex(f => f.id === c.id);
          if (idx !== -1) state.files.splice(idx, 1);
        });
      };
      deleteChildren(file.id);
    } else {
      removeFileAndBlob(file);
    }

    state.files.splice(fileIndex, 1);
    writeState(state);
    res.json({ success: true, fileId });
  });

  // 9. API: Notifications
  app.get("/api/notifications", (req, res) => {
    const state = readState();
    res.json(state.notifications);
  });

  // 10. API: Mark notifications as read
  app.post("/api/notifications/read", (req, res) => {
    const state = readState();
    state.notifications.forEach(n => { n.read = true; });
    writeState(state);
    res.json({ success: true });
  });

  // Vite static file middleware for SPAs
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Cloud Storage Aggregator server running on http://localhost:${PORT}`);
  });
}

startServer();
