import mongoose from 'mongoose';
import { eventRepository } from '../repositories/events.repository.js';
import { AppError } from '../utils/app-error.js';

const ALLOWED_STATUSES = ['draft', 'published', 'cancelled', 'finished'];
const REQUIRED_FIELDS = ['title', 'description', 'category', 'date', 'location', 'capacity', 'price'];

function validateObjectId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'ID de evento inválido');
}

function validateRequiredFields(data) {
  for (const field of ['title', 'description', 'category', 'date', 'location', 'capacity']) {
    if (data[field] === undefined || data[field] === null || String(data[field]).trim() === '') {
      throw new AppError(400, `El campo ${field} es obligatorio`);
    }
  }
  if (data.price === undefined || data.price === null || data.price === '') {
    throw new AppError(400, 'El campo price es obligatorio');
  }
}

function validateDate(value, { mustBeFuture = false } = {}) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new AppError(400, 'La fecha del evento no es válida');
  if (mustBeFuture && date <= new Date()) throw new AppError(400, 'No se pueden crear eventos con fecha pasada');
  return date;
}

function validateNumbers(data) {
  const capacity = Number(data.capacity);
  const price = Number(data.price);
  if (!Number.isFinite(capacity) || capacity <= 0) throw new AppError(400, 'capacity debe ser mayor que 0');
  if (!Number.isFinite(price) || price < 0) throw new AppError(400, 'price no puede ser negativo');
  return { capacity, price };
}

function validateStatus(status) {
  if (!ALLOWED_STATUSES.includes(status)) {
    throw new AppError(400, `status debe ser uno de: ${ALLOWED_STATUSES.join(', ')}`);
  }
}

function sanitizeEventInput(body) {
  // organizer se omite deliberadamente: siempre se obtiene de req.user.
  const allowed = ['title', 'description', 'category', 'date', 'location', 'capacity', 'price', 'status'];
  return Object.fromEntries(allowed.filter(key => body[key] !== undefined).map(key => [key, body[key]]));
}

export async function createEvent(body, user) {
  const input = sanitizeEventInput(body);
  validateRequiredFields(input);
  const date = validateDate(input.date, { mustBeFuture: true });
  const { capacity, price } = validateNumbers(input);
  const status = input.status ?? 'draft';
  validateStatus(status);

  return eventRepository.create({
    title: String(input.title).trim(),
    description: String(input.description).trim(),
    category: String(input.category).trim(),
    date,
    location: String(input.location).trim(),
    capacity,
    price,
    status,
    organizer: user.id
  });
}

export async function listEvents(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  const filters = { status: 'published' };

  // El listado público solo expone eventos publicados. El filtro status se
  // acepta, pero no permite ampliar la visibilidad a borradores/cancelados.
  if (query.status && query.status !== 'published') filters.status = '__no_public_match__';
  if (query.category) filters.category = new RegExp(escapeRegex(query.category), 'i');
  if (query.location) filters.location = new RegExp(escapeRegex(query.location), 'i');

  if (query.dateFrom || query.dateTo) {
    filters.date = {};
    if (query.dateFrom) {
      const from = validateDate(query.dateFrom);
      filters.date.$gte = from;
    }
    if (query.dateTo) {
      const to = validateDate(query.dateTo);
      filters.date.$lte = to;
    }
    if (filters.date.$gte && filters.date.$lte && filters.date.$gte > filters.date.$lte) {
      throw new AppError(400, 'dateFrom no puede ser posterior a dateTo');
    }
  }

  const sortParam = String(query.sort || 'date');
  const descending = sortParam.startsWith('-');
  const sortField = descending ? sortParam.slice(1) : sortParam;
  if (!['date', 'title', 'price', 'createdAt', 'category'].includes(sortField)) {
    throw new AppError(400, 'Ordenamiento inválido. Usá date, title, price, createdAt o category');
  }
  const sort = { [sortField]: descending ? -1 : 1 };

  const { data, total } = await eventRepository.findMany(filters, { page, limit, sort });
  return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
}

function assertCanManage(event, user) {
  const ownerId = event.organizer?._id?.toString?.() ?? event.organizer?.toString?.();
  if (user.role !== 'admin' && ownerId !== String(user.id)) {
    throw new AppError(403, 'No tenés permisos para modificar este evento');
  }
  if (event.status === 'cancelled') {
    throw new AppError(400, 'No se puede modificar un evento cancelado');
  }
}

async function getManageableEvent(id, user) {
  validateObjectId(id);
  const event = await eventRepository.findById(id);
  if (!event) throw new AppError(404, 'Evento no encontrado');
  assertCanManage(event, user);
  return event;
}

export async function getEventById(id) {
  validateObjectId(id);
  const event = await eventRepository.findById(id);
  if (!event || event.status !== 'published') throw new AppError(404, 'Evento no encontrado');
  return event;
}

export async function updateEvent(id, body, user) {
  const event = await getManageableEvent(id, user);
  const input = sanitizeEventInput(body);
  delete input.status; // Los cambios de estado se realizan por PATCH /:id/status.

  if (Object.keys(input).length === 0) throw new AppError(400, 'No hay campos para actualizar');
  if (input.date !== undefined) input.date = validateDate(input.date);
  if (input.capacity !== undefined) {
    const capacity = Number(input.capacity);
    if (!Number.isFinite(capacity) || capacity <= 0) throw new AppError(400, 'capacity debe ser mayor que 0');
    input.capacity = capacity;
  }
  if (input.price !== undefined) {
    const price = Number(input.price);
    if (!Number.isFinite(price) || price < 0) throw new AppError(400, 'price no puede ser negativo');
    input.price = price;
  }
  for (const field of ['title', 'description', 'category', 'location']) {
    if (input[field] !== undefined && !String(input[field]).trim()) {
      throw new AppError(400, `El campo ${field} no puede estar vacío`);
    }
    if (input[field] !== undefined) input[field] = String(input[field]).trim();
  }

  // Si el evento está publicado, no se permite dejarlo con fecha pasada.
  const resultingDate = input.date ?? event.date;
  if (event.status === 'published' && resultingDate <= new Date()) {
    throw new AppError(400, 'No se puede mantener publicado un evento con fecha pasada');
  }

  return eventRepository.update(id, input);
}

export async function updateEventStatus(id, status, user) {
  const event = await getManageableEvent(id, user);
  validateStatus(status);
  if (status === 'published') {
    if (event.status === 'finished') throw new AppError(400, 'No se puede publicar un evento finalizado');
    if (event.date <= new Date()) throw new AppError(400, 'No se puede publicar un evento con fecha pasada');
  }
  return eventRepository.update(id, { status });
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
