-- Biblioteca de recetas (catálogo global, solo lectura), misma idea que
-- exercise_library. Fuente: TheMealDB (themealdb.com), API gratuita de
-- desarrollo (clave pública "1", uso personal/educativo, segun su propia
-- documentacion). Las imagenes se enlazan directo de themealdb.com --
-- nunca se copian a este repo.

create table public.recipe_library (
  id text primary key, -- idMeal original de TheMealDB
  name text not null,
  category text,
  area text, -- cocina/pais de origen
  instructions text,
  image_url text,
  youtube_url text,
  tags text[] not null default '{}',
  ingredients jsonb not null default '[]', -- [{name, measure}, ...]
  created_at timestamptz not null default now()
);

create index recipe_library_category_idx on public.recipe_library (category);

alter table public.recipe_library enable row level security;
create policy "recipe_library is publicly readable" on public.recipe_library
  for select using (true);

-- Vincula opcionalmente un compromiso de categoría "alimentación" a una receta.
alter table public.commitments add column recipe_id text references public.recipe_library(id) on delete set null;
