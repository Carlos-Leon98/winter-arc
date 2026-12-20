/**
 * Siembra la biblioteca de ejercicios de Winter Arc desde free-exercise-db
 * (yuhonas/free-exercise-db, datos en dominio público / Unlicense).
 *
 * Las imágenes NUNCA se copian a este repo — se enlazan directo desde
 * raw.githubusercontent.com del dataset original, porque su licencia de
 * imagen es distinta a la de los datos (ver README del dataset upstream).
 *
 * Uso (desde client/): SUPABASE_LOCAL_SERVICE_ROLE_KEY=... npx tsx scripts/seed-exercises.ts
 * Requiere Supabase local corriendo (`supabase start`) y usa la
 * service_role key LOCAL (bypassa RLS a propósito, es un script de admin).
 */
import { createClient } from "@supabase/supabase-js";

const SOURCE_URL = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";
const IMAGE_BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

const SUPABASE_URL = "http://127.0.0.1:54321";
const SERVICE_ROLE_KEY = process.env.SUPABASE_LOCAL_SERVICE_ROLE_KEY;

interface RawExercise {
  id: string;
  name: string;
  category: string;
  level?: string;
  equipment?: string;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  instructions?: string[];
  images?: string[];
}

async function main() {
  if (!SERVICE_ROLE_KEY) {
    console.error("Falta SUPABASE_LOCAL_SERVICE_ROLE_KEY.");
    process.exit(1);
  }

  console.log("Descargando dataset de ejercicios...");
  const res = await fetch(SOURCE_URL);
  if (!res.ok) throw new Error(`No se pudo descargar el dataset: ${res.status}`);
  const raw: RawExercise[] = await res.json();
  console.log(`Descargados ${raw.length} ejercicios.`);

  const rows = raw.map((e) => ({
    id: e.id,
    name: e.name,
    category: e.category,
    level: e.level ?? null,
    equipment: e.equipment ?? null,
    primary_muscles: e.primaryMuscles ?? [],
    secondary_muscles: e.secondaryMuscles ?? [],
    instructions: e.instructions ?? [],
    image_urls: (e.images ?? []).map((img) => IMAGE_BASE + img),
  }));

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  const BATCH = 200;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    const { error } = await supabase.from("exercise_library").upsert(batch, { onConflict: "id" });
    if (error) throw error;
    console.log(`Insertados ${Math.min(i + BATCH, rows.length)} / ${rows.length}`);
  }

  console.log("Listo. Biblioteca de ejercicios sembrada.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
