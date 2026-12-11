import jwt from "jsonwebtoken";
import emailVerificacaoService from "../service/emailVerificacaoService.js";

export async function verificarEmail(req, res) {
  try {
    const { email, pin } = req.body;

    if (!email || !/^\d{6}$/.test(String(pin))) {
      return res.status(400).json({ erro: "Informe o e-mail e um PIN de 6 dígitos" });
    }

    const user = await emailVerificacaoService.verificar(email, String(pin));

    // Quem acertou o PIN provou que controla o e-mail, então já entra logado.
    // IMPORTANTE: use o MESMO payload e expiração do seu login, porque o
    // authMiddleware lê req.user.userId. Copie o jwt.sign do seu controller de login.
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      message: "E-mail verificado com sucesso",
      token,
      user: { id: user.id, nome: user.nome, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error(error);
    return res.status(400).json({ erro: error.message });
  }
}

export async function reenviarPin(req, res) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ erro: "Informe o e-mail" });

    await emailVerificacaoService.reenviar(email);
    // Resposta sempre igual, exista o e-mail ou não
    return res.json({ message: "Se o e-mail estiver cadastrado, enviamos um novo código" });
  } catch (error) {
    console.error(error);
    return res.status(429).json({ erro: error.message }); // ex.: cooldown
  }
}