import agendamentoService from "../service/agendamentoService.js";
import prestadorService from "../service/prestadorService.js"
const agendamentoController = {

        async create(req, res) {
        try {
            // ID do usuário logado vem do JWT (cliente OU empresa).
            // Nunca aceite clienteId/empresaId vindo do body.
            const userId = req.user.userId;

            // Dados enviados pelo frontend
            // recorrencia e dataFim são opcionais (só empresas usam)
            const { servicoId, data, horario, recorrencia = "NENHUMA", dataFim } = req.body;

            // Validação básica
            if (!servicoId || !data || !horario) {
                return res.status(400).json({
                    message: "servicoId, data e horario são obrigatórios"
                });
            }

            if (!["NENHUMA", "SEMANAL", "MENSAL"].includes(recorrencia)) {
                return res.status(400).json({
                    message: "recorrencia deve ser NENHUMA, SEMANAL ou MENSAL"
                });
            }

            if (recorrencia !== "NENHUMA" && !dataFim) {
                return res.status(400).json({
                    message: "dataFim é obrigatória para agendamentos recorrentes"
                });
            }

            // O service devolve { agendamento, total }
            const { agendamento, total } = await agendamentoService.create(
                userId,
                servicoId,
                data,
                horario,
                { recorrencia, dataFim }
            );

            // "agendamento" continua no mesmo formato de antes,
            // então o frontend atual não quebra
            return res.status(201).json({
                message: total > 1
                    ? `${total} agendamentos criados com sucesso`
                    : "Agendamento criado com sucesso",
                agendamento,
                total
            });

        } catch (error) {
            console.error("Erro ao criar agendamento:", error);

            return res.status(400).json({
                message: error.message
            });
        }
    },
    async confirmarAgendamento(req,res){
        try {
        const userId = req.user.userId;
        console.log("Id do usuário ", userId)
        const prestador = await prestadorService.findByUserId(userId)
        console.log("Id do prestador ", prestador.id)
        const {agendamentoId} = req.body;
        
        const agendamento = await agendamentoService.confirmar(agendamentoId,prestador.id);
        return res.status(200).json(agendamento);
        } catch (error) {
            console.error(error)
            res.status(500).json({erro: error.message})
        }
    },
    async cancelarAgendamneto(req,res){
        try{
            const userId = req.user.userId;
            console.log("User ID:", userId)
            const agendamentoId = req.body.agendamentoId;
            console.log("ID agendamento:",agendamentoId)

            const agendamentoCancelado = await agendamentoService.cancelar(userId,agendamentoId);
            return res.status(200).json(agendamentoCancelado);

        }catch(error){
            console.error(error)
            res.status(500).json({erro: error.message})
        }
    },

    // NOVO: cancela este agendamento e os próximos da mesma série
    async cancelarSerieAgendamento(req, res) {
        try {
            const userId = req.user.userId;
            const { agendamentoId } = req.body;

            const resultado = await agendamentoService.cancelarSerie(userId, agendamentoId);
            return res.status(200).json(resultado); // { canceladas: N }

        } catch (error) {
            console.error(error);
            res.status(500).json({ erro: error.message });
        }
    },

    async concluirAgendamneto(req,res){
        try{
            const userId = req.user.userId;
            console.log("User ID:", userId)
            const agendamentoId = req.body.agendamentoId;
            console.log("ID agendamento:",agendamentoId)

            const agendamentoConcluido = await agendamentoService.concluir(userId,agendamentoId);
            return res.status(200).json(agendamentoConcluido);

        }catch(error){
            console.error(error)
            res.status(500).json({erro: error.message})
        }
    },
    async remarcarAgendamneto(req,res){
        try{
            const userId = req.user.userId;
            console.log("User ID:", userId)

            const agendamentoId = req.body.agendamentoId;
            console.log("ID agendamento:",agendamentoId)

            const novaData = req.body.novaData;
            console.log("Nova data agendamento:",novaData)

            const novoHorario = req.body.novoHorario;
            console.log("Novo horário do agendamento:",novoHorario)

            const agendamentoRemarcado = await agendamentoService.remarcar(userId,agendamentoId,novaData,novoHorario);
            return res.status(200).json(agendamentoRemarcado);

        }catch(error){
            console.error(error)
            res.status(500).json({erro: error.message})
        }
    }
};

export default agendamentoController;