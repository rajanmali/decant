// Start every run with an empty database.
import { Client } from "pg";
import { ADMIN_DATABASE_URL, DATABASE_NAME } from "./env.ts";

const client = new Client({ connectionString: ADMIN_DATABASE_URL });
await client.connect();
await client.query(`DROP DATABASE IF EXISTS ${DATABASE_NAME} WITH (FORCE)`);
await client.query(`CREATE DATABASE ${DATABASE_NAME}`);
await client.end();
