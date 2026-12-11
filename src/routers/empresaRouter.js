import express from 'express';
import { createEmpresa, me, update } from '../controllers/empresaController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import { gerarRelatorio, exportarCsv } from "../controllers/relatorioController.js";

const empresaRoutes = express.Router();

// Cadastro do perfil logo após criar o usuário (JSON normal), igual ao prestador
empresaRoutes.post("/perfil", authMiddleware, createEmpresa);
empresaRoutes.get("/me", authMiddleware, me);
empresaRoutes.post("/update", authMiddleware, update);
empresaRoutes.get("/relatorio/csv", authMiddleware, exportarCsv);
empresaRoutes.get("/relatorio", authMiddleware, gerarRelatorio);

export default empresaRoutes;