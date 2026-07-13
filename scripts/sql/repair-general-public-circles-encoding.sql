-- Repair UTF-8 mojibake in general-public Circle seed rows.
-- Idempotent: safe to re-run. Review before applying to staging/production.
--
-- Root cause: migration 294 was saved with Latin-1 misinterpretation of emoji and
-- punctuation (e.g. icon "ðŸ¾" instead of 🐾, welcome copy "â€"" instead of —).
--
-- Usage (Supabase SQL editor or psql):
--   \i scripts/sql/repair-general-public-circles-encoding.sql

update public.communities
set
  icon = v.icon,
  metadata = v.metadata
from (
  values
    (
      'petverse',
      '🐾',
      jsonb_build_object(
        'welcome_copy', 'Welcome to PetVerse — for pet parents, funny animal moments, and chaotic pet energy. Show off your pets and keep it kind.',
        'rules', jsonb_build_array(
          'Be respectful — no harassment, threats, hate, or bullying',
          'No doxxing or sharing private personal information',
          'No scams, spam, or misleading money claims',
          'Keep it legal, safe, and welcoming',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'Show us your pet''s toxic trait.',
          'body', 'Drop a photo or clip of your pet being their chaotic, lovable self.',
          'cta', 'Post your pet'
        )
      )
    ),
    (
      'foodie-finds',
      '🍽️',
      jsonb_build_object(
        'welcome_copy', 'Welcome to Foodie Finds — best bites, hidden gems, and meals worth sharing.',
        'rules', jsonb_build_array(
          'Be respectful — no harassment, threats, hate, or bullying',
          'No doxxing or sharing private personal information',
          'No scams, spam, or misleading money claims',
          'Keep it legal, safe, and welcoming',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'Best thing I ate this week.',
          'body', 'Share a photo and tell us why it slapped — restaurant, home cook, or struggle meal.',
          'cta', 'Share your plate'
        )
      )
    ),
    (
      'main-character-moments',
      '🎬',
      jsonb_build_object(
        'welcome_copy', 'Welcome to Main Character Moments — everyday stories that felt like a movie scene.',
        'rules', jsonb_build_array(
          'Be respectful — no harassment, threats, hate, or bullying',
          'No doxxing or sharing private personal information',
          'No scams, spam, or misleading money claims',
          'Keep it legal, safe, and welcoming',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'This felt like a movie scene.',
          'body', 'Tell us about your accidental main character moment — funny, dramatic, or cinematic.',
          'cta', 'Tell your story'
        )
      )
    ),
    (
      'the-drama-room',
      '🍵',
      jsonb_build_object(
        'welcome_copy', 'Welcome to The Drama Room — storytime, tea, and opinions, without naming names. Keep stories anonymous and respectful.',
        'rules', jsonb_build_array(
          'Keep it anonymous — no full names of private individuals',
          'No addresses, phone numbers, workplaces, schools, or identifying details',
          'No targeted harassment, threats, or revenge posting',
          'Frame stories as your own experience or opinion',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'Am I wrong for this?',
          'body', 'Tell us the tea without naming names — keep people and places anonymous.',
          'cta', 'Spill (no names)'
        )
      )
    ),
    (
      'laugh-lab',
      '😂',
      jsonb_build_object(
        'welcome_copy', 'Welcome to Laugh Lab — skits, memes, fails, and jokes that actually land.',
        'rules', jsonb_build_array(
          'Be respectful — no harassment, threats, hate, or bullying',
          'No doxxing or sharing private personal information',
          'No scams, spam, or misleading money claims',
          'Keep it legal, safe, and welcoming',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'Make us laugh in 15 seconds.',
          'body', 'Post your funniest clip, meme, or harmless fail of the week.',
          'cta', 'Post something funny'
        )
      )
    ),
    (
      'diy-home-glow',
      '🛠️',
      jsonb_build_object(
        'welcome_copy', 'Welcome to DIY & Home Glow — small upgrades, big transformations.',
        'rules', jsonb_build_array(
          'Be respectful — no harassment, threats, hate, or bullying',
          'No doxxing or sharing private personal information',
          'No scams, spam, or misleading money claims',
          'Keep it legal, safe, and welcoming',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'Before and after room glow-up.',
          'body', 'Share your favorite home hack, thrift flip, or cleaning reset.',
          'cta', 'Share your glow-up'
        )
      )
    ),
    (
      'fandom-lounge',
      '🌟',
      jsonb_build_object(
        'welcome_copy', 'Welcome to Fandom Lounge — reactions, theories, favorites, and fandom chaos.',
        'rules', jsonb_build_array(
          'Be respectful — no harassment, threats, hate, or bullying',
          'No doxxing or sharing private personal information',
          'No scams, spam, or misleading money claims',
          'Keep it legal, safe, and welcoming',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'Drop your wildest fan theory.',
          'body', 'TV, movies, music, games — react, debate, and share your hot takes.',
          'cta', 'Share your take'
        )
      )
    ),
    (
      'creator-corner',
      '🎥',
      jsonb_build_object(
        'welcome_copy', 'Welcome to Creator Corner — for creators building better content.',
        'rules', jsonb_build_array(
          'Be respectful — no harassment, threats, hate, or bullying',
          'No doxxing or sharing private personal information',
          'No scams, spam, or misleading money claims',
          'Keep it legal, safe, and welcoming',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'Show your setup.',
          'body', 'Share a behind-the-scenes look, an editing tip, or a prompt that actually worked.',
          'cta', 'Share a tip'
        )
      )
    ),
    (
      'travel-mode',
      '✈️',
      jsonb_build_object(
        'welcome_copy', 'Welcome to Travel Mode — trips, hidden gems, and places worth saving.',
        'rules', jsonb_build_array(
          'Be respectful — no harassment, threats, hate, or bullying',
          'No doxxing or sharing private personal information',
          'No scams, spam, or misleading money claims',
          'Keep it legal, safe, and welcoming',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'Best place I visited this year.',
          'body', 'Share a photo and a tip — beaches, road trips, or hidden gems in your city.',
          'cta', 'Share your trip'
        )
      )
    ),
    (
      'money-moves',
      '💸',
      jsonb_build_object(
        'welcome_copy', 'Welcome to Money Moves — save smarter, earn better, and share the lessons. Shared for discussion only, not financial advice.',
        'rules', jsonb_build_array(
          'No guaranteed income or investment claims',
          'No scams, crypto pumps, or requests for money',
          'No suspicious links or financial deception',
          'Shared for discussion only — not financial advice',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'Money lesson I wish I learned earlier.',
          'body', 'Budget wins, side hustles, and money lessons — discussion only, not financial advice.',
          'cta', 'Share a lesson'
        )
      )
    ),
    (
      'cozy-corner',
      '☕',
      jsonb_build_object(
        'welcome_copy', 'Welcome to Cozy Corner — comfort content, calm routines, and cozy resets.',
        'rules', jsonb_build_array(
          'Be respectful — no harassment, threats, hate, or bullying',
          'No doxxing or sharing private personal information',
          'No scams, spam, or misleading money claims',
          'Keep it legal, safe, and welcoming',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'Sunday reset check-in.',
          'body', 'Share your comfort show, current book, or your cozy corner.',
          'cta', 'Share your reset'
        )
      )
    ),
    (
      'glow-up-garage',
      '✨',
      jsonb_build_object(
        'welcome_copy', 'Welcome to Glow Up Garage — before, after, and everything in between.',
        'rules', jsonb_build_array(
          'Be respectful — no harassment, threats, hate, or bullying',
          'No doxxing or sharing private personal information',
          'No scams, spam, or misleading money claims',
          'Keep it legal, safe, and welcoming',
          'Follow PulseVerse community guidelines'
        ),
        'weekly_prompt', jsonb_build_object(
          'title', 'Before and after reveal.',
          'body', 'Fitness, style, room makeovers, or progress check-ins — show what changed.',
          'cta', 'Share your progress'
        )
      )
    )
) as v(slug, icon, metadata)
where communities.slug = v.slug
  and (
    communities.icon ~ '[âÃ]|ðŸ|ï¸|â€|â˜|âœ'
    or (communities.metadata->>'welcome_copy') ~ '[âÃ]|â€'
    or exists (
      select 1
      from jsonb_array_elements_text(coalesce(communities.metadata->'rules', '[]'::jsonb)) rule
      where rule ~ '[âÃ]|â€'
    )
  );

-- Optional: repair AI weekly prompt rows that inherited mojibake in CTA/title/body.
update public.circle_weekly_prompts p
set
  prompt_title = replace(replace(replace(p.prompt_title, 'â€"', '—'), 'â€™', ''''), 'â€œ', '"'),
  prompt_body = replace(replace(replace(p.prompt_body, 'â€"', '—'), 'â€™', ''''), 'â€œ', '"'),
  prompt_cta = replace(replace(replace(p.prompt_cta, 'â€"', '—'), 'â€™', ''''), 'â€œ', '"')
where p.prompt_title ~ '[âÃ]|â€'
   or p.prompt_body ~ '[âÃ]|â€'
   or coalesce(p.prompt_cta, '') ~ '[âÃ]|â€';
