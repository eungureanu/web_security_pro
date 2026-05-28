import { Router } from 'express';
import { News } from '../models/news.model.js';
import { Tax } from '../models/tax.model.js';
import { Property } from '../models/property.model.js';
import { Appointment } from '../models/appointment.model.js';
import { Request } from '../models/request.model.js';
import { PublicDocument } from '../models/publicDocument.model.js';
import { 
    validateObjectId, 
    validatePagination, 
    sanitizeQueryParams,
    sanitizeBody,
    extractAllowedFields,
    validateFields,
    decodeUrlParams
} from '../middleware/security.js';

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

router.post('/news', 
    sanitizeBody,
    extractAllowedFields('news'),
    validateFields('news', ['title', 'content', 'author']),
    async (req, res, next) => {
        try {
            const item = new News(req.sanitizedBody);
            await item.save();
            res.status(201).json({
                data: {
                    _id: item._id,
                    title: item.title,
                    content: item.content,
                    author: item.author,
                    createdAt: item.createdAt
                }
            });
        } catch (err) {
            next(err);
        }
    }
);

router.put('/news/:id',
    decodeUrlParams,
    validateObjectId('id'),
    sanitizeBody,
    extractAllowedFields('news'),
    validateFields('news'),
    async (req, res, next) => {
        try {
            const item = await News.findByIdAndUpdate(
                req.params.id,
                req.sanitizedBody,
                { new: true, runValidators: true }
            ).select('title content author createdAt');
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ data: item });
        } catch (err) {
            next(err);
        }
    }
);

router.delete('/news/:id',
    decodeUrlParams,
    validateObjectId('id'),
    async (req, res, next) => {
        try {
            const item = await News.findByIdAndDelete(req.params.id);
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ message: 'Item deleted successfully.' });
        } catch (err) {
            next(err);
        }
    }
);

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

router.post('/taxes',
    sanitizeBody,
    extractAllowedFields('taxes'),
    validateFields('taxes', ['citizenId', 'title', 'amount', 'dueDate']),
    async (req, res, next) => {
        try {
            const item = new Tax(req.sanitizedBody);
            await item.save();
            res.status(201).json({
                data: {
                    _id: item._id,
                    title: item.title,
                    amount: item.amount,
                    dueDate: item.dueDate,
                    status: item.status
                }
            });
        } catch (err) {
            next(err);
        }
    }
);

router.put('/taxes/:id',
    decodeUrlParams,
    validateObjectId('id'),
    sanitizeBody,
    extractAllowedFields('taxes'),
    validateFields('taxes'),
    async (req, res, next) => {
        try {
            const { citizenId, ...updateFields } = req.sanitizedBody;
            
            const item = await Tax.findByIdAndUpdate(
                req.params.id,
                updateFields,
                { new: true, runValidators: true }
            ).select('title amount dueDate status');
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ data: item });
        } catch (err) {
            next(err);
        }
    }
);

router.delete('/taxes/:id',
    decodeUrlParams,
    validateObjectId('id'),
    async (req, res, next) => {
        try {
            const item = await Tax.findByIdAndDelete(req.params.id);
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ message: 'Item deleted successfully.' });
        } catch (err) {
            next(err);
        }
    }
);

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

router.post('/properties',
    sanitizeBody,
    extractAllowedFields('properties'),
    validateFields('properties', ['citizenId', 'address', 'propertyType']),
    async (req, res, next) => {
        try {
            const item = new Property(req.sanitizedBody);
            await item.save();
            res.status(201).json({
                data: {
                    _id: item._id,
                    address: item.address,
                    propertyType: item.propertyType,
                    details: item.details
                }
            });
        } catch (err) {
            next(err);
        }
    }
);

router.put('/properties/:id',
    decodeUrlParams,
    validateObjectId('id'),
    sanitizeBody,
    extractAllowedFields('properties'),
    validateFields('properties'),
    async (req, res, next) => {
        try {
            const { citizenId, ...updateFields } = req.sanitizedBody;
            
            const item = await Property.findByIdAndUpdate(
                req.params.id,
                updateFields,
                { new: true, runValidators: true }
            ).select('address propertyType details');
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ data: item });
        } catch (err) {
            next(err);
        }
    }
);

router.delete('/properties/:id',
    decodeUrlParams,
    validateObjectId('id'),
    async (req, res, next) => {
        try {
            const item = await Property.findByIdAndDelete(req.params.id);
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ message: 'Item deleted successfully.' });
        } catch (err) {
            next(err);
        }
    }
);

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

router.post('/appointments',
    sanitizeBody,
    extractAllowedFields('appointments'),
    validateFields('appointments', ['citizenId', 'department', 'date', 'purpose']),
    async (req, res, next) => {
        try {
            const item = new Appointment(req.sanitizedBody);
            await item.save();
            res.status(201).json({
                data: {
                    _id: item._id,
                    department: item.department,
                    date: item.date,
                    purpose: item.purpose,
                    status: item.status
                }
            });
        } catch (err) {
            next(err);
        }
    }
);

router.put('/appointments/:id',
    decodeUrlParams,
    validateObjectId('id'),
    sanitizeBody,
    extractAllowedFields('appointments'),
    validateFields('appointments'),
    async (req, res, next) => {
        try {
            const { citizenId, ...updateFields } = req.sanitizedBody;
            
            const item = await Appointment.findByIdAndUpdate(
                req.params.id,
                updateFields,
                { new: true, runValidators: true }
            ).select('department date purpose status');
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ data: item });
        } catch (err) {
            next(err);
        }
    }
);

router.delete('/appointments/:id',
    decodeUrlParams,
    validateObjectId('id'),
    async (req, res, next) => {
        try {
            const item = await Appointment.findByIdAndDelete(req.params.id);
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ message: 'Item deleted successfully.' });
        } catch (err) {
            next(err);
        }
    }
);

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

router.post('/requests',
    sanitizeBody,
    extractAllowedFields('requests'),
    validateFields('requests', ['citizenId', 'documentType', 'legalResponseDays']),
    async (req, res, next) => {
        try {
            const item = new Request(req.sanitizedBody);
            await item.save();
            res.status(201).json({
                data: {
                    _id: item._id,
                    documentType: item.documentType,
                    status: item.status,
                    adminComment: item.adminComment,
                    legalResponseDays: item.legalResponseDays,
                    createdAt: item.createdAt
                }
            });
        } catch (err) {
            next(err);
        }
    }
);

router.put('/requests/:id',
    decodeUrlParams,
    validateObjectId('id'),
    sanitizeBody,
    extractAllowedFields('requests'),
    validateFields('requests'),
    async (req, res, next) => {
        try {
            const { citizenId, ...updateFields } = req.sanitizedBody;
            
            const item = await Request.findByIdAndUpdate(
                req.params.id,
                updateFields,
                { new: true, runValidators: true }
            ).select('documentType status adminComment legalResponseDays createdAt');
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ data: item });
        } catch (err) {
            next(err);
        }
    }
);

router.delete('/requests/:id',
    decodeUrlParams,
    validateObjectId('id'),
    async (req, res, next) => {
        try {
            const item = await Request.findByIdAndDelete(req.params.id);
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ message: 'Item deleted successfully.' });
        } catch (err) {
            next(err);
        }
    }
);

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

router.post('/public-documents',
    sanitizeBody,
    extractAllowedFields('public-documents'),
    validateFields('public-documents', ['title', 'category', 'fileUrl', 'uploadedBy']),
    async (req, res, next) => {
        try {
            const item = new PublicDocument(req.sanitizedBody);
            await item.save();
            res.status(201).json({
                data: {
                    _id: item._id,
                    title: item.title,
                    description: item.description,
                    category: item.category,
                    fileUrl: item.fileUrl
                }
            });
        } catch (err) {
            next(err);
        }
    }
);

router.put('/public-documents/:id',
    decodeUrlParams,
    validateObjectId('id'),
    sanitizeBody,
    extractAllowedFields('public-documents'),
    validateFields('public-documents'),
    async (req, res, next) => {
        try {
            const { uploadedBy, ...updateFields } = req.sanitizedBody;
            
            const item = await PublicDocument.findByIdAndUpdate(
                req.params.id,
                updateFields,
                { new: true, runValidators: true }
            ).select('title description category fileUrl');
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ data: item });
        } catch (err) {
            next(err);
        }
    }
);

router.delete('/public-documents/:id',
    decodeUrlParams,
    validateObjectId('id'),
    async (req, res, next) => {
        try {
            const item = await PublicDocument.findByIdAndDelete(req.params.id);
            
            if (!item) {
                return res.status(404).json({ error: 'Resource not found.' });
            }
            
            res.json({ message: 'Item deleted successfully.' });
        } catch (err) {
            next(err);
        }
    }
);

export default router;
