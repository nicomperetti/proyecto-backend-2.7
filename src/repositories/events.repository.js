import * as dao from '../dao/events.dao.js';

export const eventRepository = {
  create: dao.createEvent,
  findMany: dao.findMany,
  findById: dao.findById,
  update: dao.updateById,
  reserveCapacity: dao.reserveCapacity,
  releaseCapacity: dao.releaseCapacity
};
