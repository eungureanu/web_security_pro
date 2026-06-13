import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { User } from '../models/user.model.js';

const SALT_ROUNDS = 12;
const JWT_EXPIRES_IN = '15m';

function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET environment variable is not set');
    }
    return secret;
}

export async function login(req, res, next) {
    try {
        const { email, password } = req.sanitizedBody;

        const user = await User.findOne({ email }).select('+password citizenId role');

        if (!user) {
            console.log(`[AUTH] Failed login attempt for email: ${email} from IP ${req.ip}`);
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            console.log(`[AUTH] Failed login attempt for email: ${email} from IP ${req.ip}`);
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        const tokenPayload = {
            userId: user._id,
            role: user.role
        };

        if (user.citizenId) {
            tokenPayload.citizenId = user.citizenId;
        }

        const token = jwt.sign(tokenPayload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });

        console.log(`[AUTH] Successful login for user ${user._id} (role: ${user.role}) from IP ${req.ip}`);

        res.json({
            data: {
                token,
                user: {
                    id: user._id,
                    email: user.email,
                    role: user.role,
                    citizenId: user.citizenId || null
                }
            }
        });
    } catch (err) {
        next(err);
    }
}

export async function register(req, res, next) {
    try {
        const { email, password, role, citizenId } = req.sanitizedBody;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'Registration failed.' });
        }

        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

        const userData = {
            email,
            password: hashedPassword,
            role: role || 'citizen'
        };

        if (role === 'citizen' && citizenId) {
            userData.citizenId = citizenId;
        }

        const user = new User(userData);
        const saved = await user.save();

        console.log(`[AUTH] New user registered: ${saved._id} (role: ${saved.role}) from IP ${req.ip}`);

        res.status(201).json({
            data: {
                id: saved._id,
                email: saved.email,
                role: saved.role
            }
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(400).json({ error: 'Registration failed.' });
        }
        next(err);
    }
}

export async function getCurrentUser(req, res) {
    res.json({
        data: {
            id: req.user.userId,
            role: req.user.role,
            citizenId: req.user.citizenId || null
        }
    });
}
