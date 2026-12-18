import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, immutable: true },
  status: { type: String, enum: ['confirmed', 'pending', 'cancelled'], default: 'confirmed', required: true },
  quantity: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'quantity debe ser un número entero' } },
  reservationCode: { type: String, required: true, unique: true, index: true },
  // Clave técnica única para impedir duplicados activos incluso ante requests simultáneos.
  activeEnrollmentKey: { type: String, unique: true, sparse: true, select: false },
  cancelledAt: { type: Date, default: null }
}, { timestamps: { createdAt: true, updatedAt: false } });

ticketSchema.index({ user: 1, event: 1, status: 1 });
ticketSchema.index({ event: 1, status: 1 });

export default mongoose.model('Ticket', ticketSchema);
