create table if not exists hotel_tutors (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references hotels(id) on delete cascade,
  full_name text not null,
  normalized_name text not null,
  whatsapp text not null,
  normalized_whatsapp text not null,
  email text,
  notes text,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists hotel_tutors_whatsapp_unique
  on hotel_tutors (hotel_id, normalized_whatsapp);

create index if not exists hotel_tutors_name_idx
  on hotel_tutors (hotel_id, normalized_name);

create table if not exists hotel_pets (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references hotels(id) on delete cascade,
  name text not null,
  normalized_name text not null,
  species pet_species not null,
  breed text,
  color text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists hotel_pets_unique_name
  on hotel_pets (hotel_id, normalized_name, species);

create table if not exists hotel_pet_tutors (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references hotels(id) on delete cascade,
  pet_id uuid not null references hotel_pets(id) on delete cascade,
  tutor_id uuid not null references hotel_tutors(id) on delete cascade,
  relationship text,
  created_at timestamptz not null default now()
);

create unique index if not exists hotel_pet_tutors_unique_pair
  on hotel_pet_tutors (pet_id, tutor_id);

alter table hotel_reservations
  add column if not exists tutor_id uuid references hotel_tutors(id) on delete set null;

create table if not exists hotel_reservation_pets (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references hotels(id) on delete cascade,
  reservation_id uuid not null references hotel_reservations(id) on delete cascade,
  pet_id uuid references hotel_pets(id) on delete set null,
  pet_name_snapshot text not null,
  pet_species_snapshot pet_species not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists hotel_reservation_pets_reservation_idx
  on hotel_reservation_pets (reservation_id);
