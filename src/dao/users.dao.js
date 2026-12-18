import User from '../models/User.js';
export const findByEmail = (email,includePassword=false) => includePassword ? User.findOne({email}).select('+password') : User.findOne({email});
export const findById = id => User.findById(id);
export const createUser = data => User.create(data);
export const findAll = () => User.find().select('-password');
