require('dotenv').config({ path: require('path').join(__dirname, '.env') });

for (const name of ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) {
    if (!process.env[name]) throw new Error('Missing required environment variable: ' + name);
}

module.exports = require('mysql2').createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectionLimit: 10,
    charset: 'utf8mb4',
    ...require('./auth/mysql-security')()
});
