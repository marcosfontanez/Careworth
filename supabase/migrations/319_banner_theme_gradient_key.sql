-- 319: Explicit theme-gradient banner selection (persists even when banner_url is set).

alter table public.profiles
  drop constraint if exists profiles_selected_banner_key_check;

alter table public.profiles
  add constraint profiles_selected_banner_key_check check (
    selected_banner_key is null
    or selected_banner_key in ('retro_80s_banner', 'theme_gradient')
  );

comment on column public.profiles.selected_banner_key is
  'Active My Pulse banner mode: retro_80s_banner (pack), theme_gradient (theme background), or null (custom upload when banner_url set).';
