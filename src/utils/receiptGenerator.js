// ============================================================
// receiptGenerator.js — Receipt number generation & formatting
// ============================================================
import { RECEIPT_PREFIX } from './constants';

/**
 * Generate a unique receipt number: RCP-YYYY-XXXX
 * Uses current year + a random 4-digit padded number.
 * For true uniqueness, the paymentService checks Firestore before saving.
 */
export const generateReceiptNumber = (sequence) => {
  const year = new Date().getFullYear();
  const seq  = String(sequence).padStart(4, '0');
  return `${RECEIPT_PREFIX}-${year}-${seq}`;
};

/**
 * Format a receipt object for display or PDF generation.
 */
export const formatReceiptData = ({
  receiptNo,
  paymentDate,
  shopNo,
  ownerName,
  cnic,
  phone,
  amount,
  paymentMethod,
  totalSalePrice,
  totalReceived,
  remainingBalance,
  receivedBy,
  remarks,
  marketName,
  bankName,
  chequeNo,
  transactionId,
}) => ({
  receiptNo:        receiptNo    || '—',
  paymentDate:      paymentDate  || new Date().toISOString(),
  shopNo:           shopNo       || '—',
  ownerName:        ownerName    || '—',
  cnic:             cnic         || '—',
  phone:            phone        || '—',
  amount:           Number(amount)          || 0,
  paymentMethod:    paymentMethod           || 'Cash',
  totalSalePrice:   Number(totalSalePrice)  || 0,
  totalReceived:    Number(totalReceived)   || 0,
  remainingBalance: Number(remainingBalance)|| 0,
  receivedBy:       receivedBy  || '—',
  remarks:          remarks     || '',
  marketName:       marketName  || 'Real Estate Market',
  bankName:         bankName    || '',
  chequeNo:         chequeNo    || '',
  transactionId:    transactionId || '',
});
