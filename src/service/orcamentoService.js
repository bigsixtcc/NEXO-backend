import prisma from "../database/prismaClient.js";
// Reaproveita a validação de disponibilidade/conflito do agendamento
// (precisa estar exportada no agendamentoService.js: "export async function validarHorario")
import { validarHorario } from "./agendamentoService.js";

// ---------- Helpers ----------

// Descobre a empresa pelo userId do JWT. Quem não é empresa (ou não completou
// o perfil) não tem registro, então a própria busca já barra o acesso.
async function buscarEmpresa(userId) {
    const empresa = await prisma.empresa.findUnique({
        where: { userId: Number(userId) }
    });
    if (!empresa) {
        throw new Error("Apenas empresas com perfil completo podem fazer esta ação");
    }
    return empresa;
}

// Mesma ideia para o prestador
async function buscarPrestador(userId) {
    const prestador = await prisma.prestador.findUnique({
        where: { userId: Number(userId) }
    });
    if (!prestador) {
        throw new Error("Apenas prestadores com perfil completo podem fazer esta ação");
    }
    return prestador;
}

const orcamentoService = {

    // ===================== COMUM =====================

    // Categorias que existem de fato nos serviços cadastrados.
    // O front usa essa lista no <select> para o pedido sempre casar com algum prestador.
    async categorias() {
        const lista = await prisma.servico.findMany({
            where: { categoria: { not: null } },
            select: { categoria: true },
            distinct: ["categoria"],
            orderBy: { categoria: "asc" }
        });
        return lista.map((s) => s.categoria);
    },

    // ===================== EMPRESA =====================

    // dados = { titulo, descricao, categoria, prazo? ("YYYY-MM-DD") }
    async criar(userId, dados) {
        const empresa = await buscarEmpresa(userId);

        const titulo = String(dados.titulo || "").trim();
        const descricao = String(dados.descricao || "").trim();
        const categoria = String(dados.categoria || "").trim();

        if (!titulo || !descricao || !categoria) {
            throw new Error("Informe título, descrição e categoria");
        }

        // Evita pedido "morto": precisa existir ao menos um serviço da categoria
        const existe = await prisma.servico.count({ where: { categoria } });
        if (existe === 0) {
            throw new Error("Nenhum prestador oferece serviços nessa categoria ainda");
        }

        // Prazo opcional: vale até o fim do dia informado (UTC, como o resto do projeto)
        let prazo = null;
        if (dados.prazo) {
            prazo = new Date(dados.prazo);
            if (isNaN(prazo)) throw new Error("Prazo inválido");
            prazo.setUTCHours(23, 59, 59, 999);
            if (prazo < new Date()) {
                throw new Error("O prazo deve ser hoje ou uma data futura");
            }
        }

        return await prisma.orcamento.create({
            data: { empresaId: empresa.id, titulo, descricao, categoria, prazo }
        });
    },

    // Lista os pedidos da empresa com a contagem de propostas recebidas
    async listarDaEmpresa(userId) {
        const empresa = await buscarEmpresa(userId);

        return await prisma.orcamento.findMany({
            where: { empresaId: empresa.id },
            orderBy: { createdAt: "desc" },
            include: { _count: { select: { propostas: true } } }
        });
    },

    // Detalhe de UM pedido com todas as propostas (da mais barata para a mais cara)
    async detalhe(userId, orcamentoId) {
        const empresa = await buscarEmpresa(userId);

        // Filtrar por empresaId garante que uma empresa nunca veja o pedido de outra
        const orcamento = await prisma.orcamento.findFirst({
            where: { id: Number(orcamentoId), empresaId: empresa.id },
            include: {
                propostas: {
                    orderBy: { valor: "asc" },
                    include: {
                        prestador: {
                            select: {
                                id: true,
                                imagem: true,
                                experiencia: true,
                                cidade: true,
                                estado: true,
                                user: { select: { nome: true } }
                            }
                        },
                        servico: { select: { id: true, titulo: true } }
                    }
                }
            }
        });

        if (!orcamento) throw new Error("Orçamento não encontrado");
        return orcamento;
    },

    // A empresa desiste do pedido: recusa as propostas pendentes
    async cancelar(userId, orcamentoId) {
        const empresa = await buscarEmpresa(userId);
        const id = Number(orcamentoId);

        const orcamento = await prisma.orcamento.findFirst({
            where: { id, empresaId: empresa.id }
        });
        if (!orcamento) throw new Error("Orçamento não encontrado");
        if (orcamento.status !== "ABERTO") {
            throw new Error("Só é possível cancelar orçamentos abertos");
        }

        await prisma.$transaction([
            prisma.orcamento.update({ where: { id }, data: { status: "CANCELADO" } }),
            prisma.propostaOrcamento.updateMany({
                where: { orcamentoId: id, status: "ENVIADA" },
                data: { status: "RECUSADA" }
            })
        ]);

        return { mensagem: "Orçamento cancelado" };
    },

    // A empresa escolhe uma proposta: cria o Agendamento, recusa as outras e fecha o orçamento
    async aceitarProposta(userId, propostaId) {
        const empresa = await buscarEmpresa(userId);

        const proposta = await prisma.propostaOrcamento.findUnique({
            where: { id: Number(propostaId) },
            include: { orcamento: true, servico: true }
        });

        // Mesma mensagem para "não existe" e "é de outra empresa" (não revela nada)
        if (!proposta || proposta.orcamento.empresaId !== empresa.id) {
            throw new Error("Proposta não encontrada");
        }
        if (proposta.orcamento.status !== "ABERTO") {
            throw new Error("Este orçamento não está mais aberto");
        }
        if (proposta.status !== "ENVIADA") {
            throw new Error("Esta proposta não está mais disponível");
        }

        // O horário pode ter sido ocupado desde que a proposta foi enviada
        await validarHorario(
            proposta.servico.prestadorId,
            proposta.servicoId,
            proposta.data,
            proposta.horario
        );

        // Tudo ou nada: se qualquer passo falhar, nada é alterado
        const agendamento = await prisma.$transaction(async (tx) => {
            // Trava contra aceite duplo: só fecha se ainda estiver ABERTO
            const fechou = await tx.orcamento.updateMany({
                where: { id: proposta.orcamentoId, status: "ABERTO" },
                data: { status: "FECHADO" }
            });
            if (fechou.count === 0) {
                throw new Error("Este orçamento não está mais aberto");
            }

            // A proposta vira um agendamento da empresa, com o preço negociado
            const novo = await tx.agendamento.create({
                data: {
                    empresaId: empresa.id,
                    servicoId: proposta.servicoId,
                    data: proposta.data,
                    horario: proposta.horario,
                    status: "MARCADO",
                    valorCombinado: proposta.valor
                },
                include: { servico: { select: { id: true, titulo: true } } }
            });

            await tx.propostaOrcamento.update({
                where: { id: proposta.id },
                data: { status: "ACEITA", agendamentoId: novo.id }
            });

            // As demais propostas pendentes são recusadas
            await tx.propostaOrcamento.updateMany({
                where: {
                    orcamentoId: proposta.orcamentoId,
                    id: { not: proposta.id },
                    status: "ENVIADA"
                },
                data: { status: "RECUSADA" }
            });

            return novo;
        });

        return agendamento;
    },

    // ===================== PRESTADOR =====================

    // Pedidos ABERTOS das categorias em que o prestador tem serviço.
    // Mostra só o nome fantasia da empresa (sem telefone nem endereço).
    async listarAbertos(userId) {
        const prestador = await buscarPrestador(userId);

        const meusServicos = await prisma.servico.findMany({
            where: { prestadorId: prestador.id, categoria: { not: null } },
            select: { categoria: true },
            distinct: ["categoria"]
        });
        const categorias = meusServicos.map((s) => s.categoria);

        if (categorias.length === 0) return [];

        const orcamentos = await prisma.orcamento.findMany({
            where: {
                status: "ABERTO",
                categoria: { in: categorias },
                // sem prazo OU prazo ainda não vencido
                OR: [{ prazo: null }, { prazo: { gte: new Date() } }]
            },
            orderBy: { createdAt: "desc" },
            include: {
                empresa: { select: { nomeFantasia: true } },
                // só a proposta DESTE prestador, para o front saber se já respondeu
                propostas: {
                    where: { prestadorId: prestador.id },
                    select: { id: true, valor: true, status: true }
                }
            }
        });

        return orcamentos.map(({ propostas, ...o }) => ({
            ...o,
            minhaProposta: propostas[0] ?? null
        }));
    },

    // dados = { servicoId, valor, data ("YYYY-MM-DD"), horario ("HH:MM"), mensagem? }
    async enviarProposta(userId, orcamentoId, dados) {
        const prestador = await buscarPrestador(userId);

        const orcamento = await prisma.orcamento.findUnique({
            where: { id: Number(orcamentoId) }
        });
        if (!orcamento) throw new Error("Orçamento não encontrado");
        if (orcamento.status !== "ABERTO") {
            throw new Error("Este orçamento não recebe mais propostas");
        }
        if (orcamento.prazo && orcamento.prazo < new Date()) {
            throw new Error("O prazo para enviar propostas já terminou");
        }

        // Já respondeu? (o @@unique do banco também garante, aqui é só a mensagem amigável)
        const jaEnviou = await prisma.propostaOrcamento.findFirst({
            where: { orcamentoId: orcamento.id, prestadorId: prestador.id }
        });
        if (jaEnviou) throw new Error("Você já enviou uma proposta para este orçamento");

        // O serviço precisa ser do prestador e da mesma categoria do pedido
        const servico = await prisma.servico.findUnique({
            where: { id: Number(dados.servicoId) }
        });
        if (!servico || servico.prestadorId !== prestador.id) {
            throw new Error("Escolha um dos seus serviços");
        }
        if ((servico.categoria || "").toLowerCase() !== orcamento.categoria.toLowerCase()) {
            throw new Error("O serviço escolhido não é da categoria deste orçamento");
        }

        const valor = Number(dados.valor);
        if (!Number.isFinite(valor) || valor <= 0) {
            throw new Error("Informe um valor válido");
        }

        if (!dados.horario) throw new Error("Informe o horário");

        const data = new Date(dados.data);
        if (isNaN(data)) throw new Error("Data inválida");

        const hoje = new Date();
        hoje.setUTCHours(0, 0, 0, 0);
        if (data < hoje) throw new Error("A data deve ser hoje ou uma data futura");

        // Só aceita propostas para dias/horários em que o prestador realmente atende
        await validarHorario(prestador.id, servico.id, data, dados.horario);

        try {
            return await prisma.propostaOrcamento.create({
                data: {
                    orcamentoId: orcamento.id,
                    prestadorId: prestador.id,
                    servicoId: servico.id,
                    valor,
                    data,
                    horario: dados.horario,
                    mensagem: dados.mensagem ? String(dados.mensagem).trim() : null
                }
            });
        } catch (error) {
            // Duas requisições ao mesmo tempo: o banco barra a segunda
            if (error.code === "P2002") {
                throw new Error("Você já enviou uma proposta para este orçamento");
            }
            throw error;
        }
    },

    // Histórico de propostas do prestador, com o status de cada uma
    async minhasPropostas(userId) {
        const prestador = await buscarPrestador(userId);

        return await prisma.propostaOrcamento.findMany({
            where: { prestadorId: prestador.id },
            orderBy: { createdAt: "desc" },
            include: {
                servico: { select: { id: true, titulo: true } },
                orcamento: {
                    select: {
                        id: true,
                        titulo: true,
                        categoria: true,
                        status: true,
                        empresa: { select: { nomeFantasia: true } }
                    }
                }
            }
        });
    }
};

export default orcamentoService;