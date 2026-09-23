import prisma from "../database/prismaClient.js"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import userService from "../service/userService.js";

export const register = async (req, res) => {
    try {
        const { nome, email, senha, role } = req.body

        const userExist = await prisma.user.findUnique({
            where: { email }
        })

        if (userExist) {
            return res.status(400).json({
                erro: "Email já cadastrado"
            })
        }

        const senhaHash = await bcrypt.hash(senha, 10)

        const user = await userService.createUser({
            nome,email,senha:senhaHash,role
        })
        res.status(201).json(user)

    } catch (error) {
        console.log(error)
        res.status(500).json(error)
    }
}

export async function login(req, res) {
    const { email, senha } = req.body;

    const user = await userService.findByEmail(email);

    if (!user) {
        return res.status(401).json({
            error: "Email inválido"
        });
    }

    const passwordMatch = await bcrypt.compare(
        senha, user.senha
    );

    if (!passwordMatch) {
        return res.status(401).json({
            error: "Senha inválida"
        });
    }

    const token = jwt.sign(
        { userId: user.id },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );

    // Remove a senha antes de devolver o usuário no login
    const { senha: _, ...userSemSenha } = user;

    res.json({
        token,
        user: userSemSenha
    });
}

export const me = async (req, res) => {
  try {
    const userId = req.user.userId;
    console.log("User id service:", userId)
    const usuario = await userService.findByUserId(userId);

    if (!usuario) {
      return res.status(404).json({ erro: "Usuário não encontrado" });
    }

    const { senha, ...usuarioSemSenha } = usuario;

    return res.status(200).json(usuarioSemSenha);
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: "Erro ao buscar dados do usuário" });
  }
};