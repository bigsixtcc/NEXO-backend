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
<<<<<<< HEAD
            where:{id}
        })
    },
=======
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
>>>>>>> prototipo-02
}

export default userService;