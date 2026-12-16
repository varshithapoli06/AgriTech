import jwt from 'jsonwebtoken';
import {User} from './models.js';
export const fail=(status,message)=>Object.assign(new Error(message),{status});
export const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
export const tokenFor=user=>jwt.sign({sub:String(user._id)},process.env.JWT_SECRET,{expiresIn:'1d'});
export const auth=wrap(async(req,res,next)=>{
  const token=req.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if(!token) throw fail(401,'Please log in.');
  let payload;try{payload=jwt.verify(token,process.env.JWT_SECRET);}catch{throw fail(401,'Invalid or expired session.');}
  const user=await User.findById(payload.sub);
  if(!user?.active) throw fail(401,'Account is unavailable.');
  req.user=user;next();
});
export const roles=(...allowed)=>(req,res,next)=>allowed.includes(req.user.role)?next():next(fail(403,'You do not have permission.'));
export const owner=(doc,field,user)=>{if(String(doc[field])!==String(user._id))throw fail(403,'You do not own this record.');};
