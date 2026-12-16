// Run only on a disposable development database: creates test records.
import 'dotenv/config';
import assert from 'node:assert/strict';
const base=process.env.TEST_API_URL||'http://localhost:5000/api';
const suffix=Date.now();
async function request(method,path,body,token,expected=200){
 const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await res.json();assert.equal(res.status,expected,`${method} ${path}: ${JSON.stringify(data)}`);return data;
}
const register=role=>request('POST','/auth/register',{name:`Test ${role}`,email:`${role}${suffix}@example.com`,password:'ExamplePassword123!',role},null,201);
await request('GET','/health');
const farmer=await register('farmer'),buyer=await register('customer'),business=await register('business'),landowner=await register('landowner');
await request('POST','/auth/register',{name:'Forbidden',email:`admin${suffix}@example.com`,password:'ExamplePassword123!',role:'admin'},null,400);
const admin=await request('POST','/auth/login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD});
const p=await request('POST','/products',{name:'Test tomatoes',category:'Vegetables',price:50,quantity:10,unit:'kg',deal:'daily',dealPrice:40,surplus:true},farmer.token,201);
await request('POST','/products',{name:'Forbidden'},buyer.token,403);
const order=await request('POST','/orders',{product:p._id,quantity:3,address:'Development test address'},buyer.token,201);assert.equal(order.total,120);
await request('POST','/orders',{product:p._id,quantity:8,address:'Development test address'},business.token,409);
await request('PATCH',`/orders/${order._id}`,{status:'confirmed'},buyer.token,403);
await request('PATCH',`/orders/${order._id}`,{status:'cancelled'},buyer.token);
assert.equal((await request('GET','/products/mine',null,farmer.token)).find(x=>x._id===p._id).quantity,10);
const o2=await request('POST','/orders',{product:p._id,quantity:2,address:'Development test address'},business.token,201);
for(const status of ['confirmed','shipped','delivered'])await request('PATCH',`/orders/${o2._id}`,{status},farmer.token);
const land=await request('POST','/lands',{title:'Test farm',location:'Test town',acres:3,rent:8000},landowner.token,201);
const lease=await request('POST','/leases',{land:land._id,months:6},farmer.token,201);
await request('PATCH',`/leases/${lease._id}`,{status:'approved'},landowner.token);
assert.ok(!(await request('GET','/lands')).some(x=>x._id===land._id));
await request('POST','/messages',{recipient:farmer.user.id,body:'Test message'},buyer.token,201);
assert.ok((await request('GET','/messages',null,farmer.token)).some(x=>x.body==='Test message'));
const complaint=await request('POST','/complaints',{subject:'Test complaint',message:'Please review.'},buyer.token,201);
await request('PATCH',`/complaints/${complaint._id}`,{status:'resolved',response:'Reviewed.'},admin.token);
await request('PATCH',`/admin/products/${p._id}`,{hidden:true},admin.token);
assert.ok(!(await request('GET','/products')).some(x=>x._id===p._id));
await request('PATCH',`/admin/users/${buyer.user.id}`,{active:false},admin.token);
await request('GET','/auth/me',null,buyer.token,401);
console.log('All smoke assertions passed. Test records remain in the development database.');
