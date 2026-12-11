import express from 'express';
import { createPrestador, me, update } from '../controllers/prestadorController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import uploadImagemPerfil from '../middleware/uploadPrestadorMiddleware.js';

const prestadorRoutes = express.Router();

// Cadastro inicial: SEM imagem (JSON normal)
prestadorRoutes.post("/perfil", authMiddleware, createPrestador);
prestadorRoutes.get("/me", authMiddleware, me);

// Edição: imagem opcional no campo "imagem" (multipart/form-data)
prestadorRoutes.post("/update", authMiddleware, uploadImagemPerfil, update);

export default prestadorRoutes;