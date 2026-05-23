import mongoose from 'mongoose';

const requestCounts = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 100;

export const rateLimit = (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    
    if (!requestCounts.has(ip)) {
        requestCounts.set(ip, { count: 1, windowStart: now });
        return next();
    }
    
    const record = requestCounts.get(ip);
    
    if (now - record.windowStart > RATE_LIMIT_WINDOW_MS) {
        requestCounts.set(ip, { count: 1, windowStart: now });
        return next();
    }
    
    record.count++;
    
    if (record.count > RATE_LIMIT_MAX_REQUESTS) {
        console.log(`[RATE_LIMIT] IP ${ip} exceeded limit at ${new Date().toISOString()}`);
        return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    
    next();
};

export const requestLogger = (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const timestamp = new Date().toISOString();
    console.log(`[REQUEST] ${timestamp} | IP: ${ip} | ${req.method} ${req.originalUrl}`);
    next();
};

export const hideStackInfo = (req, res, next) => {
    res.removeHeader('X-Powered-By');
    next();
};

export const errorHandler = (err, req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    console.error(`[ERROR] ${new Date().toISOString()} | IP: ${ip} | ${req.method} ${req.originalUrl}`);
    console.error(`[ERROR_DETAILS] ${err.stack || err.message}`);
    
    res.status(500).json({ error: 'An internal error occurred. Please try again later.' });
};

export const validateObjectId = (paramName) => (req, res, next) => {
    const id = req.params[paramName] || req.query[paramName];
    
    if (id && !mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid identifier format.' });
    }
    
    next();
};

export const sanitizeQueryParams = (req, res, next) => {
    const dangerousPatterns = /[\$\{\}]/;
    
    for (const [key, value] of Object.entries(req.query)) {
        if (typeof value === 'string' && dangerousPatterns.test(value)) {
            console.log(`[SECURITY] Blocked suspicious query param from IP ${req.ip}: ${key}=${value}`);
            return res.status(400).json({ error: 'Invalid query parameters.' });
        }
    }
    
    next();
};

export const validatePagination = (req, res, next) => {
    const MAX_LIMIT = 50;
    const DEFAULT_LIMIT = 20;
    
    let limit = parseInt(req.query.limit, 10);
    let page = parseInt(req.query.page, 10);
    
    if (isNaN(limit) || limit < 1) {
        limit = DEFAULT_LIMIT;
    } else if (limit > MAX_LIMIT) {
        limit = MAX_LIMIT;
    }
    
    if (isNaN(page) || page < 1) {
        page = 1;
    }
    
    req.pagination = {
        limit,
        page,
        skip: (page - 1) * limit
    };
    
    next();
};
