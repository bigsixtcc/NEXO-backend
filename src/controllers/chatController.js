import chatService from "../service/chatService.js";

export const listarMensagens = async (req, res) => {
  try {
    const mensagens = await chatService.listar(req.params.agendamentoId, req.user.userId);
    return res.status(200).json(mensagens);
  } catch (error) {
    console.error(error);
    const status = error.message === "Você não participa deste chat" ? 403 : 400;
    return res.status(status).json({ erro: error.message });
  }
};

export const enviarMensagem = async (req, res) => {
  try {
    const mensagem = await chatService.enviar(
      req.params.agendamentoId,
      req.user.userId,
      req.body.conteudo
    );
    return res.status(201).json(mensagem);
  } catch (error) {
    console.error(error);
    const status = error.message === "Você não participa deste chat" ? 403 : 400;
    return res.status(status).json({ erro: error.message });
  }
};