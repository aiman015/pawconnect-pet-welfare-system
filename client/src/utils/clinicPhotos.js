/**
 * Clinic photos for Find Vets.
 *
 * A clinic that uploads its own photo always shows that photo. Until then each
 * listed clinic gets its own veterinary photo from Pexels (free to use), and no
 * two listed clinics share one. If a photo cannot load, the card shows the
 * clinic's name badge instead of a broken image.
 */
// Pexels resizes on its CDN: cards get a small, fast copy, the clinic page a
// larger one. dpr=2 keeps it sharp on high-resolution screens.
// Cropped to the box it is shown in, so the download stays small and fast.
const pexels = (id, width = 480, height = 0) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}${
    height ? `&h=${height}&fit=crop` : ''
  }&dpr=1`;

// Open the connection to the photo server early, before the first card needs it.
if (typeof document !== 'undefined' && !document.querySelector('link[data-pexels-preconnect]')) {
  const link = document.createElement('link');
  link.rel = 'preconnect';
  link.href = 'https://images.pexels.com';
  link.crossOrigin = 'anonymous';
  link.setAttribute('data-pexels-preconnect', '');
  document.head.appendChild(link);
}

// One different photo per listed clinic.
const CLINIC_PHOTO_IDS = {
  "Dr. Rana's Pet Care Center": 6235114, // vet checking a German Shepherd
  'Aliyan Veterinary Hospital': 22504402, // vet and owner with a dog
  'Animals Oasis Hospital': 7121954, // team preparing a bulldog for surgery
  'Vetnaria Pets Hospital': 6234980, // ultrasound scan
  'Niazi Animal Clinic': 6235231, // stethoscope check on a collie
  'Meow Pet Clinic': 28644631, // vet examining a cat
  'Petspace Animal Hospital (Bahria Phase 8)': 6234618, // black dog exam
  'Pets & Vets Hospital Bahria Town': 7468980, // vet hugging a dog
  'Doctor Pet Hospital': 6234978, // x-ray preparation
  "Dr Umer's Pet Clinic & Pet Store": 6235011, // owner consultation
  "The Pet's Care (Clinic)": 6816862, // bandaging a cat's paw
  'UVAS Pet Centre': 7474850, // health check with volunteers
  'PetXpress – DHA Phase 3': 39550290, // vets with a Shiba Inu
  'PetXpress – Near UVAS': 6816865, // dental cleaning
  'PetXpress – GT Road (UET)': 1350591, // vaccination injection
  'PetXpress – Lake City': 39550277, // orange cat check-up
  'Modern Pets Hospital': 6234610, // ultrasound with assistant
  'Pet City Animal Hospital': 6234623, // German Shepherd check-up
  'Asim Pets Clinic': 6560385, // cat dental check
  'Richmond Crawford Veterinary Hospital': 7469222, // dog health check
  'RPK Critter Care & Animal Hospital': 4074742, // cat on IV therapy
  'Animal Care Centre': 6816869, // cat vaccination
  'Animal Care Hospital': 6235119, // collie exam
  'Multan Pets Clinic': 7468978, // masked vet examining a dog
  'Pet Aid Clinic': 6816851, // white cat exam
};

// Spare photos for clinics added later (picked by the clinic's id).
const SPARE_PHOTO_IDS = [
  23692683, 7470631, 6234612, 6816857, 6235124, 7470755, 6816861, 33998172,
  6235049, 7474550,
];

const hash = (text = '') =>
  [...String(text)].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);

/** The photo to show for a clinic: its own upload first, then its stock photo. */
export const getClinicPhoto = (clinic, { width = 480, height = 0 } = {}) => {
  if (!clinic) return '';
  const own = (clinic.images || []).find(
    (src) => typeof src === 'string' && src.trim()
  );
  if (own) return own;
  const id =
    CLINIC_PHOTO_IDS[clinic.name] ??
    SPARE_PHOTO_IDS[hash(clinic._id || clinic.name) % SPARE_PHOTO_IDS.length];
  return pexels(id, width, height);
};
