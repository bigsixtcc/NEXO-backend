import express from "express";
import agendamentoController from "../controllers/agendamentoController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import disponibilidadeController from "../controllers/disponibilidadeController.js";

const agendamentoRouter = express.Router();

agendamentoRouter.post("/marcando",authMiddleware,agendamentoController.create);
agendamentoRouter.post("/confirmando",authMiddleware,agendamentoController.confirmarAgendamento);
agendamentoRouter.post("/cancelando", authMiddleware,agendamentoController.cancelarAgendamneto);
agendamentoRouter.post("/concluido", authMiddleware,agendamentoController.concluirAgendamneto);
agendamentoRouter.post("/remarcando", authMiddleware,agendamentoController.remarcarAgendamneto);
agendamentoRouter.post("/disponibilidade", authMiddleware, disponibilidadeController.create);
agendamentoRouter.get("/disponibilidades",authMiddleware,disponibilidadeController.getDispo)
agendamentoRouter.post("/cancelando-serie", authMiddleware, agendamentoController.cancelarSerieAgendamento);
export default agendamentoRouter;