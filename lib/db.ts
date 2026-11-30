import "server-only";

import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is not set. Add it to your environment before querying the database.",
  );
}

export const sql = postgres(databaseUrl, { prepare: false });
