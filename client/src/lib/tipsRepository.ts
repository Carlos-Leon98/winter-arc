/**
 * Biblioteca de consejos (catálogo global, solo lectura). "Consejo del
 * día" rota de forma determinista por fecha: todos los usuarios ven el
 * mismo consejo en un día dado, y cambia una sola vez al día, sin
 * necesidad de guardar estado por usuario.
 */
import { supabase } from "./supabaseClient";

export interface Tip {
  id: string;
  category: string;
  text: string;
}

function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / 86400000);
}

export async function getAllTips(): Promise<Tip[]> {
  const { data, error } = await supabase.from("tips_library").select("*").order("category");
  if (error) throw error;
  return data ?? [];
}

/** Devuelve el mismo consejo para todos los usuarios en un día dado. */
export async function getTipOfTheDay(): Promise<Tip | null> {
  const { data, error } = await supabase.from("tips_library").select("*").order("created_at");
  if (error) throw error;
  const tips = data ?? [];
  if (tips.length === 0) return null;
  const index = dayOfYear(new Date()) % tips.length;
  return tips[index];
}
