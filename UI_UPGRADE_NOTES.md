# UI upgrade notes

## New
- Home page: dark pine hero with an interactive Rescue Radar (hover/click pins, auto-cycling cases; uses real
  latest rescue cases when the API has them, otherwise clearly labelled "Sample case").
- Species explorer (expanding panels), spotlight bento module grid, interactive "How it works" previews.
- Auth screens: animated pine panel with rotating feature highlights.
- Dashboard: dark sidebar + banner header; stat cards with cursor spotlight.
- Global: spotlight hover on hoverable cards, shine on primary buttons, scroll progress bar, nicer image fallback.
- Reusable bits: src/components/fx/*, src/components/home/*, src/hooks/useSpotlight.js, `.theme-pine` token scope in index.css.

## Bug fixes
- ClusterLayer: leaflet.markercluster v2 is ESM-only; `L.markerClusterGroup` was undefined and crashed the Vet Finder
  and Rescue maps. Now uses `new MarkerClusterGroup()`.
- Removed fabricated sparkline data from dashboard stat cards.
- Navbar links no longer wrap onto two lines.

## Round 2: real photos + circular orbit hero
- 19 photos extracted from your HTML prototypes are now in client/public/images (served at /images/...). The app no longer
  depends on Unsplash for them, and the seed data points to them too. Replace any file with your own using the same name.
- Hero: radar replaced by PetOrbit (spinning gradient ring, cross-fading photo with slow zoom, pets orbiting the circle,
  click or focus a pet to jump, mouse parallax, progress bar, floating chips). Reused on the login and register screens.
- New PhotoMosaic section (7 photo tiles linking to modules); species panels now show real photos.
- Hamster, fish and turtle photos are still online URLs; add local files (hamster.jpg, fish.jpg, turtle.jpg) and update
  src/constants/images.js to finish the set.

## Round 3: your 15 photos everywhere + premium pop-ups
- Your 15 photos are optimised in client/public/images and mapped in src/constants/images.js (FAMILY_WALK, CAT_FAMILY,
  CAT_WHITE, VET_PUPPY, STRAY_DRAIN, BEAGLE, FEEDING, HOSPITAL, INJURED_DOG, LOST_DOG, PACK_BANNER, DOG_CAT_PLAY,
  RUN_WITH_DOG, RABBIT_MEADOW, SHELTER_VOLUNTEER). Demo data in the server seeds uses them too.
- New PageBanner: photo headers on Vet Finder, Rescue Cases, Rescue Report, Lost & Found, Adoption, Care Guide,
  Appointments, My Pets, Care Planner, Dashboard; photos added to Donate, Volunteer and Emergency heroes.
- Home: 8-photo orbit, photo mosaic, species panels, full-width pack banner.
- Modal rewritten: portal, blurred backdrop, spring entrance, photo header, swipe-down sheet on phones, focus trap and
  focus restore, Escape to close. ConfirmDialog redesigned (animated icon, tone variants).
- Photo headers added to 11 pop-ups (appointment, donate, add pet, task, preferences, post pet, lost/found, campaign,
  volunteer, adoption request, match comparison).
- Note: a few of your stock photos carry small watermarks (cat-family, vet-hospital-petcura); replace them before any public use.
