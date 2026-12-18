import * as dao from '../dao/tickets.dao.js';

export const ticketRepository = {
  create: dao.createTicket,
  findActiveByUserAndEvent: dao.findActiveByUserAndEvent,
  countActiveForEvent: dao.countActiveForEvent,
  findByUser: dao.findByUser,
  findByEvent: dao.findByEvent,
  findById: dao.findById,
  update: dao.updateById,
  cancelIfActive: dao.cancelIfActive
};
