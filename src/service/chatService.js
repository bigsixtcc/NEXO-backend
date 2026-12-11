import prisma from "../database/prismaClient.js";

const chatService = {
  // Verifica se o usuário participa do agendamento (contratante OU prestador).
  // Lança erro se o agendamento não existir ou se o usuário não for participante.
  async verificarParticipante(agendamentoId, userId) {
  const agendamento = await prisma.agendamento.findUnique({
    where: { id: Number(agendamentoId) },
    include: {
      empresa: true, // necessário para achar o userId da empresa contratante
      servico: { include: { prestador: true } },
    },
  });

  if (!agendamento) throw new Error("Agendamento não encontrado");

  const id = Number(userId);

  // Contratante: cliente (clienteId) OU empresa (empresa.userId)
  const ehContratante =
    agendamento.clienteId === id || agendamento.empresa?.userId === id;

  const ehPrestador = agendamento.servico.prestador.userId === id;

  if (!ehContratante && !ehPrestador) {
    throw new Error("Você não participa deste chat");
  }

  return agendamento;
},
  // Lista as mensagens do agendamento (da mais antiga para a mais nova)
  // e marca como lidas as que o outro lado enviou.
  async listar(agendamentoId, userId) {
    await this.verificarParticipante(agendamentoId, userId);

    await prisma.mensagem.updateMany({
      where: {
        agendamentoId: Number(agendamentoId),
        remetenteId: { not: Number(userId) },
        lida: false,
      },
      data: { lida: true },
    });

    return prisma.mensagem.findMany({
      where: { agendamentoId: Number(agendamentoId) },
      orderBy: { createdAt: "asc" },
      include: { remetente: { select: { id: true, nome: true, role: true } } },
    });
  },

  // Envia uma mensagem
  async enviar(agendamentoId, userId, conteudo) {
    await this.verificarParticipante(agendamentoId, userId);

    const texto = (conteudo || "").trim();
    if (!texto) throw new Error("A mensagem não pode ser vazia");
    if (texto.length > 1000) throw new Error("Mensagem muito longa (máx. 1000 caracteres)");

    return prisma.mensagem.create({
      data: {
        agendamentoId: Number(agendamentoId),
        remetenteId: Number(userId),
        conteudo: texto,
      },
      include: { remetente: { select: { id: true, nome: true, role: true } } },
    });
  },
};

export default chatService;