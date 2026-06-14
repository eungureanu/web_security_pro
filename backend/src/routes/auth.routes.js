import { Router } from 'express';
import mongoose from 'mongoose';
import { validateRequestBody, isValidString, limitLoginRate, requireAuth } from '../middleware/security.js';
import { login, register, getCurrentUser } from '../controllers/auth.controller.js';
import { USER_ROLES } from '../models/user.model.js';

const router = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;

const LOGIN_ALLOWED_FIELDS = ['email', 'password'];
const LOGIN_REQUIRED_FIELDS = ['email', 'password'];
const LOGIN_VALIDATORS = {
    email: (v) => isValidString(v, 254) && EMAIL_REGEX.test(v),
    password: (v) => isValidString(v, 128) && v.length >= PASSWORD_MIN_LENGTH
};

const REGISTER_ALLOWED_FIELDS = ['email', 'password', 'role', 'citizenId'];
const REGISTER_REQUIRED_FIELDS = ['email', 'password'];
const REGISTER_VALIDATORS = {
    email: (v) => isValidString(v, 254) && EMAIL_REGEX.test(v),
    password: (v) => isValidString(v, 128) && v.length >= PASSWORD_MIN_LENGTH,
    role: (v) => !v || USER_ROLES.includes(v),
    citizenId: (v) => !v || mongoose.Types.ObjectId.isValid(v)
};

router.post('/login',
    limitLoginRate,
    validateRequestBody(LOGIN_ALLOWED_FIELDS, LOGIN_REQUIRED_FIELDS, LOGIN_VALIDATORS),
    login
);

router.post('/register',
    requireAuth,
    validateRequestBody(REGISTER_ALLOWED_FIELDS, REGISTER_REQUIRED_FIELDS, REGISTER_VALIDATORS),
    register
);

router.get('/me',
    requireAuth,
    getCurrentUser
);

export default router;
