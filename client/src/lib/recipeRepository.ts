/**
 * Biblioteca de recetas (catálogo global, solo lectura). Las recetas se
 * seleccionan directo del catálogo y se vinculan a un compromiso de
 * categoría "alimentación" — no hay "mis recetas" personalizadas, al
 * contrario de las rutinas de ejercicio (decisión explícita del usuario).
 */
import { supabase } from "./supabaseClient";

export interface RecipeLibraryItem {
  id: string;
  name: string;
  category: string | null;
  area: string | null;
  instructions: string | null;
  image_url: string | null;
  youtube_url: string | null;
  tags: string[];
  ingredients: { name: string; measure: string }[];
}

export async function getRecipeCategories(): Promise<string[]> {
  const { data, error } = await supabase.from("recipe_library").select("category");
  if (error) throw error;
  return [...new Set((data ?? []).map((r) => r.category).filter(Boolean) as string[])].sort();
}

export async function searchRecipes(params: { category?: string; search?: string }): Promise<RecipeLibraryItem[]> {
  let query = supabase.from("recipe_library").select("*").order("name");
  if (params.category) query = query.eq("category", params.category);
  if (params.search) query = query.ilike("name", `%${params.search}%`);
  const { data, error } = await query.limit(100);
  if (error) throw error;
  return (data ?? []) as unknown as RecipeLibraryItem[];
}

export async function getRecipeById(id: string): Promise<RecipeLibraryItem | null> {
  const { data, error } = await supabase.from("recipe_library").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as unknown as RecipeLibraryItem | null;
}
