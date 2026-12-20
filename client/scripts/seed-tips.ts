/**
 * Siembra la biblioteca de consejos de Winter Arc — contenido 100%
 * original (ver tips-seed-data.json), no proviene de ninguna fuente
 * externa con licencia de terceros.
 *
 * Uso (desde client/): SUPABASE_LOCAL_SERVICE_ROLE_KEY=... npx tsx scripts/seed-tips.ts
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SUPABASE_URL = "http://127.0.0.1:54321";
const SERVICE_ROLE_KEY = process.env.SUPABASE_LOCAL_SERVICE_ROLE_KEY;

async function main() {
  if (!SERVICE_ROLE_KEY) {
    console.error("Falta SUPABASE_LOCAL_SERVICE_ROLE_KEY.");
    process.exit(1);
  }

  const __dirname = dirname(fileURLToPath(import.meta.url));
  const raw = readFileSync(join(__dirname, "tips-seed-data.json"), "utf-8");
  const tips: { category: string; text: string }[] = JSON.parse(raw);
  console.log(`Cargados ${tips.length} consejos desde el archivo local.`);

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  // Limpia antes de volver a sembrar (evita duplicados si se corre más de una vez).
  const { error: delErr } = await supabase.from("tips_library").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  if (delErr) throw delErr;

  const { error } = await supabase.from("tips_library").insert(tips);
  if (error) throw error;

  console.log(`Listo. ${tips.length} consejos sembrados.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
