import { Request, Response } from "express";
import db, { Athlete, log } from "./db";
import fs from "fs";
import path from "path";

// Helper to save base64 avatar to file
function saveAvatar(avatarBase64: string, athleteName: string): string {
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
        const avatarsDir = path.resolve(__dirname, '..', 'avatars');

        if (!fs.existsSync(avatarsDir)) {
            fs.mkdirSync(avatarsDir, { recursive: true });
        }

        fs.writeFileSync(path.join(avatarsDir, filename), dataBuffer);
        return `/avatars/${filename}`;
    } catch (e) {
        console.error("Error saving avatar:", e);
        return avatarBase64;
    }
}

// Helper to delete old avatar file from disk
function deleteOldAvatar(avatarPath?: string) {
    if (!avatarPath || !avatarPath.startsWith("/avatars/")) {
        return;
    }
    try {
        const filename = avatarPath.replace("/avatars/", "");
        const filepath = path.resolve(__dirname, '..', 'avatars', filename);
        if (fs.existsSync(filepath)) {
            fs.unlinkSync(filepath);
        }
    } catch (e) {
        console.error("Error deleting old avatar:", e);
    }
}

function getAthletesHandler(req: Request, res: Response) {
    db.all<Athlete>("SELECT * FROM athletes", (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
}

function createAthleteHandler(req: Request, res: Response) {
    let { name, lastPaymentDate, note, phone, avatar, daysPaid } = req.body as Athlete;
    if (!name) {
        res.status(400).json({ error: "name is required" });
        return;
    }

    const savedAvatar = avatar ? saveAvatar(avatar, name) : undefined;

    db.run(
        `INSERT INTO athletes (name, lastPaymentDate, note, phone, avatar, daysPaid) VALUES (?, ?, ?, ?, ?, ?)`,
        [name, lastPaymentDate, note, phone, savedAvatar, daysPaid],
        (err) => {
            if (err) {
                if (savedAvatar) {
                    deleteOldAvatar(savedAvatar);
                }
                if (err.message.includes("UNIQUE constraint failed")) {
                    res.status(409).json({ error: "هذا الإسم مسجل بالفعل" });
                } else {
                    res.status(500).json({ error: err.message });
                }
                log(`Error creating athlete: ${err.message}`);
                return;
            }

            log(`Created athlete ${name}, lastPaymentDate: ${lastPaymentDate}, note: ${note}, phone: ${phone}, daysPaid: ${daysPaid}`);
            res.json({ message: "success" });
        }
    );
}

function deleteAthleteHandler(req: Request, res: Response) {
    const { id } = req.params;

    db.get<Athlete>("SELECT * FROM athletes WHERE id = ?", [id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (!row) {
            res.status(404).json({ error: "athlete not found" });
            return;
        }

        log(`Deleting athlete with id: ${id}, name: ${row.name}, lastPaymentDate: ${row.lastPaymentDate}, note: ${row.note}, phone: ${row.phone}, daysPaid: ${row.daysPaid}`);
        
        db.run(`DELETE FROM athletes WHERE id = ?`, [id], (err) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }

            if (row.avatar) {
                deleteOldAvatar(row.avatar);
            }

            log(`Deleted athlete with id: ${id}`);
            res.json({ message: "success" });
        });
    });
}

function alterAthleteHandler(req: Request, res: Response) {
    const { id, name, lastPaymentDate, note, phone, avatar, daysPaid } = req.body as Athlete;

    db.get<Athlete>("SELECT * FROM athletes WHERE id = ?", [id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (!row) {
            res.status(404).json({ error: "athlete not found" });
            return;
        }

        log(`Altering athlete with id: ${id}, name: ${row.name}, lastPaymentDate: ${row.lastPaymentDate}, note: ${row.note}, phone: ${row.phone}, daysPaid: ${row.daysPaid}`);

        let newAvatar = avatar;
        if (avatar && avatar !== row.avatar) {
            newAvatar = saveAvatar(avatar, name);
        }

        db.run(
            `UPDATE athletes SET lastPaymentDate = ?, note = ?, phone = ?, avatar = ?, name = ?, daysPaid = ? WHERE id = ?`,
            [lastPaymentDate, note, phone, newAvatar, name, daysPaid, id],
            (err) => {
                if (err) {
                    if (newAvatar && newAvatar !== row.avatar) {
                        deleteOldAvatar(newAvatar);
                    }
                    if (err.message.includes("UNIQUE constraint failed")) {
                        res.status(409).json({ error: "هذا الإسم مسجل بالفعل" });
                    } else {
                        res.status(500).json({ error: err.message });
                    }
                    return;
                }

                if (newAvatar !== row.avatar) {
                    deleteOldAvatar(row.avatar);
                }

                log(`Altered athlete with id: ${id}, name: ${name}, lastPaymentDate: ${lastPaymentDate}, note: ${note}, phone: ${phone}, daysPaid: ${daysPaid}`);
                res.json({ message: "success" });
            }
        );
    });
}

export async function getLogsHandler(req: Request, res: Response) {
    db.all("SELECT * FROM logs", (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
}

export function getSettingsHandler(req: Request, res: Response) {
    db.all<{ key: string; value: string }>("SELECT * FROM settings", (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        const settings: Record<string, string> = {};
        for (const row of rows) {
            settings[row.key] = row.value;
        }
        res.json(settings);
    });
}

export function updateSettingsHandler(req: Request, res: Response) {
    const { key, value } = req.body as { key: string; value: string };
    if (!key || value === undefined) {
        res.status(400).json({ error: "key and value are required" });
        return;
    }

    db.get<{ value: string }>("SELECT value FROM settings WHERE key = ?", [key], (err, row) => {
        const oldValue = row ? row.value : null;

        db.run(
            `INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
            [key, value],
            (updateErr) => {
                if (updateErr) {
                    res.status(500).json({ error: updateErr.message });
                    return;
                }

                log(`Setting ${key} updated from '${oldValue}' to '${value}'`);
                res.json({ message: "success" });
            }
        );
    });
}

export { alterAthleteHandler, createAthleteHandler, deleteAthleteHandler, getAthletesHandler };
