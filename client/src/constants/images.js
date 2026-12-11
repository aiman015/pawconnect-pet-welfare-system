/**
 * All photos live in client/public/images and are served from /images/...
 * To use your own picture, drop a file with the same name into that folder
 * (or change the path here). Hamster, fish and turtle still use online photos
 * until you add local ones; SafeImage shows a clean fallback if they fail.
 */
const L = (name) => `/images/${name}`;
const q = '?w=800&q=80&auto=format&fit=crop';

export const IMAGES = {
  // ---- Your own photos (client/public/images) ----
  FAMILY_WALK: L('family-walk.jpg'),
  CAT_FAMILY: L('cat-family.jpg'),
  CAT_WHITE: L('cat-white.jpg'),
  VET_PUPPY: L('vet-checkup-puppy.jpg'),
  STRAY_DRAIN: L('stray-dog-drain.jpg'),
  BEAGLE: L('beagle.jpg'),
  FEEDING: L('feeding-strays.jpg'),
  HOSPITAL: L('vet-hospital-petcura.jpg'),
  INJURED_DOG: L('injured-dog-iv.jpg'),
  LOST_DOG: L('lost-dog-poster-2.jpg'),
  PACK_BANNER: L('pack-walk-banner.jpg'),
  DOG_CAT_PLAY: L('dog-cat-play.jpg'),
  RUN_WITH_DOG: L('run-with-dog.jpg'),
  RABBIT_MEADOW: L('rabbit-meadow.jpg'),
  SHELTER_VOLUNTEER: L('shelter-volunteer.jpg'),

  // ---- Extra photos used for variety ----
  PUP_BERNESE: L('pup-bernese.jpg'),
  CAT_RAGDOLL: L('cat-ragdoll.jpg'),
  CATS_ROOF: L('cats-roof.jpg'),
  RABBIT_WHITE: L('rabbit-white.jpg'),
  PARROT: L('parrot-macaw.jpg'),

  // ---- One photo per page banner / popup, so screens do not repeat ----
  PETS_AT_HOME: L('pets-at-home.jpg'),
  KITTENS_MAMA: L('kittens-mama.jpg'),
  DOG_CAT_FRIENDS: L('dog-cat-friends.jpg'),
  HERO_DOG_WALK: L('hero-dog-walk.jpg'),
  VET_HOSPITAL_ALT: L('vet-hospital.jpg'),
  VET_CHECKUP: L('vet-checkup.jpg'),
  FAMILY_PARK: L('family-park.jpg'),
  DOG_RECOVERING: L('dog-recovering.jpg'),
  DOG_TRAINING: L('dog-training.jpg'),
  VOLUNTEER_GROUP: L('volunteer.jpg'),
  LOST_POSTER_ALT: L('lost-dog-poster.jpg'),
  STRAY_CAT: L('stray-cat-drain.jpg'),
  PET_SUPPLIES: L('pet-supplies.jpg'),

  // ---- Semantic names used across the app ----
  HERO_DOG: L('beagle.jpg'),
  HERO_CAT: L('cat-white.jpg'),
  HERO_PACK: L('pack-walk-banner.jpg'),
  FRIENDS: L('dog-cat-play.jpg'),

  RABBIT: L('rabbit-meadow.jpg'),
  BIRD: L('parrot-macaw.jpg'),
  HAMSTER: `https://images.unsplash.com/photo-1425082661705-1834bfd09dca${q}`,
  FISH: `https://images.unsplash.com/photo-1522069169874-c58ec4b76be5${q}`,
  TURTLE: `https://images.unsplash.com/photo-1518467166778-b88f373ffec7${q}`,

  VET_CLINIC: L('vet-hospital-petcura.jpg'),
  VET_CHECK: L('vet-checkup-puppy.jpg'),
  SHELTER: L('shelter-volunteer.jpg'),
  RESCUE: L('injured-dog-iv.jpg'),
  STRAY: L('stray-dog-drain.jpg'),
  KITTENS: L('cat-family.jpg'),
  VOLUNTEER: L('shelter-volunteer.jpg'),
  DONATION: L('feeding-strays.jpg'),
  ADOPTION: L('family-walk.jpg'),
  LOST_POSTER: L('lost-dog-poster-2.jpg'),
  TRAINING: L('run-with-dog.jpg'),
  CARE_COLLAGE: L('care-collage.jpg'),
  CARE_GUIDE: L('dog-training.jpg'),

  PORTRAIT_DOG_GOLDEN: L('dog-cat-play.jpg'),
  PORTRAIT_DOG_BEAGLE: L('beagle.jpg'),
  PORTRAIT_DOG_PUG: L('vet-checkup-puppy.jpg'),
  PORTRAIT_DOG_PUPPY: L('pup-bernese.jpg'),
  PORTRAIT_DOG_SHEPHERD: L('injured-dog-iv.jpg'),

  PORTRAIT_CAT_TABBY: L('cat-white.jpg'),
  PORTRAIT_CAT_GINGER: L('cat-family.jpg'),
  PORTRAIT_CAT_COZY: L('cats-roof.jpg'),

  PORTRAIT_RABBIT_WHITE: L('rabbit-meadow.jpg'),
  PORTRAIT_RABBIT_SMALL: L('rabbit-white.jpg'),

  PORTRAIT_PARROT_MACAW: L('parrot-macaw.jpg'),
  PORTRAIT_PARROT_CONURE: L('parrot-macaw.jpg'),
  PORTRAIT_PARROT_BUDGIE: L('parrot-macaw.jpg'),

  AUTH_BG: L('family-walk.jpg'),
  PLACEHOLDER: L('placeholder-pet.svg'),
};

export const PET_PORTRAITS = {
  dogs: [
    IMAGES.HERO_DOG,
    IMAGES.PORTRAIT_DOG_GOLDEN,
    IMAGES.PORTRAIT_DOG_BEAGLE,
    IMAGES.PORTRAIT_DOG_PUG,
    IMAGES.PORTRAIT_DOG_SHEPHERD,
  ],
  cats: [IMAGES.HERO_CAT, IMAGES.PORTRAIT_CAT_GINGER, IMAGES.PORTRAIT_CAT_COZY],
  rabbits: [IMAGES.PORTRAIT_RABBIT_WHITE],
  parrots: [IMAGES.PORTRAIT_PARROT_MACAW],
};

export default IMAGES;
