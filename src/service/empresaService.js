import prisma from "../database/prismaClient.js"

const empresaService = {
    async create(data) {
        return await prisma.empresa.create({ data })
    },

    // Retorna a empresa do usuário logado + histórico de agendamentos
    async findByUserId(userId) {
        return await prisma.empresa.findUnique({
            where: { userId: Number(userId) },
            include: {
                user: {
                    select: { id: true, nome: true, email: true, role: true, createdAt: true }
                },
                agendamentos: {
                    include: {
                        servico: {
                            include: {
                                // AJUSTE: confira se o nome da relação em Servico é "prestador"
                                prestador: {
                                    include: {
                                        user: { select: { id: true, nome: true } }
                                    }
                                }
                            }
                        }
                    },
                    orderBy: { data: "desc" }
                }
            }
        })
    },

    // Usado para garantir que só usuários com role EMPRESA criem perfil de empresa
    async userEhEmpresa(userId) {
        const user = await prisma.user.findUnique({
            where: { id: Number(userId) },
            select: { role: true }
        })
        return user?.role === "EMPRESA"
    },

    // dados: { razaoSocial?, nomeFantasia?, telefone?, endereco? }
    // O CNPJ não é editável: ele identifica a empresa
    async update(userId, dados) {
        const data = {}

        // Só altera o que realmente veio
        if (dados.razaoSocial !== undefined) data.razaoSocial = dados.razaoSocial
        if (dados.nomeFantasia !== undefined) data.nomeFantasia = dados.nomeFantasia
        if (dados.telefone !== undefined) data.telefone = dados.telefone
        if (dados.endereco !== undefined) data.endereco = dados.endereco

        // where usa o userId do JWT: uma empresa nunca edita outra
        return await prisma.empresa.update({
            where: { userId: Number(userId) },
            data
        })
    }
}

export default empresaService