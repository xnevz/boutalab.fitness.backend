import path from "path";
import sqlite3 from "sqlite3";

// init sqlite db
const dbPath = path.resolve(__dirname, '..', 'db.sqlite');
const db = new sqlite3.Database(dbPath);

export interface Athlete {
    id: number;
    name: string;
    lastPaymentDate: Date;
    note?: string;
    phone?: string;
    daysPaid?: number;
    avatar?: string;
}

// create tables sequentially inside serialize to avoid race conditions
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS athletes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        lastPaymentDate TEXT NOT NULL,
        daysPaid INTEGER DEFAULT 30,
        note TEXT,
        phone TEXT,
        avatar TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        message TEXT NOT NULL
    )`);

    db.run(`CREATE INDEX IF NOT EXISTS idx_logs_date ON logs (date)`);

    db.run(`CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    )`);

    db.run(`INSERT OR IGNORE INTO settings (key, value) VALUES ('gym_name', 'النادي الهاوي لكمال الأجسام رميساء')`);
});


export async function log(str: string) {

    const date = new Date().toISOString();

    db.run(`INSERT INTO logs (date, message) VALUES (?, ?)`, [date, str], (err) => {
        if (err) {
            console.error(err);
        }
    });
}
export default db;