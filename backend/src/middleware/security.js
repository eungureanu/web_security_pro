import mongoose from 'mongoose';

const requestCounts = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 100;

const ALLOWED_FIELDS = {
    news: ['title', 'content', 'author'],
    taxes: ['citizenId', 'propertyId', 'title', 'amount', 'dueDate', 'status'],
    properties: ['citizenId', 'address', 'propertyType', 'details'],
    appointments: ['citizenId', 'department', 'date', 'purpose', 'status'],
    requests: ['citizenId', 'documentType', 'proofFiles', 'status', 'adminComment', 'legalResponseDays'],
    'public-documents': ['title', 'description', 'category', 'fileUrl', 'uploadedBy']
};

const FIELD_VALIDATORS = {
    title: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 200,
    content: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 5000,
    author: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 100,
    address: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 300,
    department: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 100,
    purpose: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 500,
    documentType: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 100,
    description: (v) => v === null || v === undefined || (typeof v === 'string' && v.length <= 1000),
    details: (v) => v === null || v === undefined || (typeof v === 'string' && v.length <= 500),
    category: (v) => typeof v === 'string' && /^[a-zA-Z0-9\s\-]+$/.test(v) && v.length <= 50,
    fileUrl: (v) => typeof v === 'string' && v.length > 0 && v.length <= 500,
    uploadedBy: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 100,
    adminComment: (v) => v === null || v === undefined || (typeof v === 'string' && v.length <= 500),
    amount: (v) => typeof v === 'number' && v >= 0 && v <= 1000000000,
    legalResponseDays: (v) => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 365,
    dueDate: (v) => typeof v === 'string' && !isNaN(Date.parse(v)),
    date: (v) => typeof v === 'string' && !isNaN(Date.parse(v)),
    status: (v, allowedValues) => typeof v === 'string' && allowedValues.includes(v),
    propertyType: (v) => typeof v === 'string' && ['house', 'land', 'car'].includes(v),
    citizenId: (v) => typeof v === 'string' && mongoose.Types.ObjectId.isValid(v),
    propertyId: (v) => v === null || v === undefined || (typeof v === 'string' && mongoose.Types.ObjectId.isValid(v)),
    proofFiles: (v) => Array.isArray(v) && v.length <= 10 && v.every(f => typeof f === 'string' && f.length <= 500)
};

const STATUS_VALUES = {
    taxes: ['pending', 'paid'],
    appointments: ['scheduled', 'completed', 'cancelled'],
    requests: ['pending', 'approved', 'rejected']
};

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

export const sanitizeBody = (req, res, next) => {
    if (!req.body || typeof req.body !== 'object') {
        return res.status(400).json({ error: 'Request body is required.' });
    }
    
    const dangerousPatterns = /[\$\{\}]/;
    
    const checkValue = (value) => {
        if (typeof value === 'string') {
            return dangerousPatterns.test(value);
        }
        if (Array.isArray(value)) {
            return value.some(checkValue);
        }
        if (value && typeof value === 'object') {
            return Object.values(value).some(checkValue);
        }
        return false;
    };
    
    for (const [key, value] of Object.entries(req.body)) {
        if (checkValue(value)) {
            const ip = req.ip || req.connection.remoteAddress;
            console.log(`[SECURITY] Blocked suspicious body field from IP ${ip}: ${key}`);
            return res.status(400).json({ error: 'Invalid request data.' });
        }
    }
    
    next();
};

export const extractAllowedFields = (resourceType) => (req, res, next) => {
    const allowedFields = ALLOWED_FIELDS[resourceType];
    
    if (!allowedFields) {
        return res.status(500).json({ error: 'Invalid resource configuration.' });
    }
    
    const sanitized = {};
    
    for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
            sanitized[field] = req.body[field];
        }
    }
    
    req.sanitizedBody = sanitized;
    next();
};

export const validateFields = (resourceType, requiredFields = []) => (req, res, next) => {
    const body = req.sanitizedBody || req.body;
    
    for (const field of requiredFields) {
        if (body[field] === undefined || body[field] === null || body[field] === '') {
            return res.status(400).json({ error: `Field '${field}' is required.` });
        }
    }
    
    for (const [field, value] of Object.entries(body)) {
        const validator = FIELD_VALIDATORS[field];
        
        if (!validator) continue;
        
        if (field === 'status') {
            const allowedStatuses = STATUS_VALUES[resourceType];
            if (allowedStatuses && !validator(value, allowedStatuses)) {
                return res.status(400).json({ error: `Invalid value for field '${field}'.` });
            }
        } else if (!validator(value)) {
            return res.status(400).json({ error: `Invalid value for field '${field}'.` });
        }
    }
    
    next();
};

export const decodeUrlParams = (req, res, next) => {
    for (const [key, value] of Object.entries(req.params)) {
        if (typeof value === 'string') {
            try {
                req.params[key] = decodeURIComponent(value);
            } catch {
                return res.status(400).json({ error: 'Invalid URL parameter encoding.' });
            }
        }
    }
    next();
};

export { ALLOWED_FIELDS, STATUS_VALUES };
