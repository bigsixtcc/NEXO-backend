import { randomUUID } from "crypto";
import prisma from "../database/prismaClient.js"
import prestadorService from "./prestadorService.js";

// Limite de ocorrências por série (~6 meses de série semanal)
const MAX_OCORRENCIAS = 26;

// Verifica se o usuário logado é o contratante do agendamento
// (o cliente que marcou OU a empresa que marcou).
// Exige que o agendamento tenha sido buscado com include: { empresa: true }
function ehContratante(agendamento, userId) {
    const id = Number(userId);
    return (
        agendamento.clienteId === id ||
        agendamento.empresa?.userId === id
    );
}

// Gera a lista de datas da série (a primeira é sempre a data inicial).
// Tudo em UTC, igual ao getUTCDay() usado no restante do código.
function gerarDatas(dataInicial, recorrencia, dataFim) {
    if (recorrencia === "NENHUMA") return [dataInicial];

    if (!dataFim) {
        throw new Error("Informe até quando o agendamento deve se repetir");
    }

    const fim = new Date(dataFim);
    if (isNaN(fim) || fim < dataInicial) {
        throw new Error("A data final deve ser igual ou posterior à data inicial");
    }

    const datas = [dataInicial];
    const diaOriginal = dataInicial.getUTCDate();

    for (let i = 1; ; i++) {
        let proxima;

        if (recorrencia === "SEMANAL") {
            // +7 dias a cada volta
            proxima = new Date(dataInicial.getTime() + i * 7 * 24 * 60 * 60 * 1000);
        } else {
            // MENSAL: mesmo dia do mês. Se o mês for menor (ex.: dia 31 em
            // abril), usa o último dia do mês.
            const ano = dataInicial.getUTCFullYear();
            const mes = dataInicial.getUTCMonth() + i; // Date.UTC trata mes > 11 virando o ano
            const ultimoDia = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
            proxima = new Date(Date.UTC(ano, mes, Math.min(diaOriginal, ultimoDia)));
        }

        if (proxima > fim) break;

        datas.push(proxima);
        if (datas.length > MAX_OCORRENCIAS) {
            throw new Error(`A série pode ter no máximo ${MAX_OCORRENCIAS} ocorrências. Escolha uma data final mais próxima.`);
        }
    }

    return datas;
}

// Valida disponibilidade e conflito de UMA data (antigos passos 6, 7 e 8 do create),
// reutilizável para cada data da série.
// As mensagens incluem a data para a empresa saber qual ocorrência falhou.
export async function validarHorario(prestadorId, servicoId, dataAgendamento, horario) {
    const dataBR = dataAgendamento.toLocaleDateString("pt-BR", { timeZone: "UTC" });
    const diaSemana = dataAgendamento.getUTCDay();

    // Disponibilidade do prestador nesse dia da semana
    const disponibilidade = await prisma.disponibilidade.findFirst({
        where: { prestadorId, diaSemana }
    });

    if (!disponibilidade) {
        throw new Error(`O prestador não trabalha no dia ${dataBR}.`);
    }

    // Horário dentro do expediente
    if (horario < disponibilidade.horaInicio || horario >= disponibilidade.horaFim) {
        throw new Error(`Em ${dataBR}, o prestador atende das ${disponibilidade.horaInicio} às ${disponibilidade.horaFim}.`);
    }

    // Já existe agendamento nesse horário?
    const agendamentoExistente = await prisma.agendamento.findFirst({
        where: {
            servicoId,
            data: dataAgendamento,
            horario,
            status: { not: "CANCELADO" },
            servico: { prestadorId }
        }
    });

    if (agendamentoExistente) {
        throw new Error(`O horário do dia ${dataBR} já está agendado.`);
    }
}

const agendamentoService = {

    // userId = id do usuário logado (vem do JWT). Pode ser CLIENTE ou EMPRESA
    // opcoes = { recorrencia: "NENHUMA" | "SEMANAL" | "MENSAL", dataFim: "YYYY-MM-DD" }
    // Retorna { agendamento, total }: a primeira ocorrência e quantas foram criadas
    async create(userId, servicoId, data, horario, opcoes = {}) {
        const { recorrencia = "NENHUMA", dataFim } = opcoes;

        console.log(
            "UserId:", userId,
            "\nServico:", servicoId,
            "\nData:", data,
            "\nHorario:", horario,
            "\nRecorrencia:", recorrencia,
            "\nDataFim:", dataFim
        );

        // 1. Verifica se o serviço existe
        const servico = await prisma.servico.findUnique({
            where: { id: Number(servicoId) }
        });

        if (!servico) {
            throw new Error("Serviço não encontrado");
        }

        // 2. Verifica se o usuário existe
        const user = await prisma.user.findUnique({
            where: { id: Number(userId) }
        });

        if (!user) {
            throw new Error("Usuário não encontrado");
        }

        // 3. Descobre quem é o contratante: cliente OU empresa (nunca os dois)
        let contratante = {};

        if (user.role === "CLIENTE") {
            contratante = { clienteId: user.id };
        } else if (user.role === "EMPRESA") {
            const empresa = await prisma.empresa.findUnique({
                where: { userId: user.id }
            });

            if (!empresa) {
                throw new Error("Complete o perfil da empresa antes de contratar");
            }

            contratante = { empresaId: empresa.id };
        } else {
            throw new Error("Apenas clientes e empresas podem realizar agendamentos");
        }

        // 4. Recorrência é exclusiva de empresas
        if (recorrencia !== "NENHUMA" && user.role !== "EMPRESA") {
            throw new Error("Agendamento recorrente é exclusivo para empresas");
        }

        // 5. Converte a data inicial e gera as datas da série
        //    (com recorrencia NENHUMA a lista tem só 1 data)
        const dataInicial = new Date(data);
        if (isNaN(dataInicial)) {
            throw new Error("Data inválida");
        }

        const datas = gerarDatas(dataInicial, recorrencia, dataFim);

        console.log("Datas da série:", datas);

        // 6. Valida TODAS as datas antes de criar qualquer uma
        //    (no MENSAL o dia da semana muda a cada mês, por isso valida uma por uma)
        for (const d of datas) {
            await validarHorario(servico.prestadorId, servico.id, d, horario);
        }

        // 7. Todas as ocorrências compartilham o mesmo grupo (null se for avulso)
        const grupoRecorrenciaId = recorrencia === "NENHUMA" ? null : randomUUID();

        // 8. Cria tudo em uma transação: ou cria todas ou nenhuma
        //    (...contratante entra como clienteId OU empresaId)
        const criados = await prisma.$transaction(
            datas.map((d) =>
                prisma.agendamento.create({
                    data: {
                        ...contratante,
                        servicoId: servico.id,
                        data: d,
                        horario: horario,
                        status: "MARCADO",
                        recorrencia,
                        grupoRecorrenciaId
                    },

                    include: {
                        // Um dos dois vem null, dependendo de quem contratou
                        cliente: {
                            select: {
                                id: true,
                                nome: true,
                                email: true
                            }
                        },

                        empresa: {
                            select: {
                                id: true,
                                nomeFantasia: true,
                                razaoSocial: true
                            }
                        },

                        servico: {
                            include: {
                                prestador: {
                                    select: {
                                        id: true,
                                        descricao: true,
                                        precoHora: true
                                    }
                                }
                            }
                        }
                    }
                })
            )
        );

        return { agendamento: criados[0], total: criados.length };
    },

    async confirmar(agendamentoId, prestadorId) {

    const agendamento = await prisma.agendamento.findUnique({
        where: {
            id: Number(agendamentoId)
        },
        include: {
            servico: true
        }
    });
    console.log("Agendamento: ",agendamento,"\n")
    if (!agendamento) {
        throw new Error("Agendamento não encontrado");
    }

    // Verifica se o serviço pertence ao prestador
    if (agendamento.servico.prestadorId != prestadorId) {
        throw new Error("Você não tem permissão para confirmar este agendamento");
    }

    // Verifica se o agendamento já está confirmado
    if (agendamento.status !== "MARCADO") {
        throw new Error("Este agendamento não está disponível para confirmação");
    }

    const agendamentoConfirmado = await prisma.agendamento.update({
        where: {
            id: Number(agendamentoId)
        },
        data: {
            status: "CONFIRMADO"
        }
    });

    return agendamentoConfirmado;
},
    async cancelar(userId,agendamentoId){
        const idAgendamento = Number(agendamentoId)
        console.log("Id do agendamento: ", idAgendamento, "\nUser Id", userId);

        const agendamento = await prisma.agendamento.findUnique({
            where:{id: idAgendamento},
            // empresa incluída para saber se o usuário logado é a empresa contratante
            include:{empresa:true, servico:{include:{prestador:true}}}
        })

        console.log("Agendamento:", agendamento)

        if(!agendamento){
            throw new Error("Agendamento não encontrado")
        }
        if(agendamento.status == "CANCELADO"){
            throw new Error("Não é possível cancelar esse agendamneto, pois já se encotra cancelado")
        }
        if(agendamento.status == "CONCLUIDO"){
            throw new Error("Não é possível cancelar um agendamneto concluído")
        }

        console.log("Confirmação do Id do prestador:",agendamento.servico.prestadorId )

        // Pode cancelar: o contratante (cliente ou empresa) ou o prestador do serviço
        const ehPrestador = Number(userId) === agendamento.servico.prestador.userId;

        if(!ehContratante(agendamento, userId) && !ehPrestador){
            throw new Error("Você não tem autorização para cancelar esse agendamneto")
        }

        const agendamentoCancelado =  await prisma.agendamento.update({
            where:{id: Number(agendamentoId)},
            data:{status:"CANCELADO"}
        });

        return agendamentoCancelado;

    },

    // NOVO: cancela ESTE agendamento e os próximos da mesma série
    async cancelarSerie(userId, agendamentoId) {
        const agendamento = await prisma.agendamento.findUnique({
            where: { id: Number(agendamentoId) },
            include: { empresa: true, servico: { include: { prestador: true } } }
        });

        if (!agendamento) {
            throw new Error("Agendamento não encontrado");
        }

        if (!agendamento.grupoRecorrenciaId) {
            throw new Error("Este agendamento não faz parte de uma série");
        }

        // Mesma regra do cancelar: contratante ou prestador do serviço
        const ehPrestador = Number(userId) === agendamento.servico.prestador.userId;

        if (!ehContratante(agendamento, userId) && !ehPrestador) {
            throw new Error("Você não tem autorização para cancelar esta série");
        }

        // Só cancela o que ainda está em aberto; concluídos e já cancelados ficam como estão
        const resultado = await prisma.agendamento.updateMany({
            where: {
                grupoRecorrenciaId: agendamento.grupoRecorrenciaId,
                data: { gte: agendamento.data },
                status: { in: ["MARCADO", "CONFIRMADO"] }
            },
            data: { status: "CANCELADO" }
        });

        return { canceladas: resultado.count };
    },

    async concluir(userId,agendamentoId){
        const idAgendamento = Number(agendamentoId)
        console.log("Id do agendamento: ", idAgendamento, "\nUser Id", userId);

        const agendamento = await prisma.agendamento.findUnique({
            where:{id: idAgendamento},
            include:{empresa:true, servico:{include:{prestador:true}}}
        })

        console.log("Agendamento:", agendamento)

        if(!agendamento){
            throw new Error("Agendamento não encontrado")
        }
        if(agendamento.status == "CANCELADO"){
            throw new Error("Não é possível concluir esse agendamneto, pois já se encotra cancelado")
        }
        if(agendamento.status == "CONCLUIDO"){
            throw new Error("Esse agendamneto já se encontra concluído")
        }
        if(agendamento.status == "MARCADO"){
            throw new Error("É necessário confirmar antes de concluir")
        }

        console.log("Confirmação do Id do prestador:",agendamento.servico.prestadorId )

        const ehPrestador = Number(userId) === agendamento.servico.prestador.userId;

        if(!ehContratante(agendamento, userId) && !ehPrestador){
            throw new Error("Você não tem autorização para concluir esse agendamneto")
        }

        const agendamentoConcluido =  await prisma.agendamento.update({
            where:{id: Number(agendamentoId)},
            data:{status:"CONCLUIDO"}
        });

        return agendamentoConcluido;

    },
    async remarcar(userId, agendamentoId, novaData, novoHorario) {

    const idUsuario = Number(userId);
    const idAgendamento = Number(agendamentoId);

    const agendamento = await prisma.agendamento.findUnique({
        where: {
            id: idAgendamento
        },
        include: {
            empresa: true,
            servico: {
                include: {
                    prestador: true
                }
            }
        }
    });

    if (!agendamento) {
        throw new Error("Agendamento não encontrado");
    }
    if (agendamento.status === "CANCELADO" || agendamento.status === "CONCLUIDO") {
        throw new Error(
            "Não é possível remarcar este agendamento"
        );
    }

    const ehPrestador = idUsuario === agendamento.servico.prestador.userId;

    if (!ehContratante(agendamento, idUsuario) && !ehPrestador) {
        throw new Error(
            "Você não tem autorização para remarcar este agendamento"
        );
    }

    console.log("Nova data:", novaData)
    console.log("Novo horário:", novoHorario)
    const conflito = await prisma.agendamento.findFirst({
        where:{
            data:novaData,
            horario: novoHorario
        }
    })
    if(conflito){
        throw new Error("Não há disponibilidade para esse horário")
    }


     const agendamentoRemarcado = await prisma.agendamento.update({
        where: {
            id: idAgendamento
        },
        data: {
            data: new Date(novaData),
            horario: novoHorario
        }
    });

    return agendamentoRemarcado;
}
   //CRIAR OS ENDPOINTS : MEUSAGENDAMENTOS
};

export default agendamentoService;