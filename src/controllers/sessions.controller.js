import { signToken } from '../utils/jwt.js';
import { getAllUsers } from '../services/sessions.service.js';

const sanitize=u=>({id:u.id,first_name:u.first_name,last_name:u.last_name,email:u.email,role:u.role});
export function register(req,res){return res.status(201).json({status:'success',payload:sanitize(req.user)});}
export function login(req,res){const {id,email,role}=req.user;const token=signToken({id,email,role});res.cookie('currentUser',token,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:3600000});return res.json({status:'success',message:'Login correcto'});}
export function current(req,res){return res.json({status:'success',payload:{id:req.user.id,email:req.user.email,role:req.user.role}});}
export function logout(req,res){res.clearCookie('currentUser',{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'});return res.json({status:'success',message:'Sesión cerrada'});}
export async function users(req,res){const list=await getAllUsers();return res.json({status:'success',payload:list.map(sanitize)});}
