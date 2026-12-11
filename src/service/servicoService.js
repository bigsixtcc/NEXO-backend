import prisma from "../database/prismaClient.js";

const servicoService = {
  async create(data, userId) {
    const prestador = await prisma.prestador.findUnique({
      where: { userId: Number(userId) },
    });

    if (!prestador) {
      throw new Error("Prestador não encontrado para este usuário.");
    }

    return await prisma.servico.create({
      data: {
        titulo: data.titulo,
        descricao: data.descricao,
        preco: data.preco,
        categoria: data.categoria,
        imagem: data.imagem,

        // NOVO: o controller já entrega validados (null = não informado)
        tipoPreco: data.tipoPreco,
        duracaoMinutos: data.duracaoMinutos,

        prestadorId: prestador.id,
        imagens: {
          create: (data.slides ?? []).map((s, i) => ({
            url: s.url,
            publicId: s.publicId,
            ordem: i,
          })),
        },
      },
      include: { imagens: { orderBy: { ordem: "asc" } } },
    });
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
                email: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  },

  async search({ titulo, categoria }) {
    const where = {};

    if (titulo) {
      where.titulo = {
        contains: titulo,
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
                nome: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  },

  async findByPrestador(prestadorId) {
    return await prisma.servico.findMany({
      where: {
        prestadorId: Number(prestadorId),
      },
      include: {
        prestador: {
          include: {
            user: {
              select: {
                id: true,
                nome: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  },

  // ALTERADO: usado pela tela de agendamento (GET /servico/:id)
    // ALTERADO: usado pela tela de agendamento (GET /servico/:id)
  async findById(id) {
    return await prisma.servico.findUnique({
      where: { id: Number(id) },
      include: {
        imagens: { orderBy: { ordem: "asc" } },

        // Só campos públicos do prestador (nada de CNPJ, endereço completo ou e-mail)
        prestador: {
          select: {
            id: true,
            bairro: true,
            cidade: true,
            estado: true,
            descricao: true,    // NOVO
            experiencia: true,  // NOVO
            imagem: true,       // NOVO (URL do Cloudinary)
            createdAt: true,    // NOVO (para "na plataforma desde")
            user: { select: { id: true, nome: true } },
          },
        },

        _count: {
          select: { agendamentos: { where: { status: "CONCLUIDO" } } },
        },
      },
    });
  },
};
export default servicoService;