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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLogsHandler = getLogsHandler;
exports.alterAthleteHandler = alterAthleteHandler;
exports.createAthleteHandler = createAthleteHandler;
exports.deleteAthleteHandler = deleteAthleteHandler;
exports.getAthletesHandler = getAthletesHandler;
const db_1 = __importStar(require("./db"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
// Helper to save base64 avatar to file
function saveAvatar(avatarBase64, athleteName) {
    if (!avatarBase64 || !avatarBase64.startsWith("data:image/")) {
        return avatarBase64;
    }
    try {
        const matches = avatarBase64.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (!matches || matches.length !== 3) {
            return avatarBase64;
        }
        const dataBuffer = Buffer.from(matches[2], 'base64');
        const fileExt = matches[1].split('/')[1] || 'jpg';
        const cleanName = athleteName.replace(/[^a-zA-Z0-9]/g, '_');
        const filename = `avatar_${cleanName}_${Date.now()}.${fileExt}`;
        const avatarsDir = path_1.default.resolve(__dirname, '..', 'avatars');
        if (!fs_1.default.existsSync(avatarsDir)) {
            fs_1.default.mkdirSync(avatarsDir, { recursive: true });
        }
        fs_1.default.writeFileSync(path_1.default.join(avatarsDir, filename), dataBuffer);
        return `/avatars/${filename}`;
    }
    catch (e) {
        console.error("Error saving avatar:", e);
        return avatarBase64;
    }
}
// Helper to delete old avatar file from disk
function deleteOldAvatar(avatarPath) {
    if (!avatarPath || !avatarPath.startsWith("/avatars/")) {
        return;
    }
    try {
        const filename = avatarPath.replace("/avatars/", "");
        const filepath = path_1.default.resolve(__dirname, '..', 'avatars', filename);
        if (fs_1.default.existsSync(filepath)) {
            fs_1.default.unlinkSync(filepath);
        }
    }
    catch (e) {
        console.error("Error deleting old avatar:", e);
    }
}
function getAthletesHandler(req, res) {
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
    if (!name) {
        res.status(400).json({ error: "name is required" });
        return;
    }
    const savedAvatar = avatar ? saveAvatar(avatar, name) : undefined;
    db_1.default.run(`INSERT INTO athletes (name, lastPaymentDate, note, phone, avatar, daysPaid) VALUES (?, ?, ?, ?, ?, ?)`, [name, lastPaymentDate, note, phone, savedAvatar, daysPaid], (err) => {
        if (err) {
            if (savedAvatar) {
                deleteOldAvatar(savedAvatar);
            }
            if (err.message.includes("UNIQUE constraint failed")) {
                res.status(409).json({ error: "هذا الإسم مسجل بالفعل" });
            }
            else {
                res.status(500).json({ error: err.message });
            }
            (0, db_1.log)(`Error creating athlete: ${err.message}`);
            return;
        }
        (0, db_1.log)(`Created athlete ${name}, lastPaymentDate: ${lastPaymentDate}, note: ${note}, phone: ${phone}, daysPaid: ${daysPaid}`);
        res.json({ message: "success" });
    });
}
function deleteAthleteHandler(req, res) {
    const { id } = req.params;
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
        db_1.default.run(`DELETE FROM athletes WHERE id = ?`, [id], (err) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            if (row.avatar) {
                deleteOldAvatar(row.avatar);
            }
            (0, db_1.log)(`Deleted athlete with id: ${id}`);
            res.json({ message: "success" });
        });
    });
}
function alterAthleteHandler(req, res) {
    const { id, name, lastPaymentDate, note, phone, avatar, daysPaid } = req.body;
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
        let newAvatar = avatar;
        if (avatar && avatar !== row.avatar) {
            newAvatar = saveAvatar(avatar, name);
        }
        db_1.default.run(`UPDATE athletes SET lastPaymentDate = ?, note = ?, phone = ?, avatar = ?, name = ?, daysPaid = ? WHERE id = ?`, [lastPaymentDate, note, phone, newAvatar, name, daysPaid, id], (err) => {
            if (err) {
                if (newAvatar && newAvatar !== row.avatar) {
                    deleteOldAvatar(newAvatar);
                }
                if (err.message.includes("UNIQUE constraint failed")) {
                    res.status(409).json({ error: "هذا الإسم مسجل بالفعل" });
                }
                else {
                    res.status(500).json({ error: err.message });
                }
                return;
            }
            if (newAvatar !== row.avatar) {
                deleteOldAvatar(row.avatar);
            }
            (0, db_1.log)(`Altered athlete with id: ${id}, name: ${name}, lastPaymentDate: ${lastPaymentDate}, note: ${note}, phone: ${phone}, daysPaid: ${daysPaid}`);
            res.json({ message: "success" });
        });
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
