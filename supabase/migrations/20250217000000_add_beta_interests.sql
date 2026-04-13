-- Tabela para captura de leads do programa beta
create table if not exists beta_interests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  hotel_name text not null,
  hotel_size text not null check (hotel_size in ('small', 'medium', 'large')),
  whatsapp text,
  message text,
  status text not null default 'pending' check (status in ('pending', 'contacted', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índice para busca por email (evitar duplicatas)
create unique index if not exists beta_interests_email_unique
  on beta_interests (email);

-- Índice para busca por status
create index if not exists beta_interests_status_idx
  on beta_interests (status);

-- Índice para ordenação por data
create index if not exists beta_interests_created_at_idx
  on beta_interests (created_at desc);

-- Política RLS: permitir inserção anônima (para formulário público)
alter table beta_interests enable row level security;

-- Política para permitir inserção sem autenticação (formulário público)
create policy "Allow anonymous insert" on beta_interests
  for insert with check (true);

-- Política para permitir leitura apenas por usuários autenticados (admin)
create policy "Allow authenticated read" on beta_interests
  for select using (auth.role() = 'authenticated');

-- Trigger para atualizar updated_at automaticamente
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_beta_interests_updated_at
  before update on beta_interests
  for each row
  execute function update_updated_at_column();
