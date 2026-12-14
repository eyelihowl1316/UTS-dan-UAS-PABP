const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("./database.sqlite"); // sesuaikan seperti script sebelumnya

db.all("PRAGMA table_info(bookings)", (err, columns) => {
  if (err) {
    console.error(err.message);
    return db.close();
  }

  const names = columns.map((c) => c.name);
  const statements = [];

  if (!names.includes("user_id")) {
    statements.push("ALTER TABLE bookings ADD COLUMN user_id INTEGER REFERENCES users(id)");
  }
  if (!names.includes("source")) {
    statements.push("ALTER TABLE bookings ADD COLUMN source TEXT NOT NULL DEFAULT 'admin'");
  }

  if (!statements.length) {
    console.log("Kolom sudah ada, tidak ada yang diubah.");
    return db.close();
  }

  db.serialize(() => {
    statements.forEach((sql) =>
      db.run(sql, (e) => console.log(e ? "Gagal: " + e.message : "OK: " + sql)),
    );
    db.close();
  });
});