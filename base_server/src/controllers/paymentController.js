const paymentModel = require('../models/paymentModel');
const { success, fail, errorResponse, parseId } = require('../middlewares_helpers/http_helpers');

const statuses = ['Menunggu', 'Terverifikasi', 'Refund'];

const getAll = async (req, res) => {
  try { success(res, 200, 'Pembayaran berhasil diambil', await paymentModel.findAll()); }
  catch (error) { errorResponse(res, error); }
};

const getById = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 400, 'ID pembayaran tidak valid');
  try {
    const payment = await paymentModel.findById(id);
    if (!payment) return fail(res, 404, 'Pembayaran tidak ditemukan');
    success(res, 200, 'Detail pembayaran berhasil diambil', payment);
  } catch (error) { errorResponse(res, error); }
};

const updateStatus = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 400, 'ID pembayaran tidak valid');
  if (!statuses.includes(req.body.status)) return fail(res, 400, 'Validasi gagal', 'status pembayaran tidak valid');
  try {
    const updated = await paymentModel.updateStatus(id, req.body.status);
    if (!updated) return fail(res, 404, 'Pembayaran tidak ditemukan');
    success(res, 200, 'Status pembayaran berhasil diperbarui', updated);
  } catch (error) { errorResponse(res, error); }
};


const rejectProof = async (req, res) => {
  const id = parseId(req.params.id);

  if (!id) {
    return fail(res, 400, 'ID pembayaran tidak valid');
  }

  const reason = String(req.body.reason || '').trim();

  if (!reason) {
    return fail(res, 400, 'Alasan penolakan wajib diisi');
  }

  try {
    const payment = await paymentModel.findById(id);

    if (!payment) {
      return fail(res, 404, 'Pembayaran tidak ditemukan');
    }

    if (payment.status === 'Terverifikasi') {
      return fail(
        res,
        400,
        'Pembayaran yang sudah diverifikasi tidak dapat ditolak.'
      );
    }

    if (!payment.proof_uri) {
      return fail(
        res,
        400,
        'Tidak ada bukti pembayaran yang dapat ditolak.'
      );
    }

    const { dbRun } = require('../middlewares_helpers/sqlite3_helpers');

    await dbRun(
      `UPDATE payments
       SET proof_uri = NULL,
           bank_account_id = NULL,
           rejection_reason = ?,
           status = 'Menunggu'
       WHERE id = ?`,
      [reason, id]
    );

    const updated = await paymentModel.findById(id);

    success(
      res,
      200,
      'Bukti pembayaran ditolak dan dapat diunggah ulang',
      updated
    );
  } catch (error) {
    errorResponse(res, error);
  }
};
s
module.exports = { getAll, getById, updateStatus, rejectProof };

