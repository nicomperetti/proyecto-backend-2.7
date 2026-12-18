import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT || 8080),
  mongoUrl: process.env.MONGO_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  nodeEnv: process.env.NODE_ENV || 'development',
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS || 10),
  mailHost: process.env.MAIL_HOST,
  mailPort: Number(process.env.MAIL_PORT || 587),
  mailUser: process.env.MAIL_USER,
  mailPass: process.env.MAIL_PASS,
  mailFrom: process.env.MAIL_FROM
};

if (!env.mongoUrl) throw new Error('MONGO_URL no está configurado');
if (!env.jwtSecret) throw new Error('JWT_SECRET no está configurado');
