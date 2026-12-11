import express from "express";

import servicoController from "../controllers/servicoController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/uploads.js";

const servicoRouters = express.Router();


// Listar todos os serviços
servicoRouters.get("/",authMiddleware,servicoController.findAll);

// Buscar serviços por título
servicoRouters.get("/buscar",authMiddleware,servicoController.search);

// Buscar serviços de um prestador
servicoRouters.get("/prestador/:prestadorId",authMiddleware,servicoController.findByPrestador);

// Buscar um serviço específico
servicoRouters.get("/:id",authMiddleware,servicoController.findById);


servicoRouters.post("/criacao",authMiddleware,
    upload.fields([
        { name: "imagem", maxCount: 1 },   // capa (opcional)
        { name: "slides", maxCount: 10 }   // apresentação
    ]),servicoController.create
);

export default servicoRouters;