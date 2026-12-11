import disponibilidadeService from "../service/disponibilidadeService.js";

const disponibilidadeController = {
   async create (req,res){
        try {
        const userId = req.user.userId;
        const {diaSemana,horaInicio,horaFim} = req.body;

        const disponibilidade = await disponibilidadeService.create(userId,{diaSemana,horaInicio,horaFim})

        return res.status(200).json(disponibilidade);
    } catch (error) {
        console.error(error)
        res.status(500).json(error)
    }
    },
    async getDispo(req, res) {
    try {
        const { prestadorId } = req.query;

        // Cliente vendo os horários de um prestador
        if (prestadorId) {
            const disponibilidades =
                await disponibilidadeService.getPorPrestadorId(Number(prestadorId)); // tire o Number() se o id for string/uuid
            return res.status(200).json(disponibilidades);
        }

        // Prestador vendo as próprias disponibilidades (token)
        const userId = req.user.userId;
        const disponibilidades = await disponibilidadeService.getDispo(userId);
        return res.status(200).json(disponibilidades);
    } catch (error) {
        console.error(error);
        res.status(500).json(error);
    }
}
} 

export default disponibilidadeController; 