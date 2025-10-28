
import express from 'express';
import { alterAthleteHandler, createAthleteHandler, deleteAthleteHandler, getAthletesHandler, getLogsHandler } from './athletes';
import cors from 'cors';

async function start() {

    const app = express();
    app.use(express.json({ limit: '50mb' }));
    app.use(cors({
        allowedHeaders: ['*'],
        origin: '*',
        methods: ['GET', 'POST', 'PATCH', 'DELETE']
    }));

    const port = 8048;

    app.get('/athletes', getAthletesHandler);
    app.post('/athletes', createAthleteHandler);
    app.patch('/athletes', alterAthleteHandler);
    app.delete('/athletes/:id', deleteAthleteHandler);
    app.get('/logs', getLogsHandler);

    // serve avatars
    app.use('/avatars', express.static('avatars'));

    // serve static react in /app
    app.use('/app', express.static('app'));

    app.listen(port, () => {
        console.log(`⚡️[server]: qsdqs is running at http://localhost:${port}`);
    });
}

start();