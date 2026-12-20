-- Biblioteca de consejos/tips motivacionales (catálogo global, solo
-- lectura), ~200 consejos originales escritos para Winter Arc —
-- enfocados en hombres (disciplina, mentalidad, físico, propósito,
-- hábitos, resiliencia, liderazgo). Contenido 100% original, no
-- proviene de ninguna fuente externa con licencia -- se evita así
-- cualquier problema de derechos de autor.

create table public.tips_library (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  text text not null,
  created_at timestamptz not null default now()
);

create index tips_library_category_idx on public.tips_library (category);

alter table public.tips_library enable row level security;
create policy "tips_library is publicly readable" on public.tips_library
  for select using (true);
