import mongoose from "mongoose";
import { fail } from "../auth.js";

export const pick=(body,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(body,k)).map(k=>[k,body[k]]));
export const find=async(Model,id)=>{if(!mongoose.isValidObjectId(id))throw fail(400,'Invalid record ID.');const doc=await Model.findById(id);if(!doc)throw fail(404,'Record not found.');return doc;};
export const same=(a,b)=>String(a)===String(b);
export const publicUser=u=>({id:u._id,name:u.name,email:u.email,role:u.role,phone:u.phone,location:u.location,farmName:u.farmName,bio:u.bio});
export const userFields='name location farmName role';
export const emailOK=e=>typeof e==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)&&e.length<=200;
export const imageOK=v=>!v||typeof v==='string'&&v.length<=2800000&&(/^https?:\/\//i.test(v)||/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v));
export const amount=(v,label,min=0)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>1e9)throw fail(400,`Invalid ${label}.`);return v;};
export const bools=(b,keys)=>{for(const k of keys)if(k in b&&typeof b[k]!=='boolean')throw fail(400,`${k} must be true or false.`);};
export const price=p=>p.deal!=='none'&&p.dealEnds>Date.now()&&p.dealPrice>0?p.dealPrice:p.price;
