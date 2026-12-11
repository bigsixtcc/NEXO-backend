import prisma from "../database/prismaClient.js";
import prestadorService from "./prestadorService.js";

const diasSemanaMap = {
  "Domingo": 0,
  "Segunda-feira": 1,
  "Terça-feira": 2,
  "Quarta-feira": 3,
  "Quinta-feira": 4,
  "Sexta-feira": 5,
  "Sábado": 6
};

const disponibilidadeService = {
    async create(userId, dados) {
        const prestador = await prestadorService.findByUserId(userId);
        if (!prestador) {
            throw new Error("Prestador não encontrado");
        }

        const diaSemanaNumero = diasSemanaMap[dados.diaSemana];
        if (diaSemanaNumero === undefined) {
            throw new Error("Dia da semana inválido");
        }

        const disponibilidade = await prisma.disponibilidade.create({
            data: {
                prestadorId: prestador.id,
                diaSemana: diaSemanaNumero,
                horaInicio: dados.horaInicio,
                horaFim: dados.horaFim
            }
        });

        return disponibilidade;
    },
    async getDispo(userId){
        const prestador = await prestadorService.findByUserId(userId);
        if(!prestador){
            throw new Error("Prestador não encontrado")
        }

        const disponibilidade = prestador.disponibilidades;
        return disponibilidade;
    },
    // service/disponibilidadeService.js
    async getPorPrestadorId(prestadorId) {
      return prisma.disponibilidade.findMany({
        where: { prestadorId },
        orderBy: [{ diaSemana: "asc" }, { horaInicio: "asc" }],});
    }
}

export default disponibilidadeService;