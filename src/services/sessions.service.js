import { userRepository } from '../repositories/users.repository.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { AppError } from '../utils/app-error.js';

const normalizeEmail = email => String(email || '').trim().toLowerCase();

export async function registerUser(body){
  const {first_name,last_name,password}=body;
  const email=normalizeEmail(body.email);
  if(!first_name || !last_name || !email || !password) throw new AppError(400,'Todos los campos son obligatorios');
  if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) throw new AppError(400,'Email inválido');
  if(String(password).length<8) throw new AppError(400,'La contraseña debe tener al menos 8 caracteres');
  if(await userRepository.findByEmail(email)) throw new AppError(409,'El email ya está registrado');
  const passwordHash=await hashPassword(password);
  return userRepository.create({first_name,last_name,email,password:passwordHash,role:'user'});
}

export async function authenticateUser(body){
  const email=normalizeEmail(body.email);
  if(!email || !body.password) return null;
  const user=await userRepository.findByEmail(email,true);
  if(!user || !(await comparePassword(body.password,user.password))) return null;
  return user;
}
export const getUserById=id=>userRepository.findById(id);
export const getAllUsers=()=>userRepository.findAll();
