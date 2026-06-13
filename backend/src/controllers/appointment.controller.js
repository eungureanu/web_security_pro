import { Appointment } from '../models/appointment.model.js';

export async function showAllAppointments(req, res, next) {
    try {
        const { limit, skip } = req.pagination;
        let { citizenId } = req.query;

        if (req.user.role === 'citizen') {
            citizenId = req.user.citizenId;
            if (!citizenId) {
                return res.status(403).json({ error: 'No citizen record linked to this account.' });
            }
        }

        const filter = citizenId ? { citizenId } : {};

        const [items, total] = await Promise.all([
            Appointment.find(filter)
                .sort({ date: -1 })
                .skip(skip)
                .limit(limit)
                .select('citizenId department date purpose status'),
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
}

export async function createAppointment(req, res, next) {
    try {
        let { citizenId, department, date, purpose, status } = req.sanitizedBody;
        
        if (req.user.role === 'citizen') {
            citizenId = req.user.citizenId;
            if (!citizenId) {
                return res.status(403).json({ error: 'No citizen record linked to this account.' });
            }
        }
        
        const appointment = new Appointment({ 
            citizenId, 
            department, 
            date, 
            purpose, 
            status: status || 'scheduled' 
        });
        const saved = await appointment.save();
        
        console.log(`[CREATE] Appointment created with ID ${saved._id} by user ${req.user.userId} from IP ${req.ip}`);
        
        res.status(201).json({
            data: {
                _id: saved._id,
                citizenId: saved.citizenId,
                department: saved.department,
                date: saved.date,
                purpose: saved.purpose,
                status: saved.status
            }
        });
    } catch (err) {
        next(err);
    }
}

export async function updateAppointment(req, res, next) {
    try {
        const { id } = req.params;
        const updateData = req.sanitizedBody;
        
        const existing = await Appointment.findById(id).select('citizenId');
        if (!existing) {
            return res.status(404).json({ error: 'Resource not found.' });
        }
        
        if (req.user.role === 'citizen') {
            if (existing.citizenId.toString() !== req.user.citizenId?.toString()) {
                console.log(`[AUTH] Citizen ${req.user.userId} attempted to update another citizen's appointment (${id}) from IP ${req.ip}`);
                return res.status(403).json({ error: 'Access denied.' });
            }
            delete updateData.citizenId;
        }
        
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ error: 'No valid fields to update.' });
        }
        
        const updated = await Appointment.findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true, runValidators: true }
        ).select('citizenId department date purpose status');
        
        console.log(`[UPDATE] Appointment ${id} updated by user ${req.user.userId} from IP ${req.ip}`);
        
        res.json({ data: updated });
    } catch (err) {
        next(err);
    }
}

export async function deleteAppointment(req, res, next) {
    try {
        const { id } = req.params;
        
        const deleted = await Appointment.findByIdAndDelete(id);
        
        if (!deleted) {
            return res.status(404).json({ error: 'Resource not found.' });
        }
        
        console.log(`[DELETE] Appointment ${id} deleted from IP ${req.ip}`);
        
        res.json({ message: 'Resource deleted successfully.' });
    } catch (err) {
        next(err);
    }
}
