const { JwtService } = require('@nestjs/jwt');
const { randomUUID } = require('node:crypto');
require('node:process').loadEnvFile('.env');
if(process.env.NODE_ENV !== 'development' || !process.env.JWT_SECRET) throw Error('Solo entorno local de desarrollo');
const rol=process.argv[2] || 'ADMIN';
if(!['ADMIN','ORGANIZADOR','CLIENTE'].includes(rol)) throw Error('Rol invalido');
console.log(new JwtService({secret:process.env.JWT_SECRET}).sign({sub:process.argv[3] || randomUUID(),rol},{expiresIn:'1h',algorithm:'HS256'}));
