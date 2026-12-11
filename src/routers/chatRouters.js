import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { listarMensagens, enviarMensagem } from "../controllers/chatController.js";

const chatRouter = Router();

chatRouter.get("/:agendamentoId", authMiddleware, listarMensagens);
chatRouter.post("/:agendamentoId", authMiddleware, enviarMensagem);

export default chatRouter;