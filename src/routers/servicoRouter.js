import express from "express";

import servicoController from "../controllers/servicoController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/uploads.js";

const servicoRouters = express.Router();

// Criar serviço
servicoRouters.post("/criacao",authMiddleware,upload.single("imagem"),servicoController.create);

// Listar todos os serviços
servicoRouters.get("/",authMiddleware,servicoController.findAll);

// Buscar serviços por título
servicoRouters.get("/buscar",authMiddleware,servicoController.search);

// Buscar serviços de um prestador
servicoRouters.get("/prestador/:prestadorId",authMiddleware,servicoController.findByPrestador);

// Buscar um serviço específico
servicoRouters.get("/:id",authMiddleware,servicoController.findById);

export default servicoRouters;