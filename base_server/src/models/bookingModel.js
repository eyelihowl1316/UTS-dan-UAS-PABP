const {
  dbRun,
  dbGet,
  dbAll,
} = require("../middlewares_helpers/sqlite3_helpers");

const select = `SELECT b.*, f.name AS field_name FROM bookings b
  JOIN fields f ON f.id = b.field_id`;

const findAll = () =>
  dbAll(`${select} ORDER BY b.booking_date DESC, b.start_time ASC`);
const findById = (id) => dbGet(`${select} WHERE b.id = ?`, [id]);

const findConflict = ({
  field_id,
  booking_date,
  start_time,
  end_time,
  excludeId = null,
}) => {
  let sql = `SELECT id, booking_code, start_time, end_time FROM bookings
    WHERE field_id = ?
      AND booking_date = ?
      AND status != 'Dibatalkan'
      AND start_time < ?
      AND end_time > ?`;
  const params = [field_id, booking_date, end_time, start_time];

  if (excludeId) {
    sql += ` AND id != ?`;
    params.push(excludeId);
  }

  sql += ` LIMIT 1`;
  return dbGet(sql, params);
};

const create = async (booking) => {
  const result = await dbRun(
    `INSERT INTO bookings
      (booking_code, customer, phone, field_id, booking_date, start_time, end_time,
       total_amount, status, payment_status, user_id, source, payment_method, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      booking.booking_code,
      booking.customer,
      booking.phone,
      booking.field_id,
      booking.booking_date,
      booking.start_time,
      booking.end_time,
      booking.total_amount,
      booking.status || "Menunggu",
      booking.payment_status || "Menunggu",
      booking.user_id || null,
      booking.source || "admin",
      booking.payment_method || "Transfer Bank",
      booking.expires_at || null,
    ],
  );
  return findById(result.lastID);
};

let queue = Promise.resolve();

const createIfAvailable = (booking) => {
  const run = async () => {
    await dbRun("BEGIN IMMEDIATE");
    try {
      const conflict = await findConflict({
        field_id: booking.field_id,
        booking_date: booking.booking_date,
        start_time: booking.start_time,
        end_time: booking.end_time,
      });

      if (conflict) {
        await dbRun("ROLLBACK");
        return { conflict };
      }
      const created = await create(booking);
      await dbRun("COMMIT");
      return { created };
    } catch (error) {
      await dbRun("ROLLBACK");
      throw error;
    }
  };

  const result = queue.then(run, run);
  queue = result.catch(() => {});
  return result;
};


const findByUser = (user_id) =>
  dbAll(
    `SELECT
      b.*,
      f.name AS field_name,
      EXISTS (
        SELECT 1
        FROM payments p
        WHERE p.booking_id = b.id
          AND p.proof_uri IS NOT NULL
      ) AS has_proof,
      (
        SELECT p.rejection_reason
        FROM payments p
        WHERE p.booking_id = b.id
        ORDER BY p.id DESC
        LIMIT 1
      ) AS rejection_reason
    FROM bookings b
    JOIN fields f ON f.id = b.field_id
    WHERE b.user_id = ?
    ORDER BY b.booking_date DESC, b.start_time ASC`,
    [user_id]
  );


const findBookedSlots = (field_id, booking_date) =>
  dbAll(
    `SELECT start_time, end_time FROM bookings
     WHERE field_id = ? AND booking_date = ? AND status != 'Dibatalkan'`,
    [field_id, booking_date],
  );

const update = async (id, booking) => {
  const current = await findById(id);
  if (!current) return null;
  await dbRun(
    `UPDATE bookings SET customer = ?, phone = ?, field_id = ?, booking_date = ?,
      start_time = ?, end_time = ?, total_amount = ?, status = ?, payment_status = ?,
      updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [
      booking.customer ?? current.customer,
      booking.phone ?? current.phone,
      booking.field_id ?? current.field_id,
      booking.booking_date ?? current.booking_date,
      booking.start_time ?? current.start_time,
      booking.end_time ?? current.end_time,
      booking.total_amount ?? current.total_amount,
      booking.status ?? current.status,
      booking.payment_status ?? current.payment_status,
      id,
    ],
  );
  await dbRun(
    `UPDATE payments SET amount = ? WHERE booking_id = ? AND status = 'Menunggu'`,
    [booking.total_amount ?? current.total_amount, id],
  );
  return findById(id);
};

const updateStatuses = async (id, { status, payment_status }) => {
  const current = await findById(id);
  if (!current) return null;
  await dbRun(
    `UPDATE bookings SET status = ?, payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [status ?? current.status, payment_status ?? current.payment_status, id],
  );
  return findById(id);
};

const remove = async (id) => {
  const result = await dbRun("DELETE FROM bookings WHERE id = ?", [id]);
  return result.changes > 0;
};

module.exports = {
  findAll,
  findById,
  findConflict,
  findByUser,
  findBookedSlots,
  create,
  createIfAvailable,
  update,
  updateStatuses,
  remove,
};
