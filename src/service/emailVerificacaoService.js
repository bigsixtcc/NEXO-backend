import crypto from "crypto";
import prisma from "../database/prismaClient.js"; // ajuste se o seu export for nomeado
import { enviarEmail } from "../config/mailer.js";

const VALIDADE_MIN = 10;        // PIN vale 10 minutos
const MAX_TENTATIVAS = 5;       // erros permitidos por PIN
const INTERVALO_REENVIO_S = 60; // espera mínima entre envios

// Gera PIN de 6 dígitos com gerador criptograficamente seguro
// (nunca use Math.random para isso). padStart mantém zeros à esquerda: "004821"
function gerarPin() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

// HMAC com segredo do servidor: como o PIN tem só 1 milhão de combinações,
// um hash simples vazado seria quebrado na hora. Com o segredo, não.
function hashPin(pin) {
  return crypto
    .createHmac("sha256", process.env.PIN_SECRET)
    .update(pin)
    .digest("hex");
}

const emailVerificacaoService = {
  // Gera, salva (hash) e envia o PIN. Use no cadastro e no reenvio.
  async enviarPin(userId) {
    const user = await prisma.user.findUnique({ where: { id: Number(userId) } });
    if (!user) throw new Error("Usuário não encontrado");
    if (user.emailVerificado) throw new Error("E-mail já verificado");

    // Impede spam de reenvio
    if (user.pinEnviadoEm) {
      const segundos = (Date.now() - user.pinEnviadoEm.getTime()) / 1000;
      if (segundos < INTERVALO_REENVIO_S) {
        throw new Error(
          `Aguarde ${Math.ceil(INTERVALO_REENVIO_S - segundos)}s para pedir um novo código`
        );
      }
    }

    const pin = gerarPin();

    // Salva ANTES de enviar. Um novo PIN invalida o anterior e zera as tentativas.
    await prisma.user.update({
      where: { id: user.id },
      data: {
        pinHash: hashPin(pin),
        pinExpira: new Date(Date.now() + VALIDADE_MIN * 60 * 1000),
        pinTentativas: 0,
        pinEnviadoEm: new Date(),
      },
    });

    await enviarEmail({
      para: user.email,
      assunto: "Seu código de verificação - Nexo",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:420px;margin:auto">
          <h2>Olá, ${user.nome}!</h2>
          <p>Seu código de verificação é:</p>
          <p style="font-size:32px;letter-spacing:8px;font-weight:bold">${pin}</p>
          <p>Ele expira em ${VALIDADE_MIN} minutos. Se não foi você, ignore este e-mail.</p>
        </div>`,
    });
  },

  // Confere o PIN digitado
  async verificar(email, pin) {
    // Mensagem genérica para não revelar se o e-mail existe
    const erroGenerico = new Error("Código inválido ou expirado");

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.pinHash || !user.pinExpira) throw erroGenerico;
    if (user.emailVerificado) return user;

    if (user.pinExpira < new Date()) {
      throw new Error("Código expirado. Solicite um novo.");
    }

    if (user.pinTentativas >= MAX_TENTATIVAS) {
      throw new Error("Muitas tentativas. Solicite um novo código.");
    }

    // Comparação em tempo constante (evita ataque de timing)
    const informado = Buffer.from(hashPin(pin), "hex");
    const guardado = Buffer.from(user.pinHash, "hex");
    const correto =
      informado.length === guardado.length &&
      crypto.timingSafeEqual(informado, guardado);

    if (!correto) {
      await prisma.user.update({
        where: { id: user.id },
        data: { pinTentativas: { increment: 1 } },
      });
      throw erroGenerico;
    }

    // Sucesso: marca como verificado e limpa os campos do PIN
    return prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificado: true,
        pinHash: null,
        pinExpira: null,
        pinTentativas: 0,
        pinEnviadoEm: null,
      },
    });
  },

  // Reenvio a partir do e-mail (rota pública)
  async reenviar(email) {
    const user = await prisma.user.findUnique({ where: { email } });
    // Se não existe ou já verificou, não faz nada (sem revelar nada ao cliente)
    if (!user || user.emailVerificado) return;
    await this.enviarPin(user.id);
  },
};

export default emailVerificacaoService;