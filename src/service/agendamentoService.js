import prisma from "../database/prismaClient.js"
import prestadorService from "./prestadorService.js";

const agendamentoService = {

    async create(clienteId, servicoId, data, horario) {
        console.log("ClienteId: ",clienteId,"\nServico: ",servicoId,"\nData: ",data,"horario: ",horario)
        // 1. Verifica se o serviço existe
        const servico = await prisma.servico.findUnique({
            where: {
                id: Number(servicoId)
            }
        });

        if (!servico) {
            throw new Error("Serviço não encontrado");
        }

        // 2. Verifica se o cliente existe
        const cliente = await prisma.user.findUnique({
            where: {
                id: Number(clienteId)
            }
        });

        if (!cliente) {
            throw new Error("Cliente não encontrado");
        }

        // 3. Verifica se o usuário realmente é um cliente
        if (cliente.role !== "CLIENTE") {
            throw new Error("Apenas clientes podem realizar agendamentos");
        }

        // 4. Verifica se já existe agendamento
        // para o mesmo serviço, data e horário
        const agendamentoExistente = await prisma.agendamento.findFirst({
            where: {
                servicoId: Number(servicoId),
                data: new Date(data),
                horario: horario,
                status: {
                    not: "CANCELADO"
                }
            }
        });

        if (agendamentoExistente) {
            throw new Error("Este horário já está agendado");
        }

        // 5. Cria o agendamento
        const agendamento = await prisma.agendamento.create({
            data: {
                clienteId: Number(clienteId),
                servicoId: Number(servicoId),
                data: new Date(data),
                horario: horario,
                status: "MARCADO"
            },

            include: {
                cliente: {
                    select: {
                        id: true,
                        nome: true,
                        email: true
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
        });

        return agendamento;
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
            include:{servico:{include:{prestador:true}}}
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
        let cliente = false;
        let prestador = false;
        console.log("Confirmação do Id do prestador:",agendamento.servico.prestadorId )

        if(userId === agendamento.clienteId){
            cliente = true;
        }else if (userId === agendamento.servico.prestador.userId){
            prestador = true
        }else{
            throw new Error("Você não tem autorização para cancelar esse agendamneto")
        }
        
        const agendamentoCancelado =  await prisma.agendamento.update({
            where:{id: Number(agendamentoId)},
            data:{status:"CANCELADO"}
        });

        return agendamentoCancelado;
        
    },
    async concluir(userId,agendamentoId){
        const idAgendamento = Number(agendamentoId)
        console.log("Id do agendamento: ", idAgendamento, "\nUser Id", userId);

        const agendamento = await prisma.agendamento.findUnique({
            where:{id: idAgendamento},
            include:{servico:{include:{prestador:true}}}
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

        let cliente = false;
        let prestador = false;
        console.log("Confirmação do Id do prestador:",agendamento.servico.prestadorId )

        const idCliente = Number(userId);
        if(idCliente === agendamento.clienteId){
            cliente = true;
        }else if (userId === agendamento.servico.prestador.userId){
            prestador = true
        }else{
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

    const ehCliente = idUsuario === agendamento.clienteId;
    const ehPrestador = idUsuario === agendamento.servico.prestador.userId;

    if (!ehCliente && !ehPrestador) {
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