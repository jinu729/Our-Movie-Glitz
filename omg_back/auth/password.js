const bcrypt=require('bcrypt');
const validPassword=p=>typeof p==='string' && p.length>=8 && p.length<=20 && Buffer.byteLength(p,'utf8')<=72 && [/[A-Z]/,/[a-z]/,/\d/,/[!@#$%^&*(),.?":{}|<>]/].filter(r=>r.test(p)).length>=3;
const verify=async(p,h)=>typeof p==='string' && Buffer.byteLength(p,'utf8')<=72 && typeof h==='string' && /^\$2[ab]\$(0[4-9]|1[0-4])\$[./A-Za-z0-9]{53}$/.test(h) && await bcrypt.compare(p,h);
module.exports={validPassword,verify,hash:p=>bcrypt.hash(p,12)};
