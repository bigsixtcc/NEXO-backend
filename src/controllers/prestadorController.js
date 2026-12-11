import prestadorService from "../service/prestadorService.js"
import cloudinary from "../config/cloudinary.js"

// Apaga uma imagem do Cloudinary pelo public_id (nunca derruba a requisição)
const apagarImagem = async (publicId) => {
    if (!publicId) return
    try {
        await cloudinary.uploader.destroy(publicId)
    } catch (err) {
        console.error("Erro ao remover imagem do Cloudinary:", err)
    }
}

export const createPrestador = async (req, res) => {
    try {
        const { descricao, precoHora, experiencia, cnpj, cep, rua, numero, complemento, bairro, cidade, estado } = req.body

        if (
            !descricao || precoHora == null || experiencia == null ||
            !cnpj || !cep || !rua || !numero || !bairro || !cidade || !estado
        ) {
            return res.status(400).json({ erro: "Preencha todos os campos obrigatórios" })
        }

        const cnpjLimpo = String(cnpj).replace(/\D/g, "")
        const cepLimpo = String(cep).replace(/\D/g, "")
        const uf = String(estado).trim().toUpperCase()

        if (cepLimpo.length !== 8) {
            return res.status(400).json({ erro: "CEP inválido" })
        }

        if (uf.length !== 2) {
            return res.status(400).json({ erro: "Estado deve ser a sigla da UF (ex: SP)" })
        }

        const prestadorExist = await prestadorService.findByUserId(req.user.userId)

        if (prestadorExist) {
            return res.status(400).json({ erro: "Usuário já possui perfil prestador" })
        }

        // Sem imagem aqui: ela é enviada depois, em "Editar perfil"
        const prestador = await prestadorService.create({
            descricao,
            precoHora: Number(precoHora),
            experiencia: Number(experiencia),
            cnpj: cnpjLimpo,
            cep: cepLimpo,
            rua,
            numero: String(numero),
            complemento: complemento || null,
            bairro,
            cidade,
            estado: uf,
            userId: req.user.userId
        })

        res.status(201).json(prestador)

    } catch (error) {
        if (error.code === "P2002") {
            return res.status(400).json({ erro: "Já existe um prestador cadastrado com esse CNPJ" })
        }

        console.log(error)
        res.status(500).json({ erro: "Erro interno ao criar prestador" })
    }
}

export const me = async (req, res) => {
    try {
        const prestador = await prestadorService.findByUserId(req.user.userId)

        if (!prestador) {
            return res.status(404).json({ erro: "Prestador não encontrado" })
        }
        return res.json(prestador)

    } catch (error) {
        console.error(error)
        res.status(500).json({ erro: "Erro interno ao buscar prestador" })
    }
}

export const update = async (req, res) => {
    // public_id da foto recém-enviada (para limpar se algo der errado)
    const novoPublicId = req.file ? req.file.filename : null

    try {
        const userId = req.user.userId
        const prestador = await prestadorService.findByUserId(userId)

        if (!prestador) {
            await apagarImagem(novoPublicId)
            return res.status(404).json({ erro: "Prestador não encontrado" })
        }

        // Com multipart/form-data tudo chega como string
        const { descricao, precoHora, experiencia } = req.body || {}

        const precoNumero = precoHora !== undefined ? Number(precoHora) : undefined
        const experienciaNumero = experiencia !== undefined ? Number(experiencia) : undefined

        if (
            (precoNumero !== undefined && (isNaN(precoNumero) || precoNumero < 0)) ||
            (experienciaNumero !== undefined && (isNaN(experienciaNumero) || experienciaNumero < 0))
        ) {
            await apagarImagem(novoPublicId)
            return res.status(400).json({ erro: "Preço ou experiência inválidos" })
        }

        if (descricao !== undefined && !String(descricao).trim()) {
            await apagarImagem(novoPublicId)
            return res.status(400).json({ erro: "A descrição não pode ficar vazia" })
        }

        const novoPrestador = await prestadorService.update(userId, {
            descricao,
            precoHora: precoNumero,
            experiencia: experienciaNumero,
            imagem: req.file
                ? { url: req.file.path, publicId: req.file.filename }
                : undefined
        })

        // Só apaga a foto antiga depois que o banco salvou a nova
        if (req.file && prestador.imagemPublicId) {
            await apagarImagem(prestador.imagemPublicId)
        }

        return res.status(200).json(novoPrestador)

    } catch (error) {
        await apagarImagem(novoPublicId)
        console.error(error)
        return res.status(500).json({ message: "Erro ao atualizar perfil de prestador" })
    }
}