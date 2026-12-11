import express from 'express';
import {register,login,me} from '../controllers/authController.js';
import { verificarEmail, reenviarPin } from "../controllers/emailVerificacaoController.js";
import { esqueciSenha, redefinirSenha } from "../controllers/recuperacaoSenhaController.js";
import authMiddleware from '../middleware/authMiddleware.js';
const router = express.Router();

router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/me',authMiddleware,me);
router.post("/auth/verificar-email", verificarEmail);
router.post("/auth/reenviar-pin", reenviarPin);
router.post("/auth/esqueci-senha", esqueciSenha);
router.post("/auth/redefinir-senha", redefinirSenha);

export default router;