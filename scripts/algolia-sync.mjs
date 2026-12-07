import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd());

let closeDatabase;

try {
  const { sql } = await import("../lib/db.ts");
  closeDatabase = () => sql.end({ timeout: 5 });

  const { sendActiveProductsToAlgolia } = await import(
    "../lib/integrations/search.ts"
  );
  const count = await sendActiveProductsToAlgolia();
  console.log(`Sent ${count} active product${count === 1 ? "" : "s"} to Algolia.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Algolia sync failed.");
  process.exitCode = 1;
} finally {
  await closeDatabase?.();
}
