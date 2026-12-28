import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { config } from '../config/env.js';

const GOLD = '#C8A24A';
const BLACK = '#0B0B0B';
const GRAY = '#666666';
const LIGHT = '#F4F1EA';

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function money(value) {
  return `$${(Number(value) || 0).toFixed(2)}`;
}

function finish(doc, file) {
  return new Promise((resolve, reject) => {
    const stream = fs.createWriteStream(file);
    stream.on('finish', () => resolve(file));
    stream.on('error', reject);
    doc.pipe(stream);
    doc.end();
  });
}

function header(doc, title, subtitle) {
  doc.rect(0, 0, doc.page.width, 110).fill(BLACK);
  doc.fill(GOLD).font('Helvetica-Bold').fontSize(26).text('AUTOLUX', 50, 34);
  doc.fill('#FFFFFF').font('Helvetica').fontSize(10).text('PREMIUM AUTOMOTIVE', 50, 64, { characterSpacing: 2 });
  doc.fill('#FFFFFF').font('Helvetica-Bold').fontSize(14).text(title, 50, 86);
  if (subtitle) doc.fill('#BBBBBB').font('Helvetica').fontSize(9).text(subtitle, 50, 100);
  doc.fill('#000000');
  doc.y = 130;
}

export async function generateContractPdf({ reservation, vehicle, branch, user }) {
  ensureDir(config.paths.pdfs);
  const file = path.join(config.paths.pdfs, `contract-${reservation.reference}.pdf`);
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  header(doc, 'RENTAL AGREEMENT', `Contract ${reservation.reference} · Terms ${reservation.pricing?.acceptedTermsVersion || 'v1'}`);

  doc.fill('#111111').font('Helvetica-Bold').fontSize(12).text('Customer');
  doc.font('Helvetica').fontSize(10).fill('#333333');
  doc.text(`${reservation.driver?.fullName || user.full_name}`);
  doc.text(`${user.email}`);
  if (reservation.driver?.phone) doc.text(`Phone: ${reservation.driver.phone}`);
  if (reservation.driver?.licenseNumber) {
    doc.text(`Driver licence: ${reservation.driver.licenseNumber} (${reservation.driver.licenseRegion || '—'}, expires ${reservation.driver.licenseExpiresAt || '—'})`);
  }

  doc.moveDown(0.8);
  doc.fill('#111111').font('Helvetica-Bold').fontSize(12).text('Vehicle');
  doc.font('Helvetica').fontSize(10).fill('#333333');
  doc.text(`${vehicle.year} ${vehicle.make} ${vehicle.model}`);
  doc.text(`Category: ${vehicle.category} · ${vehicle.transmission} · ${vehicle.fuel_type} · ${vehicle.seats} seats`);
  if (vehicle.plate) doc.text(`Plate: ${vehicle.plate}`);

  doc.moveDown(0.8);
  doc.fill('#111111').font('Helvetica-Bold').fontSize(12).text('Rental period');
  doc.font('Helvetica').fontSize(10).fill('#333333');
  doc.text(`Pickup: ${new Date(reservation.pickup_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}`);
  doc.text(`Return: ${new Date(reservation.return_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}`);
  doc.text(`Duration: ${reservation.days} day(s)`);
  doc.text(`Pickup branch: ${branch?.name || reservation.pickup_branch_name || '—'}`);
  if (reservation.delivery_type === 'delivery' && reservation.delivery_address) {
    const a = reservation.delivery_address;
    doc.text(`Delivery to: ${a.line1}, ${a.city}, ${a.state} ${a.zip}`);
  }

  doc.moveDown(0.8);
  const p = reservation.pricing || {};
  const rows = [
    ['Rental', money(p.base)],
    ['Insurance', money(p.insuranceTotal)],
    ['Extras', money(p.extrasTotal)],
    ['Delivery', money(p.deliveryFee)],
    ['Discount', `- ${money(p.discount)}`],
    [`Tax (${((p.taxRate || 0) * 100).toFixed(2)}%)`, money(p.tax)],
    ['Total', money(p.total)],
    ['Refundable deposit', money(p.deposit)],
    ['Paid', money(reservation.amount_paid)],
    ['Balance due', money(reservation.balance_due)],
  ];
  const startY = doc.y;
  doc.rect(50, startY, 495, rows.length * 18 + 10).stroke('#DDD6C4');
  let y = startY + 8;
  rows.forEach(([label, value], i) => {
    const bold = label === 'Total' || label === 'Balance due';
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(10)
      .fill(bold ? BLACK : GRAY).text(label, 62, y, { width: 300 });
    doc.text(value, 380, y, { width: 150, align: 'right' });
    y += 18;
  });
  doc.y = y + 14;

  doc.fill('#111111').font('Helvetica-Bold').fontSize(10).text('Terms & conditions');
  doc.font('Helvetica').fontSize(8.5).fill('#444444').text(
    'The renter agrees to return the vehicle in the same condition, at the agreed time and location, with the agreed fuel level. ' +
    'The renter is responsible for traffic violations, tolls and any damage not covered by the selected protection. ' +
    'Late returns may incur additional charges. The refundable deposit is released after a satisfactory return inspection. ' +
    'This document is a system-generated rental record and is not legal advice. State-specific requirements should be reviewed by counsel.',
    { align: 'justify' },
  );

  doc.moveDown(1.2);
  doc.font('Helvetica').fontSize(9).fill(GRAY).text(
    `Accepted electronically on ${p.acceptedAt ? new Date(p.acceptedAt).toLocaleString('en-US') : new Date(reservation.created_at).toLocaleString('en-US')}.`,
  );
  doc.text(`Generated ${new Date().toLocaleString('en-US')} · AutoLux · autolux.example`, 50, doc.page.height - 60);

  return finish(doc, file);
}

export async function generateReceiptPdf({ payment, user }) {
  ensureDir(config.paths.pdfs);
  const file = path.join(config.paths.pdfs, `receipt-${payment.reference}.pdf`);
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  header(doc, 'PAYMENT RECEIPT', `Receipt ${payment.reference}`);

  doc.fill('#111111').font('Helvetica-Bold').fontSize(12).text('Billed to');
  doc.font('Helvetica').fontSize(10).fill('#333333').text(user?.full_name || 'AutoLux customer');
  doc.text(user?.email || '');

  doc.moveDown(1);
  const rows = [
    ['Description', payment.purpose?.replace(/_/g, ' ') || 'Payment'],
    ['Provider', payment.provider],
    ['Status', payment.status],
    ['Amount', money(payment.amount)],
    ['Date', new Date(payment.created_at).toLocaleString('en-US')],
  ];
  const y0 = doc.y;
  doc.rect(50, y0, 495, rows.length * 20 + 12).fillAndStroke(LIGHT, '#E4DDCB');
  let y = y0 + 10;
  rows.forEach(([label, value]) => {
    doc.fill(GRAY).font('Helvetica').fontSize(10).text(label, 66, y);
    doc.fill(BLACK).font('Helvetica-Bold').text(String(value), 300, y, { width: 230, align: 'right' });
    y += 20;
  });
  doc.y = y + 24;
  doc.fill(GRAY).font('Helvetica').fontSize(9).text('Thank you for choosing AutoLux. This receipt is generated from verified payment records.', { align: 'center' });
  doc.text('AutoLux · autolux.example', 50, doc.page.height - 60, { align: 'center' });
  return finish(doc, file);
}
