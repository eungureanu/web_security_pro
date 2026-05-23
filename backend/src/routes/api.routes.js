import { Router } from 'express';
import { News } from '../models/news.model.js';
import { Tax } from '../models/tax.model.js';
import { Property } from '../models/property.model.js';
import { Appointment } from '../models/appointment.model.js';
import { Request } from '../models/request.model.js';
import { PublicDocument } from '../models/publicDocument.model.js';
import { validateObjectId, validatePagination, sanitizeQueryParams } from '../middleware/security.js';

const router = Router();

router.use(sanitizeQueryParams);
router.use(validatePagination);

router.get('/news', async (req, res, next) => {
    try {
        const { limit, skip } = req.pagination;
        
        const [items, total] = await Promise.all([
            News.find({})
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .select('title content author createdAt'),
            News.countDocuments({})
        ]);
        
        res.json({
            data: items,
            pagination: {
                page: req.pagination.page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        next(err);
    }
});

router.get('/taxes', validateObjectId('citizenId'), async (req, res, next) => {
    try {
        const { limit, skip } = req.pagination;
        const { citizenId } = req.query;
        
        const filter = citizenId ? { citizenId } : {};
        
        const [items, total] = await Promise.all([
            Tax.find(filter)
                .sort({ dueDate: -1 })
                .skip(skip)
                .limit(limit)
                .select('title amount dueDate status'),
            Tax.countDocuments(filter)
        ]);
        
        res.json({
            data: items,
            pagination: {
                page: req.pagination.page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        next(err);
    }
});

router.get('/properties', validateObjectId('citizenId'), async (req, res, next) => {
    try {
        const { limit, skip } = req.pagination;
        const { citizenId } = req.query;
        
        const filter = citizenId ? { citizenId } : {};
        
        const [items, total] = await Promise.all([
            Property.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .select('address propertyType details'),
            Property.countDocuments(filter)
        ]);
        
        res.json({
            data: items,
            pagination: {
                page: req.pagination.page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        next(err);
    }
});

router.get('/appointments', validateObjectId('citizenId'), async (req, res, next) => {
    try {
        const { limit, skip } = req.pagination;
        const { citizenId } = req.query;
        
        const filter = citizenId ? { citizenId } : {};
        
        const [items, total] = await Promise.all([
            Appointment.find(filter)
                .sort({ date: -1 })
                .skip(skip)
                .limit(limit)
                .select('department date purpose status'),
            Appointment.countDocuments(filter)
        ]);
        
        res.json({
            data: items,
            pagination: {
                page: req.pagination.page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        next(err);
    }
});

router.get('/requests', validateObjectId('citizenId'), async (req, res, next) => {
    try {
        const { limit, skip } = req.pagination;
        const { citizenId } = req.query;
        
        const filter = citizenId ? { citizenId } : {};
        
        const [items, total] = await Promise.all([
            Request.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .select('documentType status adminComment legalResponseDays createdAt'),
            Request.countDocuments(filter)
        ]);
        
        res.json({
            data: items,
            pagination: {
                page: req.pagination.page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        next(err);
    }
});

router.get('/public-documents', async (req, res, next) => {
    try {
        const { limit, skip } = req.pagination;
        const { category } = req.query;
        
        const filter = {};
        if (category && typeof category === 'string' && /^[a-zA-Z0-9\s-]+$/.test(category)) {
            filter.category = category;
        }
        
        const [items, total] = await Promise.all([
            PublicDocument.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .select('title description category fileUrl'),
            PublicDocument.countDocuments(filter)
        ]);
        
        res.json({
            data: items,
            pagination: {
                page: req.pagination.page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        next(err);
    }
});

export default router;
