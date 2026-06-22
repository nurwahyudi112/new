/**
 * Typings for the Cloud Storage Aggregator
 */

export interface GoogleAccount {
  id: string;
  email: string;
  name: string;
  photo?: string;
  limit: number; // Total size in bytes
  usage: number; // Used size in bytes
  isDemo: boolean;
  accessToken?: string;
  refreshToken?: string;
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  modifiedTime: string;
  accountId: string; // The account storing this file
  isEncrypted: boolean;
  encryptionMode: 'AES-GCM' | 'NONE';
  parentId: string; // 'root' or directory ID
  isFolder: boolean;
}

export interface SyncJob {
  id: string;
  name: string;
  size: number;
  progress: number; // 0 to 100
  status: 'pending' | 'encrypting' | 'syncing' | 'completed' | 'failed';
  accountId: string;
  accountEmail: string;
  isEncrypted: boolean;
  speed?: string;
  startedAt: string;
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: 'warning' | 'info' | 'success' | 'alert';
  timestamp: string;
  read: boolean;
}

export interface StorageStats {
  totalLimit: number;
  totalUsage: number;
  totalFree: number;
  usagePercentage: number;
}
