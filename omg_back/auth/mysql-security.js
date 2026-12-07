const fs=require('node:fs');
module.exports=function mysqlSecurity(){
 const key=process.env.DB_SERVER_PUBLIC_KEY_FILE;
 if(!key)return {};
 return {authPlugins:{caching_sha2_password:require('mysql2').authPlugins.caching_sha2_password({serverPublicKey:fs.readFileSync(key,'utf8')})}};
};
