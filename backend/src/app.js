import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/api.routes.js';
import { rateLimit, requestLogger, hideStackInfo, errorHandler } from './middleware/security.js';

const app = express();

app.use(hideStackInfo);

const corsOptions = {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type'],
    credentials: false
};
app.use(cors(corsOptions));

app.use(express.json({ limit: '10kb' }));

app.use(requestLogger);
app.use(rateLimit);

app.use('/api', apiRoutes);

app.use((req, res) => {
    res.status(404).json({ error: 'Resource not found.' });
});

app.use(errorHandler);

export default app;