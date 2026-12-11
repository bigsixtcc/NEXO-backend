import crypto from "crypto";
import bcrypt from "bcrypt"; // se você usa bcryptjs, troque aqui
import prisma from "../database/prismaClient.js";
// Ajuste o caminho para onde está o arquivo com o enviarEmail
import { enviarEmail } from "../config/mailer.js";

const PIN_VALIDADE_MIN = 15;
const MAX_TENTATIVAS = 5;

const recuperacaoSenhaService = {
  // Passo 1: gera o PIN e envia por e-mail
  async solicitar(email) {
    const user = await prisma.user.findUnique({ where: { email } });

    // Se o e-mail não existe, não faz nada (o controller responde igual)
    if (!user) return;

    // PIN de 6 dígitos seguro, com zeros à esquerda
    const pin = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");

    // Guarda só o hash do PIN
    const resetPinHash = await bcrypt.hash(pin, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetPinHash,
        resetPinExpira: new Date(Date.now() + PIN_VALIDADE_MIN * 60 * 1000),
        resetTentativas: 0,
      },
    });

    // CORREÇÃO: o parâmetro do corpo é "html" (era "texto")
    await enviarEmail({
      para: user.email,
      assunto: "Nexo - Recuperação de senha",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
          <h2 style="color: #1e3a5f;">Recuperação de senha</h2>
          <p>Use o código abaixo para redefinir sua senha:</p>
          <p style="font-size: 32px; font-weight: bold; letter-spacing: 6px;">${pin}</p>
          <p>Ele expira em ${PIN_VALIDADE_MIN} minutos.</p>
          <p style="color: #888; font-size: 12px;">
            Se você não pediu isso, ignore este e-mail.
          </p>
        </div>
      `,
    });
  },

  // Passo 2: valida o PIN e troca a senha
  async redefinir(email, pin, novaSenha) {
    // Mensagem única para qualquer falha, para não vazar informação
    const erroGenerico = new Error("Código inválido ou expirado.");

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.resetPinHash || !user.resetPinExpira) throw erroGenerico;

    // Expirou ou estourou as tentativas: invalida o PIN
    if (user.resetPinExpira < new Date() || user.resetTentativas >= MAX_TENTATIVAS) {
      await limparPin(user.id);
      throw erroGenerico;
    }

    const pinCorreto = await bcrypt.compare(String(pin), user.resetPinHash);

    if (!pinCorreto) {
      await prisma.user.update({
        where: { id: user.id },
        data: { resetTentativas: { increment: 1 } },
      });
      throw erroGenerico;
    }

    // PIN certo: troca a senha e invalida o PIN (uso único)
    const senhaHash = await bcrypt.hash(novaSenha, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        senha: senhaHash,
        resetPinHash: null,
        resetPinExpira: null,
        resetTentativas: 0,
      },
    });
  },
};

async function limparPin(userId) {
  await prisma.user.update({
    where: { id: userId },
    data: { resetPinHash: null, resetPinExpira: null, resetTentativas: 0 },
  });
}

export default recuperacaoSenhaService;