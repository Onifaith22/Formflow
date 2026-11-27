const { Pool } = require('pg')

const pool = new Pool({
  user: process.env.DB_USER || 'formflow_user',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'formflow_db',
  password: process.env.DB_PASSWORD || 'local_dev_password',
  port: Number(process.env.DB_PORT || 5432)
})

module.exports = pool