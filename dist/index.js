"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const athletes_1 = require("./athletes");
const cors_1 = __importDefault(require("cors"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
async function start() {
    const avatarsDir = path_1.default.resolve(__dirname, '..', 'avatars');
    if (!fs_1.default.existsSync(avatarsDir)) {
        fs_1.default.mkdirSync(avatarsDir, { recursive: true });
    }
    const app = (0, express_1.default)();
    app.use(express_1.default.json({ limit: '50mb' }));
    app.use((0, cors_1.default)({
        allowedHeaders: ['*'],
        origin: '*',
        methods: ['GET', 'POST', 'PATCH', 'DELETE']
    }));
    const port = 8048;
    app.get('/athletes', athletes_1.getAthletesHandler);
    app.post('/athletes', athletes_1.createAthleteHandler);
    app.patch('/athletes', athletes_1.alterAthleteHandler);
    app.delete('/athletes/:id', athletes_1.deleteAthleteHandler);
    app.get('/logs', athletes_1.getLogsHandler);
    // serve avatars
    app.use('/avatars', express_1.default.static(avatarsDir));
    // serve static react in /app
    app.use('/app', express_1.default.static('app'));
    app.listen(port, () => {
        console.log(`⚡️[server]: qsdqs is running at http://localhost:${port}`);
    });
}
start();
