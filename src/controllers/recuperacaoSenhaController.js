import recuperacaoSenhaService from "../service/recuperacaoSenhaService.js";

export const esqueciSenha = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ erro: "Informe o e-mail." });

    await recuperacaoSenhaService.solicitar(email);

    // Sempre a mesma resposta, exista o e-mail ou não
    return res.json({
      message: "Se o e-mail estiver cadastrado, enviaremos um código de recuperação.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ erro: "Erro ao solicitar recuperação de senha." });
  }
};

export const redefinirSenha = async (req, res) => {
  try {
    const { email, pin, novaSenha } = req.body;

    if (!email || !pin || !novaSenha) {
      return res.status(400).json({ erro: "Preencha todos os campos." });
    }
    if (novaSenha.length < 6) {
      return res.status(400).json({ erro: "A senha deve ter pelo menos 6 caracteres." });
    }

    await recuperacaoSenhaService.redefinir(email, pin, novaSenha);
    return res.json({ message: "Senha alterada com sucesso." });
  } catch (error) {
    // Erros do service (PIN inválido/expirado) vêm com mensagem pronta
    if (error.message === "Código inválido ou expirado.") {
      return res.status(400).json({ erro: error.message });
    }
    console.error(error);
    return res.status(500).json({ erro: "Erro ao redefinir a senha." });
  }
};