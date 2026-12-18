import * as service from '../services/events.service.js';

export async function createEvent(req, res, next) {
  try {
    const event = await service.createEvent(req.body, req.user);
    return res.status(201).json({
      status: 'success',
      payload: { id: event.id, title: event.title, organizer: event.organizer.toString(), status: event.status }
    });
  } catch (error) { next(error); }
}

export async function listEvents(req, res, next) {
  try {
    const result = await service.listEvents(req.query);
    return res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function getEvent(req, res, next) {
  try {
    const event = await service.getEventById(req.params.id);
    return res.json({ status: 'success', payload: event });
  } catch (error) { next(error); }
}

export async function updateEvent(req, res, next) {
  try {
    const event = await service.updateEvent(req.params.id, req.body, req.user);
    return res.json({ status: 'success', payload: event });
  } catch (error) { next(error); }
}

export async function updateEventStatus(req, res, next) {
  try {
    const event = await service.updateEventStatus(req.params.id, req.body.status, req.user);
    return res.json({ status: 'success', payload: event });
  } catch (error) { next(error); }
}
