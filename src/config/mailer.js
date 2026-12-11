import nodemailer from "nodemailer";

// Transporte SMTP (configurado pelo .env)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false, // 587 usa STARTTLS
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function enviarEmail({ para, assunto, html }) {
  await transporter.sendMail({
    from: `"Nexo" <${process.env.SMTP_USER}>`,
    to: para,
    subject: assunto,
    html,
  });
}