const paymentModel = require("../models/paymentModel");
const bookingModel = require("../models/bookingModel");
const {
  success,
  fail,
  errorResponse,
  parseId,
} = require("../middlewares_helpers/http_helpers");
const { dbAll } = require("../middlewares_helpers/sqlite3_helpers");


const getBanks = async (req, res) => {
  try {
    const banks = await dbAll(
      `SELECT
        id,
        bank_name,
        account_number,
        account_holder AS account_name
       FROM bank_accounts
       WHERE active = 1
       ORDER BY bank_name ASC`,
      [],
    );

    success(res, 200, "Daftar rekening bank berhasil diambil", banks);
  } catch (e) {
    errorResponse(res, e);
  }
};


const getByBooking = async (req, res) => {
  const id = parseId(req.params.bookingId);

  if (!id) return fail(res, 400, "ID booking tidak valid");

  try {
    const booking = await bookingModel.findById(id);

    if (!booking || booking.user_id !== req.user.id) {
      return fail(res, 404, "Booking tidak ditemukan");
    }

    const payment = await paymentModel.findByBooking(id);

    if (!payment) return fail(res, 404, "Pembayaran tidak ditemukan");

    success(res, 200, "Pembayaran berhasil diambil", payment);
  } catch (e) {
    errorResponse(res, e);
  }
};

const submitProof = async (req, res) => {
  const id = parseId(req.params.bookingId);

  if (!id) return fail(res, 400, "ID booking tidak valid");

  const proof = String(req.body.proof_uri || "").trim();

  if (!proof) return fail(res, 400, "Bukti pembayaran wajib dilampirkan");

  if (proof.length > 12000000) {
    return fail(res, 413, "Ukuran bukti pembayaran terlalu besar");
  }

  try {
    const booking = await bookingModel.findById(id);

    if (!booking || booking.user_id !== req.user.id) {
      return fail(res, 404, "Booking tidak ditemukan");
    }

    if (booking.payment_method !== "Transfer Bank") {
      return fail(res, 400, "Booking ini tidak menggunakan transfer bank");
    }

    if (booking.status === "Dibatalkan") {
      return fail(res, 400, "Booking sudah tidak aktif");
    }

    const payment = await paymentModel.findByBooking(id);

    if (!payment || payment.proof_uri) {
      return fail(
        res,
        400,
        "Bukti pembayaran sudah dikirim atau pembayaran tidak tersedia",
      );
    }

    if (
      booking.expires_at &&
      Date.now() > new Date(booking.expires_at).getTime()
    ) {
      return fail(res, 400, "Waktu pembayaran telah kedaluwarsa");
    }

    const bankId = Number(req.body.bank_account_id);

    if (!Number.isInteger(bankId) || bankId < 1) {
      return fail(res, 400, "Pilih rekening tujuan transfer.");
    }

    const { dbGet } = require("../middlewares_helpers/sqlite3_helpers");

    const bank = await dbGet(
      "SELECT id FROM bank_accounts WHERE id = ? AND active = 1",
      [bankId],
    );

    if (!bank) return fail(res, 400, "Rekening tujuan tidak tersedia.");

    const saved = await paymentModel.submitProof(id, proof, bankId);

    success(
      res,
      200,
      "Bukti pembayaran berhasil dikirim dan menunggu verifikasi",
      saved,
    );
  } catch (e) {
    errorResponse(res, e);
  }
};

module.exports = {
  getBanks,
  getByBooking,
  submitProof,
};
