import servicoService from "../service/servicoService.js";
import cloudinary from "../config/cloudinary.js";

// NOVO: valores aceitos para o tipo de preço (iguais ao enum TipoPreco do schema)
const TIPOS_PRECO = ["FIXO", "POR_HORA", "A_COMBINAR"];

// NOVO: limite da duração estimada (24h em minutos), evita valores absurdos
const DURACAO_MAXIMA_MINUTOS = 1440;

// Remove do Cloudinary arquivos que já subiram mas não serão usados
async function apagarArquivos(arquivos) {
  await Promise.all(
    arquivos.map((f) => cloudinary.uploader.destroy(f.filename).catch(() => {}))
  );
}

class ServicoController {
  async create(req, res) {
    const capa = req.files?.imagem?.[0];
    const slides = req.files?.slides ?? [];
    const todos = [...(capa ? [capa] : []), ...slides];

    try {
      const { titulo, descricao, preco, categoria, tipoPreco, duracaoMinutos } =
        req.body;

      // ALTERADO: sem tipoPreco no corpo, assume FIXO (comportamento antigo)
      const tipo = tipoPreco || "FIXO";

      if (!TIPOS_PRECO.includes(tipo)) {
        await apagarArquivos(todos);
        return res.status(400).json({ mensagem: "Tipo de preço inválido." });
      }

      // ALTERADO: o preço só é obrigatório quando NÃO é "a combinar"
      if (!titulo || !descricao || (tipo !== "A_COMBINAR" && !preco)) {
        await apagarArquivos(todos);
        return res
          .status(400)
          .json({ mensagem: "Preencha título, descrição e preço." });
      }

      // NOVO: "a combinar" é salvo com preço 0 (o campo preco é obrigatório no banco).
      // O front não mostra esse 0: exibe "A combinar".
      const precoNumero = tipo === "A_COMBINAR" ? 0 : Number(preco);

      if (!Number.isFinite(precoNumero) || precoNumero < 0) {
        await apagarArquivos(todos);
        return res.status(400).json({ mensagem: "Preço inválido." });
      }

      // NOVO: duração é opcional. Vazia = null; preenchida precisa ser
      // um número inteiro de minutos entre 1 e 1440.
      let duracao = null;

      if (duracaoMinutos !== undefined && duracaoMinutos !== "") {
        duracao = Number(duracaoMinutos);

        if (
          !Number.isInteger(duracao) ||
          duracao <= 0 ||
          duracao > DURACAO_MAXIMA_MINUTOS
        ) {
          await apagarArquivos(todos);
          return res.status(400).json({
            mensagem: "Duração inválida. Informe os minutos (de 1 a 1440).",
          });
        }
      }

      if (slides.length < 2) {
        await apagarArquivos(todos);
        return res.status(400).json({
          mensagem: "Envie pelo menos 2 imagens para a apresentação.",
        });
      }

      const servico = await servicoService.create(
        {
          titulo,
          descricao,
          preco: precoNumero, // ALTERADO
          categoria,
          tipoPreco: tipo, // NOVO
          duracaoMinutos: duracao, // NOVO
          imagem: (capa ?? slides[0]).path, // sem capa, usa o 1º slide
          slides: slides.map((f) => ({ url: f.path, publicId: f.filename })),
        },
        req.user.userId
      );

      return res.status(201).json(servico);
    } catch (error) {
      console.error(error);
      await apagarArquivos(todos); // falhou no banco: não deixa lixo no Cloudinary
      return res.status(500).json({ mensagem: "Erro ao criar serviço" });
    }
  }

  async findAll(req, res) {
    try {
      const servicos = await servicoService.findAll();
      return res.status(200).json(servicos);
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        mensagem: "Erro ao buscar serviços",
      });
    }
  }

  async search(req, res) {
    try {
      const { titulo, categoria } = req.query;
      const servicos = await servicoService.search({
        titulo,
        categoria,
      });
      return res.status(200).json(servicos);
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        mensagem: "Erro ao pesquisar serviços",
      });
    }
  }

  async findByPrestador(req, res) {
    try {
      const { prestadorId } = req.params;
      const servicos = await servicoService.findByPrestador(prestadorId);
      return res.status(200).json(servicos);
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        mensagem: "Erro ao buscar serviços do prestador",
      });
    }
  }

  async findById(req, res) {
    try {
      const { id } = req.params;
      const servico = await servicoService.findById(id);

      if (!servico) {
        return res.status(404).json({
          mensagem: "Serviço não encontrado",
        });
      }
      return res.status(200).json(servico);
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        mensagem: "Erro ao buscar serviço",
      });
    }
  }
}

export default new ServicoController();