"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLogsHandler = getLogsHandler;
exports.alterAthleteHandler = alterAthleteHandler;
exports.createAthleteHandler = createAthleteHandler;
exports.deleteAthleteHandler = deleteAthleteHandler;
exports.getAthletesHandler = getAthletesHandler;
const db_1 = __importStar(require("./db"));
function getAthletesHandler(req, res) {
    // get all athletes from sqlite3 db
    db_1.default.all("SELECT * FROM athletes", (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
}
function createAthleteHandler(req, res) {
    let { name, lastPaymentDate, note, phone, avatar, daysPaid } = req.body;
    // check name exists
    if (!name) {
        res.status(400).json({ error: "name is required" });
        return;
    }
    db_1.default.run(`INSERT INTO athletes (name, lastPaymentDate, note, phone, avatar, daysPaid) VALUES (?, ?, ?, ?, ?, ?)`, [name, lastPaymentDate, note, phone, avatar, daysPaid], (err) => {
        if (err) {
            res.status(500).json({ error: err.message });
            (0, db_1.log)(`Error creating athlete: ${err.message}`);
            return;
        }
        (0, db_1.log)(`Created athlete ${name}, lastPaymentDate: ${lastPaymentDate}, note: ${note}, phone: ${phone}, daysPaid: ${daysPaid}`);
        res.json({ message: "success" });
    });
}
function deleteAthleteHandler(req, res) {
    const { id } = req.params;
    // get the athlete before deleting
    db_1.default.get("SELECT * FROM athletes WHERE id = ?", [id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (!row) {
            res.status(404).json({ error: "athlete not found" });
            return;
        }
        (0, db_1.log)(`Deleting athlete with id: ${id}, name: ${row.name}, lastPaymentDate: ${row.lastPaymentDate}, note: ${row.note}, phone: ${row.phone}, daysPaid: ${row.daysPaid}`);
    });
    db_1.default.run(`DELETE FROM athletes WHERE id = ?`, [id], (err) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        (0, db_1.log)(`Deleted athlete with id: ${id}`);
        res.json({ message: "success" });
    });
}
function alterAthleteHandler(req, res) {
    const { id, name, lastPaymentDate, note, phone, avatar, daysPaid } = req.body;
    // get athlete before deleting
    db_1.default.get("SELECT * FROM athletes WHERE id = ?", [id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (!row) {
            res.status(404).json({ error: "athlete not found" });
            return;
        }
        (0, db_1.log)(`Altering athlete with id: ${id}, name: ${row.name}, lastPaymentDate: ${row.lastPaymentDate}, note: ${row.note}, phone: ${row.phone}, daysPaid: ${row.daysPaid}`);
    });
    db_1.default.run(`UPDATE athletes SET lastPaymentDate = ?, note = ?, phone = ?, avatar = ?, name = ?, daysPaid = ? WHERE id = ?`, [lastPaymentDate, note, phone, avatar, name, daysPaid, id], (err) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        (0, db_1.log)(`Altered athlete with id: ${id}, name: ${name}, lastPaymentDate: ${lastPaymentDate}, note: ${note}, phone: ${phone}, daysPaid: ${daysPaid}`);
        res.json({ message: "success" });
    });
}
async function getLogsHandler(req, res) {
    db_1.default.all("SELECT * FROM logs", (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
}
