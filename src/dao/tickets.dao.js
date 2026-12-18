import mongoose from 'mongoose';
import Ticket from '../models/Ticket.js';

export const createTicket = data => Ticket.create(data);
export const findActiveByUserAndEvent = (userId, eventId) => Ticket.findOne({ user: userId, event: eventId, status: { $in: ['confirmed', 'pending'] } });
export const countActiveForEvent = eventId => Ticket.aggregate([
  { $match: { event: new mongoose.Types.ObjectId(eventId), status: { $in: ['confirmed', 'pending'] } } },
  { $group: { _id: null, occupied: { $sum: '$quantity' } } }
]).then(rows => rows[0]?.occupied ?? 0);
export const findByUser = userId => Ticket.find({ user: userId })
  .sort({ createdAt: -1 })
  .populate('event', 'title date location');
export const findByEvent = eventId => Ticket.find({ event: eventId })
  .sort({ createdAt: -1 })
  .populate('user', 'first_name last_name email');
export const findById = id => Ticket.findById(id);
export const updateById = (id, data) => {
  const update = { $set: { ...data } };
  if (update.$set.activeEnrollmentKey === null) {
    delete update.$set.activeEnrollmentKey;
    update.$unset = { activeEnrollmentKey: 1 };
  }
  return Ticket.findByIdAndUpdate(id, update, { new: true, runValidators: true });
};

export const cancelIfActive = id => Ticket.findOneAndUpdate(
  { _id: id, status: { $in: ['confirmed', 'pending'] } },
  { $set: { status: 'cancelled', cancelledAt: new Date() }, $unset: { activeEnrollmentKey: 1 } },
  { new: true }
);
