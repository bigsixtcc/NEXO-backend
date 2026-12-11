import orcamentoService from "../service/orcamentoService.js";

// Padrão do projeto: o usuário vem SEMPRE do JWT (req.user.userId),
// nunca do body. Erros de regra de negócio respondem { erro: "..." }.
function responderErro(res, error, contexto) {
    console.error(`Erro ao ${contexto}:`, error);
    return res.status(400).json({ erro: error.message });
}

const orcamentoController = {

    // GET /orcamento/categorias
    async categorias(req, res) {
        try {
            const categorias = await orcamentoService.categorias();
            return res.status(200).json(categorias);
        } catch (error) {
            return responderErro(res, error, "listar categorias");
        }
    },

    // ---------- EMPRESA ----------

    // POST /orcamento   body: { titulo, descricao, categoria, prazo? }
    async criar(req, res) {
        try {
            const { titulo, descricao, categoria, prazo } = req.body;

            if (!titulo || !descricao || !categoria) {
                return res.status(400).json({ erro: "Informe título, descrição e categoria" });
            }

            const orcamento = await orcamentoService.criar(req.user.userId, {
                titulo,
                descricao,
                categoria,
                prazo
            });
            return res.status(201).json(orcamento);
        } catch (error) {
            return responderErro(res, error, "criar orçamento");
        }
    },

    // GET /orcamento/meus
    async listarDaEmpresa(req, res) {
        try {
            const orcamentos = await orcamentoService.listarDaEmpresa(req.user.userId);
            return res.status(200).json(orcamentos);
        } catch (error) {
            return responderErro(res, error, "listar orçamentos da empresa");
        }
    },

    // GET /orcamento/:id  (com as propostas recebidas)
    async detalhe(req, res) {
        try {
            const orcamento = await orcamentoService.detalhe(req.user.userId, req.params.id);
            return res.status(200).json(orcamento);
        } catch (error) {
            return responderErro(res, error, "buscar orçamento");
        }
    },

    // POST /orcamento/:id/cancelar
    async cancelar(req, res) {
        try {
            const resultado = await orcamentoService.cancelar(req.user.userId, req.params.id);
            return res.status(200).json(resultado);
        } catch (error) {
            return responderErro(res, error, "cancelar orçamento");
        }
    },

    // POST /orcamento/propostas/:propostaId/aceitar
    async aceitarProposta(req, res) {
        try {
            const agendamento = await orcamentoService.aceitarProposta(
                req.user.userId,
                req.params.propostaId
            );
            return res.status(201).json({
                message: "Proposta aceita e agendamento criado",
                agendamento
            });
        } catch (error) {
            return responderErro(res, error, "aceitar proposta");
        }
    },

    // ---------- PRESTADOR ----------

    // GET /orcamento/abertos
    async listarAbertos(req, res) {
        try {
            const orcamentos = await orcamentoService.listarAbertos(req.user.userId);
            return res.status(200).json(orcamentos);
        } catch (error) {
            return responderErro(res, error, "listar orçamentos abertos");
        }
    },

    // POST /orcamento/:id/propostas   body: { servicoId, valor, data, horario, mensagem? }
    async enviarProposta(req, res) {
        try {
            const { servicoId, valor, data, horario, mensagem } = req.body;

            if (!servicoId || !valor || !data || !horario) {
                return res.status(400).json({
                    erro: "servicoId, valor, data e horario são obrigatórios"
                });
            }

            const proposta = await orcamentoService.enviarProposta(
                req.user.userId,
                req.params.id,
                { servicoId, valor, data, horario, mensagem }
            );
            return res.status(201).json(proposta);
        } catch (error) {
            return responderErro(res, error, "enviar proposta");
        }
    },

    // GET /orcamento/minhas-propostas
    async minhasPropostas(req, res) {
        try {
            const propostas = await orcamentoService.minhasPropostas(req.user.userId);
            return res.status(200).json(propostas);
        } catch (error) {
            return responderErro(res, error, "listar propostas do prestador");
        }
    }
};

export default orcamentoController;