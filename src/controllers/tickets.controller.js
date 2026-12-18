import * as service from '../services/tickets.service.js';

export async function create(req, res, next) {
  try {
    const result = await service.createTicket(req.params.eid, req.body, req.user);
    return res.status(201).json({ status: 'success', payload: result.ticket, notification: result.email });
  } catch (error) { next(error); }
}
export async function mine(req, res, next) {
  try { return res.json({ status: 'success', payload: await service.getMyTickets(req.user) }); }
  catch (error) { next(error); }
}
export async function byEvent(req, res, next) {
  try { return res.json({ status: 'success', payload: await service.getEventTickets(req.params.eid, req.user) }); }
  catch (error) { next(error); }
}
export async function cancel(req, res, next) {
  try { return res.json({ status: 'success', payload: await service.cancelTicket(req.params.tid, req.user) }); }
  catch (error) { next(error); }
}
