// ============================================================
// formatters.js — Formatting helpers for dates, currency, CNIC
// ============================================================
import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';

// --- Currency ---
export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) return '—';
  const numFormatted = new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount));
  return `Rs. ${numFormatted}`;
};

export const formatNumber = (n) => {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-PK').format(Number(n));
};

// --- Dates ---
export const formatDate = (dateVal, fmt = 'dd MMM yyyy') => {
  if (!dateVal) return '—';
  let d;
  if (dateVal?.toDate) d = dateVal.toDate();       // Firestore Timestamp
  else if (typeof dateVal === 'string') d = parseISO(dateVal);
  else d = new Date(dateVal);
  return isValid(d) ? format(d, fmt) : '—';
};

export const formatDateTime = (dateVal) =>
  formatDate(dateVal, 'dd MMM yyyy, hh:mm a');

export const timeAgo = (dateVal) => {
  if (!dateVal) return '—';
  let d;
  if (dateVal?.toDate) d = dateVal.toDate();
  else if (typeof dateVal === 'string') d = parseISO(dateVal);
  else d = new Date(dateVal);
  return isValid(d) ? formatDistanceToNow(d, { addSuffix: true }) : '—';
};

export const toInputDateValue = (dateVal) => {
  if (!dateVal) return '';
  let d;
  if (dateVal?.toDate) d = dateVal.toDate();
  else if (typeof dateVal === 'string') d = parseISO(dateVal);
  else d = new Date(dateVal);
  return isValid(d) ? format(d, 'yyyy-MM-dd') : '';
};

// --- CNIC ---
export const formatCNIC = (cnic) => {
  if (!cnic) return '—';
  const raw = String(cnic).replace(/\D/g, '');
  if (raw.length !== 13) return cnic;
  return `${raw.slice(0, 5)}-${raw.slice(5, 12)}-${raw.slice(12)}`;
};

export const maskCNIC = (cnic) => {
  const formatted = formatCNIC(cnic);
  if (formatted === '—') return '—';
  return formatted.slice(0, 6) + 'XXXXXXX' + formatted.slice(-1);
};

// --- Phone ---
export const formatPhone = (phone) => {
  if (!phone) return '—';
  return String(phone).trim();
};

// --- File Size ---
export const formatFileSize = (bytes) => {
  if (!bytes) return '0 B';
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
};

// --- Truncate ---
export const truncate = (str, maxLen = 40) => {
  if (!str) return '—';
  return str.length > maxLen ? str.slice(0, maxLen) + '…' : str;
};

// --- Title Case ---
export const toTitleCase = (str) => {
  if (!str) return '';
  return str.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
};

// --- Amount badge color ---
export const amountColor = (amount) => {
  if (!amount || amount === 0) return 'text-gray-500';
  if (amount > 0) return 'text-green-600';
  return 'text-red-600';
};
