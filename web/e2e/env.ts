// The browser tests run their own copy of the app on their own ports and database,
// so they can run beside `docker compose up` without touching your data.
const DATABASE_SERVER =
  process.env.E2E_DATABASE_SERVER ?? "postgresql://decant:decant@localhost:5432";

export const DATABASE_NAME = "decant_e2e";
export const ADMIN_DATABASE_URL = `${DATABASE_SERVER}/postgres`;
export const DATABASE_URL = `${DATABASE_SERVER}/${DATABASE_NAME}`;

export const WEB_URL = "http://localhost:3100";
export const API_URL = "http://localhost:8100";
