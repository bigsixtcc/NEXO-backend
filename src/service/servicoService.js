import prisma from "../database/prismaClient.js"

const servicoService = {
    async create(data, userId){

        const prestador = await prisma.prestador.findUnique({
            where:{
                userId: Number(userId)
            }
        })
        console.log("Id do prestador: ", prestador.id)
        return await prisma.servico.create({
            data:{
            titulo: data.titulo,
            descricao: data.descricao,
            preco: data.preco,
            categoria:data.categoria,
            imagem:data.imagem,
            prestadorId: prestador.id
            }
        }) ;
    },

    async findAll() {

        return await prisma.servico.findMany({
            include: {
                prestador: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                nome: true,
                                email: true
                            }
                        }
                    }
                }
            },
            orderBy: {
                createdAt: "desc"
            }
        });

    },

    async search({ titulo, categoria }) {

        const where = {};

        if (titulo) {
            where.titulo = {
                contains: titulo
            };
        }

        if (categoria) {
            where.categoria = categoria;
        }

        return await prisma.servico.findMany({
            where,

            include: {
                prestador: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                nome: true
                            }
                        }
                    }
                }
            },

            orderBy: {
                createdAt: "desc"
            }
        });

    },

    async findByPrestador(prestadorId) {

        return await prisma.servico.findMany({

            where: {
                prestadorId: Number(prestadorId)
            },

            include: {
                prestador: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                nome: true,
                                email: true
                            }
                        }
                    }
                }
            },

            orderBy: {
                createdAt: "desc"
            }

        });

    },

    async findById(id) {

        return await prisma.servico.findUnique({

            where: {
                id: Number(id)
            },

            include: {
                prestador: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                nome: true,
                                email: true
                            }
                        }
                    }
                }
            }

        });

    }
}

export default servicoService;