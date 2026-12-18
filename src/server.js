import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.config.js';
try{await connectDB();app.listen(env.port,()=>console.log(`Servidor activo en http://localhost:${env.port}`));}catch(error){console.error('No se pudo conectar a MongoDB:',error.message);process.exit(1);}
