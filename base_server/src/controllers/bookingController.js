const crypto = require("crypto");
const fieldModel = require("../models/fieldModel");
const bookingModel = require("../models/bookingModel");
const paymentModel = require("../models/paymentModel");
const { dbGet } = require("../middlewares_helpers/sqlite3_helpers");
const {
  success,
  fail,
  errorResponse,
  parseId,
} = require("../middlewares_helpers/http_helpers");
const priceModel = require("../models/priceModel");
const scheduleModel = require("../models/scheduleModel");

const bookingStatuses = ["Menunggu", "Dikonfirmasi", "Dibatalkan"];
const paymentStatuses = ["Menunggu", "Lunas", "Refund"];

class PriceError extends Error {
  constructor(message) {
    super(message);
    this.name = "PriceError";
  }
}

const isDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
};
const isTime = (value) =>
  typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const toMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const conflictMessage = (conflict) =>
  `Jadwal bentrok dengan booking ${conflict.booking_code} (${conflict.start_time}-${conflict.end_time}) pada lapangan dan tanggal yang sama. Silakan pilih jam lain.`;

// Zona waktu tempat lapangan berada. Bisa diubah lewat APP_TIMEZONE di .env.
const APP_TIMEZONE = process.env.APP_TIMEZONE || "Asia/Jakarta";

// Tanggal dan jam saat ini menurut zona waktu lapangan, bukan zona waktu server.
function getNow() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type).value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

// Mengembalikan pesan error bila jadwal sudah lewat, atau null bila aman.
function validateNotInPast(bookingDate, startTime) {
  const now = getNow();
  if (bookingDate < now.date) {
    return `Tanggal ${bookingDate} sudah lewat. Pilih tanggal hari ini atau setelahnya.`;
  }
  if (bookingDate === now.date && startTime < now.time) {
    return `Jam mulai ${startTime} sudah lewat (sekarang pukul ${now.time}). Pilih jam yang belum lewat.`;
  }
  return null;
}

async function validateFieldAvailability(
  field,
  bookingDate,
  startTime,
  endTime,
) {
  if (field.status !== "Aktif") {
    return `${field.name} sedang dalam perawatan dan tidak dapat dipesan.`;
  }

  const [year, month, day] = bookingDate.split("-").map(Number);
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const schedules = await scheduleModel.findAll();

  const schedule = schedules.find((item) => {
    const label = String(item.day_label).toLowerCase();
    if (isWeekend)
      return (
        label.includes("sabtu") ||
        label.includes("minggu") ||
        label.includes("weekend")
      );
    return (
      label.includes("senin") ||
      label.includes("jumat") ||
      label.includes("weekday")
    );
  });

  if (!schedule || schedule.status !== "Buka") {
    return `Jadwal operasional untuk tanggal ${bookingDate} sedang tutup.`;
  }

  if (startTime < schedule.open_time || endTime > schedule.close_time) {
    return `Jam booking harus berada dalam jam operasional ${schedule.open_time}-${schedule.close_time}.`;
  }

  return null;
}

function calculateTotal(hourlyRate, startTime, endTime) {
  const hours = (toMinutes(endTime) - toMinutes(startTime)) / 60;
  return Math.round(Number(hourlyRate) * hours);
}

function getPeriod(bookingDate) {
  const [year, month, day] = bookingDate.split("-").map(Number);

  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  return dayOfWeek === 0 || dayOfWeek === 6 ? "Weekend" : "Weekday";
}

async function calculateBookingPrice(field, bookingDate, startTime, endTime) {
  const fieldId = field.id ?? field.field_id;
  const label = field.name ? `${field.name}` : `ID ${fieldId}`;
  const period = getPeriod(bookingDate);

  const prices = await priceModel.findByFieldAndPeriod(fieldId, period);

  const notCovered = () =>
    new PriceError(
      `Tarif ${period} untuk ${label} tidak mencakup seluruh jam booking (${startTime}-${endTime}).`,
    );

  if (!prices.length) throw notCovered();

  const ranges = prices.map((p) => ({
    period: p.period,
    start: toMinutes(p.start_time),
    end: toMinutes(p.end_time),
    price: Number(p.price),
  }));

  const start = toMinutes(startTime);
  const end = toMinutes(endTime);

  let total = 0;

  for (let minute = start; minute < end; minute++) {
    
    const covering = ranges.filter((r) => minute >= r.start && minute < r.end);
    if (!covering.length) throw notCovered();

    
    const chosen = covering.find((r) => r.period === period) ?? covering[0];
    total += chosen.price / 60;
  }

  return Math.round(total);
}
function validate(body, partial = false) {
  const output = {};
  const requiredText = ["customer", "phone"];
  for (const key of requiredText) {
    if (body[key] === undefined && partial) continue;
    if (typeof body[key] !== "string" || !body[key].trim())
      return `${key} wajib diisi`;
    output[key] = body[key].trim();
  }
  if (body.field_id !== undefined || !partial) {
    const fieldId = Number(body.field_id);
    if (!Number.isInteger(fieldId) || fieldId < 1)
      return "field_id tidak valid";
    output.field_id = fieldId;
  }
  if (body.booking_date !== undefined || !partial) {
    if (!isDate(body.booking_date))
      return "booking_date harus berformat YYYY-MM-DD";
    output.booking_date = body.booking_date;
  }
  for (const key of ["start_time", "end_time"]) {
    if (body[key] === undefined && partial) continue;
    if (!isTime(body[key])) return `${key} harus menggunakan format HH:MM`;
    output[key] = body[key];
  }
  if (
    output.start_time &&
    output.end_time &&
    output.start_time >= output.end_time
  ) {
    return "Jam selesai harus setelah jam mulai";
  }

  if (body.status !== undefined) {
    if (!bookingStatuses.includes(body.status))
      return "status booking tidak valid";
    output.status = body.status;
  }
  if (body.payment_status !== undefined) {
    if (!paymentStatuses.includes(body.payment_status))
      return "payment_status tidak valid";
    output.payment_status = body.payment_status;
  }
  return output;
}

const getAll = async (req, res) => {
  try {
    success(res, 200, "Booking berhasil diambil", await bookingModel.findAll());
  } catch (error) {
    console.error("BOOKING ERROR:", error);
    errorResponse(res, error);
  }
};

const getById = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 400, "ID booking tidak valid");
  try {
    const booking = await bookingModel.findById(id);
    if (!booking) return fail(res, 404, "Booking tidak ditemukan");
    success(res, 200, "Detail booking berhasil diambil", booking);
  } catch (error) {
    errorResponse(res, error);
  }
};

const create = async (req, res) => {
  const isCustomer = req.user.role === "customer";
  let body = req.body;

  if (isCustomer) {
    // Nama diambil dari akun, bukan dari input customer
    const user = await dbGet("SELECT name FROM users WHERE id = ?", [req.user.id]);
    if (!user) return fail(res, 401, "Akun tidak ditemukan");
    body = { ...req.body, customer: user.name };
  }

  const booking = validate(body);

  if (typeof booking === "string") {
    console.warn("BOOKING VALIDASI GAGAL:", booking, "| body:", req.body);
    return fail(res, 400, "Validasi gagal", booking);
  }

  try {
    const field = await fieldModel.findById(booking.field_id);

    if (!field) {
      return fail(res, 400, "Lapangan tidak ditemukan");
    }

    if (isCustomer) {
      const today = getNow().date;
      const maxDate = new Date(`${today}T00:00:00Z`);
      maxDate.setUTCDate(maxDate.getUTCDate() + 2);
      const lastAllowed = maxDate.toISOString().slice(0, 10);
      if (booking.booking_date < today || booking.booking_date > lastAllowed) {
        return fail(res, 400, "Tanggal pemesanan hanya tersedia untuk tiga hari mulai hari ini.");
      }
    }
    const pastError = validateNotInPast(
      booking.booking_date,
      booking.start_time,
    );
    if (pastError) {
      return fail(res, 400, "Jadwal tidak valid", pastError);
    }

    const availabilityError = await validateFieldAvailability(
      field,
      booking.booking_date,
      booking.start_time,
      booking.end_time,
    );
    if (availabilityError) {
      return fail(
        res,
        409,
        "Lapangan/jadwal tidak tersedia",
        availabilityError,
      );
    }


    booking.total_amount = await calculateBookingPrice(
      field,
      booking.booking_date,
      booking.start_time,
      booking.end_time,
    );

    const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();

    booking.booking_code = `BK-${Date.now().toString().slice(-6)}-${suffix}`;
    booking.payment_method = req.body.payment_method === 'Bayar di Tempat' ? 'Bayar di Tempat' : 'Transfer Bank';
    booking.expires_at = booking.payment_method === 'Transfer Bank'
      ? new Date(Date.now() + 10 * 60 * 1000).toISOString()
      : null;

    booking.status = "Menunggu";
    booking.payment_status = "Menunggu";

    booking.user_id = isCustomer ? req.user.id : null;
    booking.source = isCustomer ? "app" : "admin";

    const { created, conflict } = await bookingModel.createIfAvailable(booking);

    if (conflict) {
      return fail(res, 409, "Jadwal bentrok", conflictMessage(conflict));
    }

    await paymentModel.createForBooking(created);

    success(res, 201, "Booking berhasil dibuat", created);
  } catch (error) {
    if (error instanceof PriceError) {
      return fail(res, 400, error.message, error.message);
    }
    console.error("BOOKING ERROR:", error);
    errorResponse(res, error);
  }
};

const update = async (req, res) => {
  const id = parseId(req.params.id);

  if (!id) {
    return fail(res, 400, "ID booking tidak valid");
  }

  const booking = validate(req.body, true);

  if (typeof booking === "string") {
    return fail(res, 400, "Validasi gagal", booking);
  }

  try {
    const existing = await bookingModel.findById(id);

    if (!existing) {
      return fail(res, 404, "Booking tidak ditemukan");
    }

    const fieldId = booking.field_id ?? existing.field_id;
    const bookingDate = booking.booking_date ?? existing.booking_date;
    const startTime = booking.start_time ?? existing.start_time;
    const endTime = booking.end_time ?? existing.end_time;

    if (startTime >= endTime) {
      return fail(
        res,
        400,
        "Validasi gagal",
        "Jam selesai harus setelah jam mulai",
      );
    }

    const field = await fieldModel.findById(fieldId);

    if (!field) {
      return fail(res, 400, "Lapangan tidak ditemukan");
    }

    const finalStatus = booking.status ?? existing.status;
    if (finalStatus !== "Dibatalkan") {
      // Hanya diperiksa bila jadwal diubah, supaya booking lama yang sudah
      // lewat tetap bisa diedit datanya (nama, telepon).
      const scheduleChanged =
        bookingDate !== existing.booking_date ||
        startTime !== existing.start_time ||
        endTime !== existing.end_time;
      if (scheduleChanged) {
        const pastError = validateNotInPast(bookingDate, startTime);
        if (pastError) {
          return fail(res, 400, "Jadwal tidak valid", pastError);
        }
      }

      const availabilityError = await validateFieldAvailability(
        field,
        bookingDate,
        startTime,
        endTime,
      );
      if (availabilityError) {
        return fail(
          res,
          409,
          "Lapangan/jadwal tidak tersedia",
          availabilityError,
        );
      }
    }

    if (finalStatus !== "Dibatalkan") {
      const conflict = await bookingModel.findConflict({
        field_id: fieldId,
        booking_date: bookingDate,
        start_time: startTime,
        end_time: endTime,
        excludeId: id,
      });

      if (conflict) {
        return fail(res, 409, "Jadwal bentrok", conflictMessage(conflict));
      }
    }

    booking.total_amount = await calculateBookingPrice(
      field,
      bookingDate,
      startTime,
      endTime,
    );

    const updated = await bookingModel.update(id, booking);

    if (!updated) {
      return fail(res, 404, "Booking tidak ditemukan");
    }

    success(res, 200, "Booking berhasil diperbarui", updated);
  } catch (error) {
    if (error instanceof PriceError) {
      return fail(res, 400, error.message, error.message);
    }
    console.error("BOOKING UPDATE ERROR:", error);
    errorResponse(res, error);
  }
};

const updateStatus = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 400, "ID booking tidak valid");
  const { status } = req.body;
  if (!bookingStatuses.includes(status))
    return fail(res, 400, "Validasi gagal", "status booking tidak valid");
  try {
    const existing = await bookingModel.findById(id);
    if (!existing) return fail(res, 404, "Booking tidak ditemukan");

    if (status !== "Dibatalkan") {
      const field = await fieldModel.findById(existing.field_id);
      if (!field) return fail(res, 400, "Lapangan tidak ditemukan");

      const availabilityError = await validateFieldAvailability(
        field,
        existing.booking_date,
        existing.start_time,
        existing.end_time,
      );
      if (availabilityError) {
        return fail(
          res,
          409,
          "Lapangan/jadwal tidak tersedia",
          availabilityError,
        );
      }

      const conflict = await bookingModel.findConflict({
        field_id: existing.field_id,
        booking_date: existing.booking_date,
        start_time: existing.start_time,
        end_time: existing.end_time,
        excludeId: id,
      });

      if (conflict) {
        return fail(res, 409, "Jadwal bentrok", conflictMessage(conflict));
      }
    }

    const updated = await bookingModel.updateStatuses(id, { status });
    if (!updated) return fail(res, 404, "Booking tidak ditemukan");
    success(res, 200, "Status booking berhasil diperbarui", updated);
  } catch (error) {
    errorResponse(res, error);
  }
};

const remove = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 400, "ID booking tidak valid");
  try {
    if (!(await bookingModel.remove(id)))
      return fail(res, 404, "Booking tidak ditemukan");
    success(res, 200, "Booking berhasil dihapus");
  } catch (error) {
    errorResponse(res, error);
  }
};

const getMine = async (req, res) => {
  try {
    const rows = await bookingModel.findByUser(req.user.id);
    success(res, 200, "Booking Anda berhasil diambil", rows);
  } catch (error) {
    errorResponse(res, error);
  }
};

const cancelMine = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 400, "ID booking tidak valid");
  try {
    const existing = await bookingModel.findById(id);

    // Booking orang lain dijawab "tidak ditemukan", bukan "dilarang"
    if (!existing || existing.user_id !== req.user.id) {
      return fail(res, 404, "Booking tidak ditemukan");
    }
    if (existing.status === "Dibatalkan") {
      return fail(res, 400, "Booking sudah dibatalkan");
    }
    const startsAt = new Date(`${existing.booking_date}T${existing.start_time}:00+07:00`).getTime();
    if (startsAt - Date.now() <= 60 * 60 * 1000) {
      return fail(res, 400, "Pembatalan hanya dapat dilakukan lebih dari satu jam sebelum jadwal dimulai.");
    }
    const updated = await bookingModel.updateStatuses(id, { status: "Dibatalkan" });
    if (existing.payment_status === "Lunas") {
      const { dbRun } = require("../middlewares_helpers/sqlite3_helpers");
      await dbRun("UPDATE bookings SET refund_status = 'Menunggu Refund', refund_amount = total_amount, refund_requested_at = CURRENT_TIMESTAMP WHERE id = ?", [id]);
    }
    success(res, 200, "Booking berhasil dibatalkan", await bookingModel.findById(id));
  } catch (error) {
    errorResponse(res, error);
  }
};

const getAvailability = async (req, res) => {
  const fieldId = Number(req.query.field_id);
  const date = req.query.date;

  if (!Number.isInteger(fieldId) || fieldId < 1) {
    return fail(res, 400, "field_id tidak valid");
  }
  if (!isDate(date)) {
    return fail(res, 400, "date harus berformat YYYY-MM-DD");
  }

  const today = getNow().date;
  const maxDate = new Date(`${today}T00:00:00Z`);
  maxDate.setUTCDate(maxDate.getUTCDate() + 2);
  const lastAllowed = maxDate.toISOString().slice(0, 10);
  if (date < today || date > lastAllowed) return fail(res, 400, "Jadwal hanya dapat dilihat untuk tiga hari mulai hari ini.");
  try {
    const field = await fieldModel.findById(fieldId);
    if (!field) return fail(res, 404, "Lapangan tidak ditemukan");

    // Cari jadwal operasional untuk hari itu (logika sama dengan validateFieldAvailability)
    const [year, month, day] = date.split("-").map(Number);
    const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const schedules = await scheduleModel.findAll();

    const schedule = schedules.find((item) => {
      const label = String(item.day_label).toLowerCase();
      if (isWeekend) {
        return label.includes("sabtu") || label.includes("minggu") || label.includes("weekend");
      }
      return label.includes("senin") || label.includes("jumat") || label.includes("weekday");
    });

    const isOpen = field.status === "Aktif" && schedule && schedule.status === "Buka";

    const booked = isOpen ? await bookingModel.findBookedSlots(fieldId, date) : [];

    success(res, 200, "Ketersediaan berhasil diambil", {
      field_id: fieldId,
      field_name: field.name,
      date,
      is_open: Boolean(isOpen),
      open_time: isOpen ? schedule.open_time : null,
      close_time: isOpen ? schedule.close_time : null,
      booked,
    });
  } catch (error) {
    errorResponse(res, error);
  }
};

module.exports = {
  getAll,
  getById,
  getMine,
  getAvailability,
  create,
  update,
  updateStatus,
  cancelMine,
  remove,

};