const { Client } = require('pg');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
const isLocal = connectionString?.includes("localhost") || connectionString?.includes("127.0.0.1");

const client = new Client({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});

async function main() {
  await client.connect();
  const res = await client.query('SELECT title, slug, "isDraft", visibility FROM "JobPost"');
  console.log(JSON.stringify(res.rows, null, 2));
  await client.end();
}
main().catch(console.error);
