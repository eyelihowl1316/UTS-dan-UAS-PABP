const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("./database.sqlite"); // sama seperti script sebelumnya
const email = process.argv[2];

if (!email) {
  console.log("Pemakaian: node make-owner.js rajabagus@gmail.com");
  process.exit(1);
}

db.run("UPDATE users SET role = 'owner' WHERE email = ?", [email], function (err) {
  if (err) console.error(err.message);
  else console.log(this.changes ? "Berhasil jadi owner." : "Email tidak ditemukan.");
  db.close();
});