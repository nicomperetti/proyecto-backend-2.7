import mongoose from 'mongoose';
import Event from '../models/Event.js';

const SORT_FIELDS = new Set(['date', 'title', 'price', 'createdAt', 'category']);

export const createEvent = data => Event.create(data);

export async function findMany(filters, { page, limit, sort }) {
  const query = Event.find(filters)
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('organizer', 'first_name last_name email');

  const [data, total] = await Promise.all([
    query.lean(),
    Event.countDocuments(filters)
  ]);

  return { data, total };
}

export const findById = id => {
  if (!mongoose.isValidObjectId(id)) return null;
  return Event.findById(id).populate('organizer', 'first_name last_name email');
};

export const updateById = (id, data) => Event.findByIdAndUpdate(
  id,
  { $set: data },
  { new: true, runValidators: true }
).populate('organizer', 'first_name last_name email');

// Reserva cupos con una actualización atómica para evitar sobreventa ante requests simultáneos.
export const reserveCapacity = (id, quantity) => Event.findOneAndUpdate(
  { _id: id, status: 'published', $expr: { $gte: [{ $subtract: ['$capacity', '$reservedSeats'] }, quantity] } },
  { $inc: { reservedSeats: quantity } },
  { new: true }
);

export const releaseCapacity = (id, quantity) => Event.findByIdAndUpdate(
  id,
  [{ $set: { reservedSeats: { $max: [0, { $subtract: ['$reservedSeats', quantity] }] } } }],
  { new: true }
);
