import empresaService from "../service/empresaService.js"

export const createEmpresa = async (req, res) => {
    try {
        const { razaoSocial, nomeFantasia, cnpj, telefone, endereco } = req.body

        if (!razaoSocial || !nomeFantasia || !cnpj || !telefone || !endereco) {
            return res.status(400).json({ erro: "Preencha todos os campos obrigatórios" })
        }

        const cnpjLimpo = String(cnpj).replace(/\D/g, "")
        const telefoneLimpo = String(telefone).replace(/\D/g, "")

        if (cnpjLimpo.length !== 14) {
            return res.status(400).json({ erro: "CNPJ inválido" })
        }

        if (telefoneLimpo.length < 10 || telefoneLimpo.length > 11) {
            return res.status(400).json({ erro: "Telefone inválido" })
        }

        // Só quem se cadastrou com role EMPRESA pode ter perfil de empresa
        const ehEmpresa = await empresaService.userEhEmpresa(req.user.userId)

        if (!ehEmpresa) {
            return res.status(403).json({ erro: "Este usuário não é uma empresa" })
        }

        const empresaExist = await empresaService.findByUserId(req.user.userId)

        if (empresaExist) {
            return res.status(400).json({ erro: "Usuário já possui perfil de empresa" })
        }

        const empresa = await empresaService.create({
            razaoSocial: String(razaoSocial).trim(),
            nomeFantasia: String(nomeFantasia).trim(),
            cnpj: cnpjLimpo,
            telefone: telefoneLimpo,
            endereco: String(endereco).trim(),
            userId: req.user.userId
        })

        res.status(201).json(empresa)

    } catch (error) {
        if (error.code === "P2002") {
            return res.status(400).json({ erro: "Já existe uma empresa cadastrada com esse CNPJ" })
        }

        console.log(error)
        res.status(500).json({ erro: "Erro interno ao criar empresa" })
    }
}

export const me = async (req, res) => {
    try {
        const empresa = await empresaService.findByUserId(req.user.userId)

        if (!empresa) {
            return res.status(404).json({ erro: "Empresa não encontrada" })
        }
        return res.json(empresa)

    } catch (error) {
        console.error(error)
        res.status(500).json({ erro: "Erro interno ao buscar empresa" })
    }
}

export const update = async (req, res) => {
    try {
        const userId = req.user.userId
        const empresa = await empresaService.findByUserId(userId)

        if (!empresa) {
            return res.status(404).json({ erro: "Empresa não encontrada" })
        }

        const { razaoSocial, nomeFantasia, telefone, endereco } = req.body || {}

        // Campos de texto enviados não podem ficar vazios
        for (const [campo, valor] of Object.entries({ razaoSocial, nomeFantasia, endereco })) {
            if (valor !== undefined && !String(valor).trim()) {
                return res.status(400).json({ erro: `O campo ${campo} não pode ficar vazio` })
            }
        }

        let telefoneLimpo
        if (telefone !== undefined) {
            telefoneLimpo = String(telefone).replace(/\D/g, "")
            if (telefoneLimpo.length < 10 || telefoneLimpo.length > 11) {
                return res.status(400).json({ erro: "Telefone inválido" })
            }
        }

        const novaEmpresa = await empresaService.update(userId, {
            razaoSocial: razaoSocial !== undefined ? String(razaoSocial).trim() : undefined,
            nomeFantasia: nomeFantasia !== undefined ? String(nomeFantasia).trim() : undefined,
            telefone: telefoneLimpo,
            endereco: endereco !== undefined ? String(endereco).trim() : undefined
        })

        return res.status(200).json(novaEmpresa)

    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "Erro ao atualizar perfil da empresa" })
    }
}