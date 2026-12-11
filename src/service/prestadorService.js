import prisma from "../database/prismaClient.js"

const prestadorService = {
    async create(data) {
        return await prisma.prestador.create({ data })
    },

    async findByUserId(userId) {
        return await prisma.prestador.findUnique({
            where: { userId: Number(userId) },
            include: {
                user: {
                    select: { id: true, nome: true, email: true, role: true, createdAt: true }
                },
                disponibilidades: {
                    orderBy: [{ diaSemana: "asc" }, { horaInicio: "asc" }]
                },
                servicos: {
                    include: {
                        agendamentos: {
                            include: {
                                cliente: { select: { id: true, nome: true, email: true } },
                                empresa: { select: { id: true, nomeFantasia: true, razaoSocial: true, telefone: true } }
                            },
                            orderBy: { data: "asc" }
                        }
                    }
                }
            }
        })
    },

    // dados: { descricao?, precoHora?, experiencia?, imagem?: { url, publicId } }
    async update(userId, dados) {
        const data = {}

        // Só altera o que realmente veio
        if (dados.descricao !== undefined) data.descricao = dados.descricao
        if (dados.precoHora !== undefined) data.precoHora = dados.precoHora
        if (dados.experiencia !== undefined) data.experiencia = dados.experiencia
        if (dados.imagem) {
            data.imagem = dados.imagem.url
            data.imagemPublicId = dados.imagem.publicId
        }

        return await prisma.prestador.update({
            where: { userId: Number(userId) },
            data
        })
    }
}

export default prestadorService