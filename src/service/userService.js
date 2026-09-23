import prisma from "../database/prismaClient.js";


const userService = {
    async createUser(data){
        return await prisma.user.create({
            data
        })
    },
    async findByEmail(email){
        return await prisma.user.findUnique({
            where:{email}
        })
    },
    async findByUserId(userId){
        console.log("User id service:", userId)
        return await prisma.user.findUnique({
            where:{id : Number(userId)},
            include: {
                agendamentos: {
                    include: {
                        servico: {
                            include: { 
                                prestador: { 
                                    include: { user: true } 
                                            } 
                                    }
                                }
                            }
                         }
                }})
    }
}

export default userService;