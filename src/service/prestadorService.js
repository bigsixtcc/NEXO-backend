import prisma from "../database/prismaClient.js"

const prestadorService = {
    async create(data) {
        return await prisma.prestador.create({
            data
        })
    },

    async findByUserId(userId) {
    return await prisma.prestador.findUnique({
        where: {
            userId: Number(userId)
        },
        include: {
            user: true,
            servicos: {
                include: {
                    // Agendamentos feitos para cada serviço deste prestador
                    agendamentos: {
                        include: {
                            // Dados do cliente que marcou, sem expor a senha
                            cliente: {
                                select: {
                                    id: true,
                                    nome: true,
                                    email: true
                                }
                            }
                        },
                        orderBy: {
                            data: "asc" // Agendamentos mais próximos primeiro
                        }
                    }
                }
            }
        }
    })
}
}

export default prestadorService