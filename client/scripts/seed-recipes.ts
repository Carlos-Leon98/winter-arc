/**
 * Siembra la biblioteca de recetas de Winter Arc desde TheMealDB
 * (themealdb.com), usando la clave pública de desarrollo "1" (uso
 * personal/educativo según su propia documentación).
 *
 * Las imágenes NUNCA se copian a este repo — se enlazan directo de
 * themealdb.com.
 *
 * Uso (desde client/): SUPABASE_LOCAL_SERVICE_ROLE_KEY=... npx tsx scripts/seed-recipes.ts
 */
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "http://127.0.0.1:54321";
const SERVICE_ROLE_KEY = process.env.SUPABASE_LOCAL_SERVICE_ROLE_KEY;
const API_BASE = "https://www.themealdb.com/api/json/v1/1";

interface RawMeal {
  idMeal: string;
  strMeal: string;
  strCategory: string | null;
  strArea: string | null;
  strInstructions: string | null;
  strMealThumb: string | null;
  strYoutube: string | null;
  strTags: string | null;
  [key: string]: any;
}

function extractIngredients(meal: RawMeal): { name: string; measure: string }[] {
  const out: { name: string; measure: string }[] = [];
  for (let i = 1; i <= 20; i++) {
    const name = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if (name && name.trim()) {
      out.push({ name: name.trim(), measure: (measure ?? "").trim() });
    }
  }
  return out;
}

async function main() {
  if (!SERVICE_ROLE_KEY) {
    console.error("Falta SUPABASE_LOCAL_SERVICE_ROLE_KEY.");
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
  const letters = "abcdefghijklmnopqrstuvwxyz".split("");
  const seenIds = new Set<string>();
  let totalInserted = 0;

  for (const letter of letters) {
    const res = await fetch(`${API_BASE}/search.php?f=${letter}`);
    if (!res.ok) {
      console.log(`Letra ${letter}: error ${res.status}, saltando.`);
      continue;
    }
    const json = await res.json();
    const meals: RawMeal[] = json.meals ?? [];
    if (meals.length === 0) continue;

    const rows = meals
      .filter((m) => !seenIds.has(m.idMeal))
      .map((m) => {
        seenIds.add(m.idMeal);
        return {
          id: m.idMeal,
          name: m.strMeal,
          category: m.strCategory,
          area: m.strArea,
          instructions: m.strInstructions,
          image_url: m.strMealThumb,
          youtube_url: m.strYoutube || null,
          tags: m.strTags ? m.strTags.split(",").map((t: string) => t.trim()).filter(Boolean) : [],
          ingredients: extractIngredients(m),
        };
      });

    if (rows.length > 0) {
      const { error } = await supabase.from("recipe_library").upsert(rows, { onConflict: "id" });
      if (error) throw error;
      totalInserted += rows.length;
    }
    console.log(`Letra ${letter}: +${rows.length} recetas (total ${totalInserted})`);
    // Pausa breve para no saturar la API gratuita.
    await new Promise((r) => setTimeout(r, 150));
  }

  console.log(`Listo. ${totalInserted} recetas sembradas.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
