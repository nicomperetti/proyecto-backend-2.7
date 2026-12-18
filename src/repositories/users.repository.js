import * as dao from '../dao/users.dao.js';
export const userRepository = {findByEmail:dao.findByEmail,findById:dao.findById,create:dao.createUser,findAll:dao.findAll};
