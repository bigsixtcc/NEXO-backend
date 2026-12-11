import prisma from "../database/prismaClient.js";

const relatorioService = {
  // Busca os agendamentos da empresa logada aplicando os filtros opcionais
  async gerar(userId, filtros = {}) {
    // A empresa é identificada pelo userId do JWT
    const empresa = await prisma.empresa.findUnique({
      where: { userId: Number(userId) },
    });
    if (!empresa) throw new Error("Empresa não encontrada");

    const { inicio, fim, status, prestadorId } = filtros;

    // Sempre filtra pela empresa logada
    const where = { empresaId: empresa.id };

    if (status) where.status = status;

    // Período: "inicio" e "fim" chegam como YYYY-MM-DD
    if (inicio || fim) {
      where.data = {};
      if (inicio) where.data.gte = new Date(`${inicio}T00:00:00`);
      if (fim) where.data.lte = new Date(`${fim}T23:59:59`);
    }

    // Prestador fica dentro do serviço
    if (prestadorId) where.servico = { prestadorId: Number(prestadorId) };

    const agendamentos = await prisma.agendamento.findMany({
      where,
      orderBy: { data: "desc" },
      include: {
        servico: {
          include: {
            prestador: { include: { user: { select: { nome: true } } } },
          },
        },
      },
    });

    // ---------- Totais ----------
    const inicioMes = new Date();
    inicioMes.setDate(1);
    inicioMes.setHours(0, 0, 0, 0);

    const totais = {
      total: agendamentos.length,
      porStatus: { MARCADO: 0, CONFIRMADO: 0, CANCELADO: 0, CONCLUIDO: 0 },
      concluidosNoMes: 0,
      gastoTotal: 0,
    };
    const gastoPorPrestador = {}; // { prestadorId: { nome, qtd, gasto } }

    for (const a of agendamentos) {
      totais.porStatus[a.status] = (totais.porStatus[a.status] || 0) + 1;

      // Só conta gasto de serviço CONCLUÍDO (o que foi realmente feito)
      if (a.status === "CONCLUIDO") {
        const valor = Number(a.servico?.preco) || 0; // "A combinar" fica 0
        totais.gastoTotal += valor;

        if (new Date(a.data) >= inicioMes) totais.concluidosNoMes++;

        const p = a.servico?.prestador;
        if (p) {
          if (!gastoPorPrestador[p.id]) {
            gastoPorPrestador[p.id] = { prestadorId: p.id, nome: p.user?.nome || "—", qtd: 0, gasto: 0 };
          }
          gastoPorPrestador[p.id].qtd++;
          gastoPorPrestador[p.id].gasto += valor;
        }
      }
    }

    return {
      totais,
      gastoPorPrestador: Object.values(gastoPorPrestador).sort((x, y) => y.gasto - x.gasto),
      agendamentos: agendamentos.map((a) => ({
        id: a.id,
        data: a.data,
        horario: a.horario,
        status: a.status,
        servico: a.servico?.titulo,
        prestadorId: a.servico?.prestador?.id,
        prestador: a.servico?.prestador?.user?.nome,
        valor: Number(a.servico?.preco) || 0,
      })),
    };
  },

  // Transforma o relatório em texto CSV
  gerarCsv(agendamentos) {
    const escapar = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const linhas = [["Data", "Horário", "Serviço", "Prestador", "Status", "Valor (R$)"].map(escapar).join(";")];

    for (const a of agendamentos) {
      linhas.push(
        [
          new Date(a.data).toLocaleDateString("pt-BR"),
          a.horario,
          a.servico,
          a.prestador,
          a.status,
          a.valor.toFixed(2).replace(".", ","),
        ]
          .map(escapar)
          .join(";")
      );
    }
    // "\uFEFF" (BOM) faz o Excel abrir os acentos corretamente
    // ";" é o separador que o Excel em português espera
    return "\uFEFF" + linhas.join("\n");
  },
};

export default relatorioService;