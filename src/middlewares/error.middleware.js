export function errorMiddleware(err,req,res,next){
  if(err?.status)return res.status(err.status).json({status:'error',message:err.message});
  if(err?.code===11000){
    const message = err.keyPattern?.activeEnrollmentKey ? 'Ya tenés una inscripción activa para este evento' : err.keyPattern?.reservationCode ? 'No se pudo generar un código de reserva único; intentá nuevamente' : err.keyPattern?.email ? 'El email ya está registrado' : 'Ya existe un registro con esos datos';
    return res.status(409).json({status:'error',message});
  }
  console.error(err);
  res.status(500).json({status:'error',message:'Error interno del servidor'});
}
