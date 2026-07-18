"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.log = log;
const path_1 = __importDefault(require("path"));
const sqlite3_1 = __importDefault(require("sqlite3"));
// init sqlite db
const dbPath = path_1.default.resolve(__dirname, '..', 'db.sqlite');
const db = new sqlite3_1.default.Database(dbPath);
// create athletes table if it doesn't exist
db.run(`CREATE TABLE IF NOT EXISTS athletes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    lastPaymentDate TEXT NOT NULL,
    daysPaid INTEGER DEFAULT 30,
    note TEXT,
    phone TEXT,
    avatar TEXT
)`);
// create a logging table
db.run(`CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    message TEXT NOT NULL
)`);
db.run(`CREATE INDEX IF NOT EXISTS idx_logs_date ON logs (date)`);
async function log(str) {
    const date = new Date().toISOString();
    db.run(`INSERT INTO logs (date, message) VALUES (?, ?)`, [date, str], (err) => {
        if (err) {
            console.error(err);
        }
    });
}
exports.default = db;
