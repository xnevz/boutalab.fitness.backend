const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3');

const projectRoot = __dirname;
const srcDbPath = path.resolve(projectRoot, 'src', 'db.sqlite');
const distDbPath = path.resolve(projectRoot, 'dist', 'db.sqlite');
const newDbPath = path.resolve(projectRoot, 'db.sqlite');
const backupDir = path.resolve(projectRoot, 'backups');

// 1. Create backups folder if missing
if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
}

console.log('Starting Gym App database migration and backup process...');

const timestamp = Date.now();

// Helper function to count athletes in a database
function countAthletes(dbFile) {
    return new Promise((resolve) => {
        if (!fs.existsSync(dbFile)) {
            resolve(-1);
            return;
        }
        const tempDb = new sqlite3.Database(dbFile, sqlite3.OPEN_READONLY, (err) => {
            if (err) {
                resolve(-1);
                return;
            }
            tempDb.get("SELECT COUNT(*) as count FROM athletes", (queryErr, row) => {
                tempDb.close();
                if (queryErr) {
                    resolve(0); // table exists but query failed/empty
                } else {
                    resolve(row.count);
                }
            });
        });
    });
}

async function run() {
    try {
        // 2. Perform safe backups
        if (fs.existsSync(srcDbPath)) {
            const backupFile = path.join(backupDir, `db_src_backup_${timestamp}.sqlite`);
            fs.copyFileSync(srcDbPath, backupFile);
            console.log(`[Backup] Backed up src/db.sqlite to ${backupFile}`);
        }
        if (fs.existsSync(distDbPath)) {
            const backupFile = path.join(backupDir, `db_dist_backup_${timestamp}.sqlite`);
            fs.copyFileSync(distDbPath, backupFile);
            console.log(`[Backup] Backed up dist/db.sqlite to ${backupFile}`);
        }
        if (fs.existsSync(newDbPath)) {
            const backupFile = path.join(backupDir, `db_new_backup_${timestamp}.sqlite`);
            fs.copyFileSync(newDbPath, backupFile);
            console.log(`[Backup] Backed up existing db.sqlite to ${backupFile}`);
        }

        // 3. Determine which database contains the active member data
        const srcCount = await countAthletes(srcDbPath);
        const distCount = await countAthletes(distDbPath);
        const newCount = await countAthletes(newDbPath);

        console.log(`[Status] Database athlete counts:`);
        console.log(`- src/db.sqlite: ${srcCount} athletes`);
        console.log(`- dist/db.sqlite: ${distCount} athletes`);
        console.log(`- db.sqlite (unified location): ${newCount} athletes`);

        let sourceDb = null;
        if (distCount > 0 && distCount >= srcCount && distCount >= newCount) {
            sourceDb = distDbPath;
            console.log(`[Decision] Selected dist/db.sqlite as source (has ${distCount} athletes)`);
        } else if (srcCount > 0 && srcCount >= newCount) {
            sourceDb = srcDbPath;
            console.log(`[Decision] Selected src/db.sqlite as source (has ${srcCount} athletes)`);
        } else if (newCount > 0) {
            console.log(`[Decision] Root database at db.sqlite already contains data (${newCount} athletes). Upgrading in place.`);
        } else {
            if (fs.existsSync(distDbPath)) {
                sourceDb = distDbPath;
                console.log(`[Decision] Selected empty dist/db.sqlite as source`);
            } else if (fs.existsSync(srcDbPath)) {
                sourceDb = srcDbPath;
                console.log(`[Decision] Selected empty src/db.sqlite as source`);
            } else {
                console.log(`[Decision] No existing databases found. A new database will be generated automatically.`);
            }
        }

        // 4. Move selected database to backend/db.sqlite
        if (sourceDb && sourceDb !== newDbPath) {
            fs.copyFileSync(sourceDb, newDbPath);
            console.log(`[Migration] Copied database from ${sourceDb} to ${newDbPath}`);
        }

        // 5. Apply database schema upgrades
        if (fs.existsSync(newDbPath)) {
            console.log(`[Upgrade] Upgrading database schema at ${newDbPath}...`);
            const db = new sqlite3.Database(newDbPath);
            db.serialize(() => {
                db.run(`CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                )`, (err) => {
                    if (err) console.error("Error creating settings table:", err);
                });

                db.run(`INSERT OR IGNORE INTO settings (key, value) VALUES ('gym_name', 'النادي الهاوي لكمال الأجسام رميساء')`, (err) => {
                    if (err) console.error("Error seeding default title:", err);
                });

                db.run(`CREATE TABLE IF NOT EXISTS logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date TEXT NOT NULL,
                    message TEXT NOT NULL
                )`, (err) => {
                    if (err) console.error("Error creating logs table:", err);
                });

                db.run(`CREATE INDEX IF NOT EXISTS idx_logs_date ON logs (date)`, (err) => {
                    if (err) console.error("Error creating logs index:", err);
                });
            });

            db.close((err) => {
                if (err) {
                    console.error("Error closing database:", err);
                } else {
                    console.log("[Upgrade] Database schema upgrade complete.");
                    cleanupOldDatabases();
                }
            });
        } else {
            console.log("[Status] No database files to migrate. Skipping upgrade.");
        }

    } catch (err) {
        console.error("[Error] Migration failed:", err);
    }
}

function cleanupOldDatabases() {
    console.log("[Cleanup] Cleaning up obsolete database files...");
    try {
        if (fs.existsSync(srcDbPath)) {
            fs.renameSync(srcDbPath, srcDbPath + '.bak');
            console.log(`[Cleanup] Renamed src/db.sqlite to src/db.sqlite.bak`);
        }
        if (fs.existsSync(distDbPath)) {
            fs.renameSync(distDbPath, distDbPath + '.bak');
            console.log(`[Cleanup] Renamed dist/db.sqlite to dist/db.sqlite.bak`);
        }
        console.log("[Status] Database migration finished successfully!");
    } catch (err) {
        console.error("[Cleanup] Failed to rename old databases:", err);
    }
}

run();
