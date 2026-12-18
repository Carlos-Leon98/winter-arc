export const COMMITMENT_CATEGORIES = [
  "ejercicio",
  "sueño",
  "alimentación",
  "finanzas",
  "estudio",
  "carrera",
  "relaciones",
  "creatividad",
  "reflexión",
] as const;

export type CommitmentCategory = (typeof COMMITMENT_CATEGORIES)[number];

export interface CommitmentTemplate {
  category: CommitmentCategory;
  label: string;
  name: string;
  defaultDays: number[]; // ISO 1..7
}

/** Plantillas editables — el spec da ejemplos concretos para varias categorías. */
export const COMMITMENT_TEMPLATES: CommitmentTemplate[] = [
  { category: "ejercicio", label: "Ejercicio", name: "Caminar 20 minutos", defaultDays: [1, 3, 5] },
  { category: "sueño", label: "Sueño", name: "Dormir antes de las 11pm", defaultDays: [1, 2, 3, 4, 5] },
  { category: "alimentación", label: "Alimentación", name: "Cocinar en casa", defaultDays: [1, 2, 3, 4, 5] },
  { category: "finanzas", label: "Finanzas", name: "Revisar mis gastos", defaultDays: [7] },
  { category: "estudio", label: "Estudio", name: "Repasar 30 minutos", defaultDays: [1, 2, 3, 4, 5] },
  { category: "carrera", label: "Carrera", name: "Actualizar mi portafolio", defaultDays: [3] },
  { category: "relaciones", label: "Relaciones", name: "Llamar a alguien importante", defaultDays: [7] },
  { category: "creatividad", label: "Creatividad", name: "Practicar guitarra 30 minutos", defaultDays: [2, 4, 6] },
  { category: "reflexión", label: "Reflexión", name: "Escribir en mi diario", defaultDays: [1, 3, 5, 7] },
];

export const WEEKDAY_LABELS: Record<number, string> = {
  1: "Lun",
  2: "Mar",
  3: "Mié",
  4: "Jue",
  5: "Vie",
  6: "Sáb",
  7: "Dom",
};
