import servicoService from "../service/servicoService.js";

class ServicoController {

    async create(req, res) {

        try {

            const { titulo, descricao, preco, categoria } = req.body;
            const userId = req.user.userId;
            const prestadorId = req.user.prestadorId;

            const servico = await servicoService.create({
                titulo,
                descricao,
                preco: Number(preco),
                categoria,
                imagem: req.file ? req.file.path : null,
                prestadorId: Number(prestadorId)
            },userId);

            return res.status(201).json(servico);
        } catch (error) {
            console.error(error);
            return res.status(500).json({
                mensagem: "Erro ao criar serviço"
            });
        }
    }

    async findAll(req, res) {
        try {
            const servicos = await servicoService.findAll();
            return res.status(200).json(servicos);
        } catch (error) {
            console.error(error);
            return res.status(500).json({
                mensagem: "Erro ao buscar serviços"
            });
        }

    }

    async search(req, res) {

        try {
            const { titulo, categoria } = req.query;
            const servicos = await servicoService.search({
                titulo,
                categoria
            });
            return res.status(200).json(servicos);
        } catch (error) {
            console.error(error);
            return res.status(500).json({
                mensagem: "Erro ao pesquisar serviços"
            });
        }

    }

    async findByPrestador(req, res) {

        try {
            const { prestadorId } = req.params;
            const servicos = await servicoService.findByPrestador(
                prestadorId
            );
            return res.status(200).json(servicos);
        } catch (error) {
            console.error(error);
            return res.status(500).json({
                mensagem: "Erro ao buscar serviços do prestador"
            });
        }

    }

    async findById(req, res) {

        try {
            const { id } = req.params;
            const servico = await servicoService.findById(id);

            if (!servico) {
                return res.status(404).json({
                    mensagem: "Serviço não encontrado"
                });
            }
            return res.status(200).json(servico);

        } catch (error) {
            console.error(error);
            return res.status(500).json({
                mensagem: "Erro ao buscar serviço"
            });
        }
    }
}

export default new ServicoController();