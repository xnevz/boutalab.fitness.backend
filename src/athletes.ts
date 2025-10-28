import { Request, Response } from "express";
import db, { Athlete, log } from "./db";

function getAthletesHandler(req: Request, res: Response) {
    // get all athletes from sqlite3 db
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
    // check name exists
    if (!name) {
        res.status(400).json({ error: "name is required" });
        return;
    }

    db.run(
        `INSERT INTO athletes (name, lastPaymentDate, note, phone, avatar, daysPaid) VALUES (?, ?, ?, ?, ?, ?)`,
        [name, lastPaymentDate, note, phone, avatar, daysPaid],
        (err) => {
            if (err) {
                res.status(500).json({ error: err.message });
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

    // get the athlete before deleting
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
    });

    db.run(`DELETE FROM athletes WHERE id = ?`, [id], (err) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }

        log(`Deleted athlete with id: ${id}`);
        res.json({ message: "success" });
    });
}

function alterAthleteHandler(req: Request, res: Response) {
    const { id, name, lastPaymentDate, note, phone, avatar, daysPaid } = req.body as Athlete;

    // get athlete before deleting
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
    }
    );


    db.run(
        `UPDATE athletes SET lastPaymentDate = ?, note = ?, phone = ?, avatar = ?, name = ?, daysPaid = ? WHERE id = ?`,
        [lastPaymentDate, note, phone, avatar, name, daysPaid, id],
        (err) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }

            log(`Altered athlete with id: ${id}, name: ${name}, lastPaymentDate: ${lastPaymentDate}, note: ${note}, phone: ${phone}, daysPaid: ${daysPaid}`);
            res.json({ message: "success" });
        }
    );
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

export { alterAthleteHandler, createAthleteHandler, deleteAthleteHandler, getAthletesHandler };
