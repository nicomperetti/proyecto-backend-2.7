import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';
import { ticketRepository } from '../repositories/tickets.repository.js';
import { eventRepository } from '../repositories/events.repository.js';
import { userRepository } from '../repositories/users.repository.js';
import { sendTicketConfirmation } from '../config/mailer.js';
import { AppError } from '../utils/app-error.js';

const ACTIVE_STATUSES = ['confirmed', 'pending'];
function validateId(id, label) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, `${label} inválido`);
}
function userId(user) { return String(user.id ?? user._id); }
function eventOwnerId(event) { return String(event.organizer?._id ?? event.organizer); }

export async function createTicket(eventId, body, user) {
  validateId(eventId, 'ID de evento');
  const event = await eventRepository.findById(eventId);
  if (!event) throw new AppError(404, 'Evento no encontrado');
  if (event.status !== 'published') throw new AppError(400, 'Solo podés inscribirte a eventos publicados; el evento está cancelado, finalizado o no disponible');
  if (new Date(event.date) <= new Date()) throw new AppError(400, 'No podés inscribirte a un evento que ya comenzó o finalizó');

  const quantity = body?.quantity === undefined ? 1 : Number(body.quantity);
  if (!Number.isInteger(quantity) || quantity <= 0) throw new AppError(400, 'quantity debe ser un número entero mayor que 0');

  const uid = userId(user);
  const existing = await ticketRepository.findActiveByUserAndEvent(uid, eventId);
  if (existing) throw new AppError(409, 'Ya tenés una inscripción activa para este evento');

  const reservedEvent = await eventRepository.reserveCapacity(eventId, quantity);
  if (!reservedEvent) {
    const latest = await eventRepository.findById(eventId);
    const available = latest ? Math.max(0, Number(latest.capacity) - Number(latest.reservedSeats || 0)) : 0;
    throw new AppError(409, `No hay cupos suficientes. Disponibles: ${available}; solicitados: ${quantity}`);
  }

  let ticket;
  try {
    ticket = await ticketRepository.create({
      user: uid,
      event: eventId,
      status: 'confirmed',
      quantity,
      reservationCode: `EVT-${randomBytes(6).toString('hex').toUpperCase()}`,
      activeEnrollmentKey: `${uid}:${eventId}`
    });
  } catch (error) {
    await eventRepository.releaseCapacity(eventId, quantity);
    throw error;
  }

  // La inscripción queda confirmada aunque el SMTP esté temporalmente caído;
  // la respuesta informa si el aviso pudo enviarse para evitar duplicar reservas.
  let email = { sent: false, reason: 'email_failed' };
  try {
    const account = await userRepository.findById(uid);
    email = await sendTicketConfirmation({ to: account?.email, ticket, event });
  } catch (error) {
    console.error('No se pudo enviar el email de confirmación:', error.message);
  }
  return { ticket, email };
}

export async function getMyTickets(user) {
  return ticketRepository.findByUser(userId(user));
}

export async function getEventTickets(eventId, user) {
  validateId(eventId, 'ID de evento');
  const event = await eventRepository.findById(eventId);
  if (!event) throw new AppError(404, 'Evento no encontrado');
  if (user.role !== 'admin' && eventOwnerId(event) !== userId(user)) {
    throw new AppError(403, 'Solo podés consultar las inscripciones de tus propios eventos');
  }
  return ticketRepository.findByEvent(eventId);
}

export async function cancelTicket(ticketId, user) {
  validateId(ticketId, 'ID de ticket');
  const ticket = await ticketRepository.findById(ticketId);
  if (!ticket) throw new AppError(404, 'Ticket no encontrado');
  if (user.role !== 'admin' && String(ticket.user) !== userId(user)) {
    throw new AppError(403, 'No tenés permisos para cancelar este ticket');
  }
  if (ticket.status === 'cancelled') throw new AppError(400, 'El ticket ya está cancelado');
  const cancelled = await ticketRepository.cancelIfActive(ticketId);
  if (!cancelled) throw new AppError(400, 'El ticket ya está cancelado');
  await eventRepository.releaseCapacity(ticket.event, ticket.quantity);
  return cancelled;
}
