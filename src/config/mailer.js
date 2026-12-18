import nodemailer from 'nodemailer';
import { env } from './env.config.js';

const mailConfigured = Boolean(env.mailHost && env.mailUser && env.mailPass && env.mailFrom);
const transporter = mailConfigured ? nodemailer.createTransport({
  host: env.mailHost,
  port: env.mailPort,
  secure: env.mailPort === 465,
  auth: { user: env.mailUser, pass: env.mailPass }
}) : null;

export async function sendTicketConfirmation({ to, ticket, event }) {
  if (!transporter) {
    console.warn('Email no enviado: configurá MAIL_HOST, MAIL_USER, MAIL_PASS y MAIL_FROM en .env');
    return { sent: false, reason: 'mail_not_configured' };
  }
  await transporter.sendMail({
    from: env.mailFrom,
    to,
    subject: `Inscripción confirmada: ${event.title}`,
    text: `Tu inscripción fue confirmada.

Evento: ${event.title}
Fecha: ${new Date(event.date).toLocaleString('es-AR')}
Lugar: ${event.location}
Cantidad: ${ticket.quantity}
Código de reserva: ${ticket.reservationCode}

Conservá este código para tu referencia.`
  });
  return { sent: true };
}
