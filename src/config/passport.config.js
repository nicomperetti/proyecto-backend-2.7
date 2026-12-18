import passport from 'passport';
import { Strategy as CustomStrategy } from 'passport-custom';
import { registerUser, authenticateUser, getUserById } from '../services/sessions.service.js';
import { verifyToken } from '../utils/jwt.js';

export function configurePassport(){
  passport.use('register',new CustomStrategy(async (req,done)=>{try{const user=await registerUser(req.body);return done(null,user);}catch(err){return done(err);}}));
  passport.use('login',new CustomStrategy(async (req,done)=>{try{const user=await authenticateUser(req.body);return done(null,user||false);}catch(err){return done(err);}}));
  passport.use('current',new CustomStrategy(async (req,done)=>{try{const token=req.cookies?.currentUser;if(!token)return done(null,false);const payload=verifyToken(token);const user=await getUserById(payload.id);if(!user)return done(null,false);return done(null,{id:user.id,email:user.email,role:user.role});}catch{return done(null,false);}}));
  return passport;
}
