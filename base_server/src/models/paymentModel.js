const {
  dbRun,
  dbGet,
  dbAll,
} = require("../middlewares_helpers/sqlite3_helpers");

const select = `SELECT p.*, b.booking_code, b.customer FROM payments p
  JOIN bookings b ON b.id = p.booking_id`;

const findAll = () =>
  dbAll(`${select} ORDER BY p.payment_date DESC, p.id DESC`);
const findById = (id) => dbGet(`${select} WHERE p.id = ?`, [id]);

const createForBooking = async (booking) => {
  const transactionCode = `TRX-${Date.now().toString().slice(-6)}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`;
  await dbRun(
    `INSERT INTO payments (transaction_code, booking_id, method, amount, status, expires_at)
     VALUES (?, ?, ?, ?, 'Menunggu', ?)`,
    [transactionCode, booking.id, booking.payment_method || 'Transfer Bank', booking.total_amount, booking.expires_at || null],
  );
};

const findByBooking = (bookingId) => dbGet(`${select} WHERE p.booking_id = ?`, [bookingId]);
const submitProof = async (bookingId, proofUri, bankAccountId) => {
  await dbRun("UPDATE payments SET proof_uri = ?, bank_account_id = ?, rejection_reason = NULL WHERE booking_id = ? AND status = 'Menunggu'", [proofUri, bankAccountId, bookingId]);
  return findByBooking(bookingId);
};
const updateStatus = async (id, status) => {
  const payment = await findById(id);
  if (!payment) return null;
  await dbRun("UPDATE payments SET status = ? WHERE id = ?", [status, id]);
  const bookingPaymentStatus = status === "Terverifikasi" ? "Lunas" : status;
  await dbRun(
    `UPDATE bookings SET payment_status = ?, refund_status = CASE WHEN ? = 'Refund' THEN 'Refund Berhasil' ELSE refund_status END, refund_completed_at = CASE WHEN ? = 'Refund' THEN CURRENT_TIMESTAMP ELSE refund_completed_at END, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [bookingPaymentStatus, bookingPaymentStatus, bookingPaymentStatus, payment.booking_id],
  );
  return findById(id);
};

module.exports = {
  findAll,
  findById,
  findByBooking,
  submitProof,
  createForBooking,
  updateStatus,
};
