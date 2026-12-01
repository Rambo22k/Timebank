begin;

-- Keep ordinary skill edits available while protecting moderation-controlled fields.
revoke insert, update on public.skills from authenticated;

grant insert (
  user_id,
  category_id,
  skill_type,
  title,
  description,
  skill_level,
  language_code,
  modality,
  tags,
  availability_note,
  location
) on public.skills to authenticated;

grant update (
  category_id,
  skill_type,
  title,
  description,
  skill_level,
  language_code,
  modality,
  tags,
  availability_note,
  location
) on public.skills to authenticated;

create or replace function public.moderate_skill(p_skill_id uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note text := trim(coalesce(p_note, ''));
begin
  if not private.is_admin(auth.uid()) then
    raise exception 'Administrator access required';
  end if;
  if p_skill_id is null or char_length(v_note) < 5 or char_length(v_note) > 2000 then
    raise exception 'A valid skill and moderation note are required';
  end if;

  update public.skills
    set status = 'removed',
        moderation_note = v_note,
        moderated_by = auth.uid(),
        moderated_at = now()
    where id = p_skill_id;
  if not found then raise exception 'Skill not found'; end if;

  perform private.write_audit(
    'moderate_skill',
    'skill',
    p_skill_id::text,
    jsonb_build_object('status', 'removed', 'note', v_note)
  );
end;
$$;

revoke all on function public.moderate_skill(uuid, text) from public, anon;
grant execute on function public.moderate_skill(uuid, text) to authenticated;

commit;
