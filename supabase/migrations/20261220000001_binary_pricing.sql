-- Binary pricing: migrate existing 'freemium' rows to 'paid' and tighten
-- libraries_pricing_valid to ('free', 'paid'). libraries.stack stays untouched.

begin;

update public.libraries
set pricing = 'paid'
where pricing = 'freemium';

alter table public.libraries
  drop constraint if exists libraries_pricing_valid;

alter table public.libraries
  add constraint libraries_pricing_valid check (pricing in ('free', 'paid'));

commit;
