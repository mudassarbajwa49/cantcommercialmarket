// ============================================================
// pdfExport.js — Shared PDF utilities using jsPDF + AutoTable
// ============================================================
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDate, formatCurrency } from './formatters';

export const PDF_THEME = {
  headStyles: {
    fillColor:  [79, 70, 229],  // primary-600
    textColor:  [255, 255, 255],
    fontStyle:  'bold',
    fontSize:   8,
  },
  bodyStyles: {
    fontSize:   7.5,
    textColor:  [30, 30, 30],
  },
  alternateRowStyles: {
    fillColor: [245, 247, 255],
  },
  margin: { left: 10, right: 10 },
};

/**
 * Create a new jsPDF doc with standard header.
 */
export const createPDFDoc = (title, subtitle = '') => {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  // Header bar
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, 297, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 11);
  if (subtitle) {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(subtitle, 14, 16);
  }
  doc.setTextColor(30, 30, 30);
  return doc;
};

/**
 * Add a section heading inside the PDF.
 */
export const addSectionHeading = (doc, title, y) => {
  doc.setFillColor(224, 231, 255);
  doc.rect(10, y, 277, 7, 'F');
  doc.setTextColor(67, 56, 202);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, y + 5);
  doc.setTextColor(30, 30, 30);
  doc.setFont('helvetica', 'normal');
  return y + 10;
};

/**
 * Add a standard AutoTable to the PDF.
 * @returns {number} Y position after the table.
 */
export const addTable = (doc, { head, body, startY }) => {
  autoTable(doc, {
    head,
    body: body.length > 0 ? body : [['No records found']],
    startY,
    ...PDF_THEME,
    didDrawPage: (data) => {
      // Footer on every page
      const pageCount = doc.internal.getNumberOfPages();
      doc.setFontSize(7);
      doc.setTextColor(150);
      doc.text(
        `Page ${data.pageNumber} of ${pageCount}`,
        doc.internal.pageSize.getWidth() - 25,
        doc.internal.pageSize.getHeight() - 5
      );
      doc.text(
        `Generated: ${formatDate(new Date(), 'dd MMM yyyy, hh:mm a')}`,
        14,
        doc.internal.pageSize.getHeight() - 5
      );
    },
  });
  return doc.lastAutoTable.finalY + 8;
};

/**
 * Generate a payment receipt PDF and return the doc (or auto-download).
 */
export const generateReceiptPDF = (receiptData, download = true) => {
  const {
    receiptNo, paymentDate, shopNo, ownerName, cnic, phone,
    amount, paymentMethod, totalSalePrice, totalReceived,
    remainingBalance, receivedBy, remarks, marketName,
    bankName, chequeNo, transactionId,
  } = receiptData;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });

  // Header
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, 148, 20, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(marketName || 'Real Estate Market', 10, 10);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Payment Receipt', 10, 16);
  doc.setTextColor(30, 30, 30);

  // Receipt Details
  const col1 = 10, col2 = 74;
  let y = 28;
  const row = (label, value, isRight = false) => {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(label + ':', isRight ? col2 : col1, y);
    doc.setFont('helvetica', 'normal');
    doc.text(String(value || '—'), isRight ? col2 + 28 : col1 + 28, y);
    if (!isRight) y += 6;
  };

  doc.setFillColor(240, 242, 255);
  doc.rect(8, 22, 132, 8, 'F');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(79, 70, 229);
  doc.text(`Receipt No: ${receiptNo}`, 10, 27);
  doc.setTextColor(30, 30, 30);
  y = 36;

  row('Date',         formatDate(paymentDate));
  row('Shop No',      shopNo);
  row('Owner Name',   ownerName);
  row('CNIC',         cnic);
  row('Phone',        phone);
  row('Payment Method', paymentMethod);

  if (bankName)       row('Bank Name', bankName);
  if (chequeNo)       row('Cheque No', chequeNo);
  if (transactionId)  row('Txn ID',    transactionId);

  // Amounts Box
  y += 4;
  doc.setFillColor(224, 231, 255);
  doc.rect(8, y, 132, 32, 'F');
  doc.setFontSize(8.5);
  const aY = y + 8;
  const amtRows = [
    ['Amount Paid',        formatCurrency(amount)],
    ['Total Sale Price',   formatCurrency(totalSalePrice)],
    ['Total Received',     formatCurrency(totalReceived)],
    ['Remaining Balance',  formatCurrency(remainingBalance)],
  ];
  amtRows.forEach(([lbl, val], i) => {
    doc.setFont('helvetica', 'bold');
    doc.text(lbl + ':', 12, aY + i * 7);
    doc.setFont('helvetica', 'normal');
    doc.text(val, 80, aY + i * 7);
  });
  y += 38;

  if (remarks) {
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.text('Remarks:', 10, y);
    doc.setFont('helvetica', 'normal');
    doc.text(remarks, 35, y);
    y += 8;
  }

  // Received By & Signature
  y += 6;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('Received By: ' + (receivedBy || '—'), 10, y);
  y += 10;
  doc.line(10, y, 70, y);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('Authorized Signature', 10, y + 4);

  if (download) {
    doc.save(`receipt-${receiptNo}.pdf`);
  }
  return doc;
};
