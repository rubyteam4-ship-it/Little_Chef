-- Little_Chef PostgreSQL / Supabase Schema
-- Run this script in your Supabase SQL Editor to create all tables, indexes, and RLS policies.

create extension if not exists "uuid-ossp";

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  avatar_url text,
  bio text default '',
  favorite_cuisine text,
  dietary_preference text default 'none' check (dietary_preference in ('none', 'vegetarian', 'vegan')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update using (auth.uid() = id);

-- 2. Recipes
create table if not exists public.recipes (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  title jsonb not null,          -- {"en": "...", "ru": "...", "uz": "..."}
  description jsonb not null,
  country text not null,
  category text not null check (category in ('first-courses', 'main-courses', 'salads', 'desserts', 'drinks')),
  is_vegan boolean not null default false,
  is_vegetarian boolean not null default false,
  prep_time_minutes int not null default 15,
  cook_time_minutes int not null default 20,
  total_time_minutes int not null default 35,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  servings int not null default 4,
  image text not null,
  gallery_images jsonb not null default '[]'::jsonb,
  nutrition jsonb not null,      -- {"calories": 420, "protein": 18, "fat": 14, "carbs": 52}
  tags text[] not null default '{}',
  is_popular boolean not null default false,
  rating numeric(3,2) not null default 4.8,
  review_count int not null default 0,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text,
  created_at timestamptz not null default now()
);

create index if not exists idx_recipes_country on public.recipes(country);
create index if not exists idx_recipes_category on public.recipes(category);
create index if not exists idx_recipes_difficulty on public.recipes(difficulty);

alter table public.recipes enable row level security;

create policy "Recipes are viewable by everyone"
  on public.recipes for select using (true);

create policy "Authenticated users can submit recipes"
  on public.recipes for insert with check (auth.uid() = author_id);

create policy "Authors can update their own recipes"
  on public.recipes for update using (auth.uid() = author_id);

-- 3. Ingredients
create table if not exists public.recipe_ingredients (
  id uuid primary key default uuid_generate_v4(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  sort_order int not null default 0,
  name jsonb not null,
  quantity numeric(10,3) not null,
  unit jsonb not null,
  aisle text not null default 'pantry',
  notes jsonb
);

alter table public.recipe_ingredients enable row level security;
create policy "Ingredients are viewable by everyone" on public.recipe_ingredients for select using (true);
create policy "Authors can manage recipe ingredients" on public.recipe_ingredients for all
  using (exists (select 1 from public.recipes r where r.id = recipe_id and r.author_id = auth.uid()));

-- 4. Recipe Steps
create table if not exists public.recipe_steps (
  id uuid primary key default uuid_generate_v4(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  step_number int not null,
  title jsonb not null,
  instruction jsonb not null,
  image text,
  timer_minutes int
);

alter table public.recipe_steps enable row level security;
create policy "Steps are viewable by everyone" on public.recipe_steps for select using (true);
create policy "Authors can manage recipe steps" on public.recipe_steps for all
  using (exists (select 1 from public.recipes r where r.id = recipe_id and r.author_id = auth.uid()));

-- 5. Reviews & Ratings
create table if not exists public.reviews (
  id uuid primary key default uuid_generate_v4(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  user_avatar text,
  rating int not null check (rating between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;
create policy "Reviews are viewable by everyone" on public.reviews for select using (true);
create policy "Authenticated users can write reviews" on public.reviews for insert with check (auth.uid() = user_id);
create policy "Users can delete own reviews" on public.reviews for delete using (auth.uid() = user_id);

-- 6. Favorites
create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

alter table public.favorites enable row level security;
create policy "Users manage own favorites" on public.favorites for all using (auth.uid() = user_id);

-- 7. Weekly Meal Planner
create table if not exists public.meal_plans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  day_of_week text not null check (day_of_week in ('monday','tuesday','wednesday','thursday','friday','saturday','sunday')),
  meal_slot text not null check (meal_slot in ('breakfast','lunch','dinner','snack')),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  servings int not null default 2,
  created_at timestamptz not null default now()
);

alter table public.meal_plans enable row level security;
create policy "Users manage own meal plans" on public.meal_plans for all using (auth.uid() = user_id);

-- 8. Shopping List
create table if not exists public.shopping_list_items (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  quantity numeric(10,3) not null default 1,
  unit text not null default '',
  aisle text not null default 'other',
  checked boolean not null default false,
  recipe_title text,
  created_at timestamptz not null default now()
);

alter table public.shopping_list_items enable row level security;
create policy "Users manage own shopping list" on public.shopping_list_items for all using (auth.uid() = user_id);

-- 9. Newsletter Subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default uuid_generate_v4(),
  email text unique not null,
  language text not null default 'en',
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;
create policy "Anyone can subscribe to newsletter" on public.newsletter_subscribers for insert with check (true);
