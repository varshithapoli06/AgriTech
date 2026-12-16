import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {User} from './models.js';
try{
 const {MONGO_URI,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env;
 if(!MONGO_URI||!ADMIN_EMAIL||!ADMIN_PASSWORD||ADMIN_PASSWORD.length<12||ADMIN_PASSWORD==='ChangeThisAdminPassword123!')throw Error('Set MONGO_URI, ADMIN_EMAIL and a new ADMIN_PASSWORD (12+ characters) in .env.');
 await mongoose.connect(MONGO_URI);
 const email=ADMIN_EMAIL.trim().toLowerCase();
 const existing=await User.findOne({email});
 if(existing){if(existing.role!=='admin')throw Error('Email belongs to a non-admin account.');console.log('Administrator already exists; password unchanged.');}
 else{await User.create({name:'AgriTech Admin',email,password:await bcrypt.hash(ADMIN_PASSWORD,12),role:'admin'});console.log('Administrator created:',email);}
}catch(e){console.error(e.message);process.exitCode=1;}finally{await mongoose.disconnect();}
