-- Series (multi-part article groupings)
create table series (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_at timestamptz default now()
);

-- Apps / tools (controlled vocabulary)
create table apps (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text,
  url text,
  created_at timestamptz default now()
);

-- Articles
create table articles (
  id uuid primary key default gen_random_uuid(),
  number integer not null unique,
  title text not null,
  pub_date date,
  article_type text not null,
  status text not null default 'future' check (status in ('published', 'scheduled', 'future')),
  substack_url text,
  open_rate numeric(5,2),
  recipient_count integer,
  series_id uuid references series(id) on delete set null,
  series_order integer,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Article <-> Apps junction
create table article_apps (
  article_id uuid not null references articles(id) on delete cascade,
  app_id uuid not null references apps(id) on delete cascade,
  primary key (article_id, app_id)
);

-- Ideas backlog
create table ideas (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  notes text,
  article_type text,
  status text not null default 'new' check (status in ('new', 'considering', 'shelved')),
  created_at timestamptz default now()
);

-- Auto-update updated_at on articles
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger articles_updated_at
  before update on articles
  for each row execute function update_updated_at();
