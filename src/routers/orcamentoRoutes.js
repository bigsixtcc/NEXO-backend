import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import orcamentoController from "../controllers/orcamentoController.js";

const orcamentoRoutes = express.Router();

// IMPORTANTE: as rotas fixas (/categorias, /meus, /abertos, /minhas-propostas)
// vêm ANTES de "/:id", senão o Express trata "meus" como se fosse um id.

// Comum
orcamentoRoutes.get("/categorias", authMiddleware, orcamentoController.categorias);

// Prestador
orcamentoRoutes.get("/abertos", authMiddleware, orcamentoController.listarAbertos);
orcamentoRoutes.get("/minhas-propostas", authMiddleware, orcamentoController.minhasPropostas);
orcamentoRoutes.post("/:id/propostas", authMiddleware, orcamentoController.enviarProposta);

// Empresa
orcamentoRoutes.post("/", authMiddleware, orcamentoController.criar);
orcamentoRoutes.get("/meus", authMiddleware, orcamentoController.listarDaEmpresa);
orcamentoRoutes.post("/propostas/:propostaId/aceitar", authMiddleware, orcamentoController.aceitarProposta);
orcamentoRoutes.post("/:id/cancelar", authMiddleware, orcamentoController.cancelar);
orcamentoRoutes.get("/:id", authMiddleware, orcamentoController.detalhe);

export default orcamentoRoutes;