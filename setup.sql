create table staff (user_id uuid primary key references auth.users on delete cascade);
create table register (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}',
  version int not null default 0
);
insert into register (id) values (1);
alter table staff enable row level security;
alter table register enable row level security;
grant select on staff to authenticated;
grant select, update on register to authenticated;
create policy "see self" on staff for select to authenticated using (user_id = auth.uid());
create policy "staff read" on register for select to authenticated
  using (exists (select 1 from staff where user_id = auth.uid()));
create policy "staff write" on register for update to authenticated
  using (exists (select 1 from staff where user_id = auth.uid()));

-- After adding a user under Authentication, run this with their email:
-- insert into staff select id from auth.users where email = 'owner@example.com';
