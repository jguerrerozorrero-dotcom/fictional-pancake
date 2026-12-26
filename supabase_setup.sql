-- Ejecuta este SQL en Supabase > SQL Editor.
-- Los mensajes enviados quedan pendientes; solo los aprobados se muestran públicamente.

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  message text not null check (char_length(message) between 5 and 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

-- Cualquier visitante puede enviar una opinión, que queda pendiente.
drop policy if exists "Anyone can submit pending messages" on public.messages;
create policy "Anyone can submit pending messages"
on public.messages for insert
to anon, authenticated
with check (status = 'pending' and char_length(message) between 5 and 500);

-- No se permite leer la tabla privada directamente desde la web pública.
drop policy if exists "No public reads from messages" on public.messages;
create policy "No public reads from messages"
on public.messages for select
to anon, authenticated
using (false);

-- Vista pública: únicamente mensajes aprobados.
create or replace view public.public_messages
with (security_invoker = true)
as
select id, message, created_at
from public.messages
where status = 'approved';

grant select on public.public_messages to anon, authenticated;
grant insert on public.messages to anon, authenticated;

-- IMPORTANTE:
-- Revisa y aprueba mensajes desde Table Editor > messages.
-- Cambia status de 'pending' a 'approved' para publicarlos.
-- No compartas la clave service_role ni la contraseña de Supabase.
