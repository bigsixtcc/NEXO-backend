import express from 'express';
import {register,login,me} from '../controllers/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';
const router = express.Router();

router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/me',authMiddleware,me);

export default router;
//CRIAR ROTA ME DO USUARIO 
//CRIAR ROTA EDIT DO USUARIO
