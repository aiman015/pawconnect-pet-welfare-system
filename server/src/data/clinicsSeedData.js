/**
 * Veterinary clinics shown in Find a Vet, on the maps and on the Emergency page.
 *
 * These are real clinics taken from public listings (official websites,
 * Healthwire and Google business listings). Only details that a listing
 * states are filled in:
 *   - website     the clinic's own site (Contact / On-Call opens this first)
 *   - contactUrl  a public listing or booking page when there is no website
 *   - phone       only when a listing shows a number
 *   - timings     only when a listing shows opening hours ([] = "call ahead")
 *   - doctors     only vets named on a listing
 * Ratings start at 0: they only change when PawConnect users post reviews.
 * Map pins are placed at the street or block the address names, so they are
 * close but not exact; the Directions button searches the full address.
 *
 * Vets can add or update their own clinic from the Vet Console.
 */

const ALWAYS_OPEN_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
  (day) => ({ day, open: '00:00', close: '23:59', isClosed: false })
);

const DAILY = (open, close) =>
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
    day,
    open,
    close,
    isClosed: false,
  }));

// [longitude, latitude]
const point = (lat, lng) => ({ type: 'Point', coordinates: [lng, lat] });

const BASE = {
  email: '',
  images: [],
  rating: 0,
  numReviews: 0,
  reviews: [],
  isVerified: false,
  homeVisit: false,
};

const CLINICS = [
  /* ----------------------------- Islamabad ----------------------------- */
  {
    name: "Dr. Rana's Pet Care Center",
    address: 'Shaheen Market, Block 4-A, Street 14, E-7, Islamabad',
    city: 'Islamabad',
    area: 'E-7',
    location: point(33.7286, 73.0587),
    phone: '',
    contactUrl: 'https://healthwire.pk/hospitals/islamabad/dr-rana-s-pet-care-center-48401',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [
      {
        name: 'Dr. Akmal M. Rana',
        specialization: 'General Veterinary Practice',
        qualification: 'Veterinary Doctor',
        availability: 'Call to confirm',
      },
    ],
  },
  {
    name: 'Aliyan Veterinary Hospital',
    address:
      'Pakistan Medical Housing Society, near Fabs Saloon, opposite Street 5, E-11, Islamabad',
    city: 'Islamabad',
    area: 'E-11',
    location: point(33.6995, 72.978),
    phone: '',
    contactUrl: 'https://healthwire.pk/hospitals/islamabad/aliyan-veterinary-hospital-79266',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [
      {
        name: 'Dr. Furqan Arif',
        specialization: 'General Veterinary Practice',
        qualification: 'DVM',
        availability: 'Call to confirm',
      },
    ],
  },
  {
    name: 'Animals Oasis Hospital',
    address: 'Plot 12, Jeddah Town, opposite Giga Mall, GT Road, Islamabad',
    city: 'Islamabad',
    area: 'Jeddah Town / DHA Phase II',
    location: point(33.5205, 73.1605),
    phone: '',
    contactUrl: '',
    timings: ALWAYS_OPEN_WEEK,
    services: ['emergency', 'vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: true,
    doctors: [],
  },
  {
    name: 'Vetnaria Pets Hospital',
    address:
      'Plaza D-31, Street 1B, near Hot n Chilli, Sector D, DHA Phase II, Islamabad',
    city: 'Islamabad',
    area: 'DHA Phase II',
    location: point(33.532, 73.153),
    phone: '',
    contactUrl: '',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [],
  },

  /* ----------------------------- Rawalpindi ---------------------------- */
  {
    name: 'Niazi Animal Clinic',
    address: 'Chakra Road, near Iqbal Masjid, Razzaq Town, Misrial, Rawalpindi',
    city: 'Rawalpindi',
    area: 'Misrial',
    location: point(33.596, 73.03),
    phone: '',
    contactUrl: 'https://healthwire.pk/hospitals/rawalpindi/niazi-animal-clinic-48402',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [
      {
        name: 'Dr. Inam Ullah Khan',
        specialization: 'General Veterinary Practice',
        qualification: 'Veterinary Doctor',
        availability: 'Call to confirm',
      },
    ],
  },
  {
    name: 'Meow Pet Clinic',
    address:
      'Street 3, opposite Furqan Masjid, near Stone Oven Pizza, D Block, Satellite Town, Rawalpindi',
    city: 'Rawalpindi',
    area: 'Satellite Town',
    location: point(33.6395, 73.0655),
    phone: '0303 8015966',
    contactUrl: '',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [],
  },
  {
    name: 'Petspace Animal Hospital (Bahria Phase 8)',
    address: 'Plaza 106, Rafi Linear Commercial, Bahria Town Phase 8, Rawalpindi',
    city: 'Rawalpindi',
    area: 'Bahria Town Phase 8',
    location: point(33.496, 73.095),
    phone: '0333 9170909',
    contactUrl: '',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat', 'exotic'],
    isEmergency: false,
    doctors: [],
  },
  {
    name: 'Pets & Vets Hospital Bahria Town',
    address: 'Crescent Mall, Central Avenue, Bahria Town Phase 6, Rawalpindi',
    city: 'Rawalpindi',
    area: 'Bahria Town Phase 6',
    location: point(33.519, 73.0995),
    phone: '0335 6299954',
    contactUrl: '',
    timings: DAILY('10:00', '21:00'),
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [],
  },
  {
    name: 'Doctor Pet Hospital',
    address:
      'Plaza 15, Marina Commercial, opposite Mini Golf Club, Main Corniche Road, Bahria Town Phase 4, Rawalpindi',
    city: 'Rawalpindi',
    area: 'Bahria Town Phase 4',
    location: point(33.53, 73.11),
    phone: '',
    contactUrl: '',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [
      {
        name: 'Dr. Ali Usman',
        specialization: 'General Veterinary Practice',
        qualification: 'Veterinary Doctor',
        availability: 'Call to confirm',
      },
    ],
  },
  {
    name: "Dr Umer's Pet Clinic & Pet Store",
    address:
      'Shop 1 & 2, Plaza 65, behind Khan Cash n Carry, Rafi Commercial, Bahria Town Phase 8, Rawalpindi',
    city: 'Rawalpindi',
    area: 'Bahria Town Phase 8',
    location: point(33.4975, 73.0935),
    phone: '',
    contactUrl: '',
    timings: ALWAYS_OPEN_WEEK,
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [],
  },
  {
    name: "The Pet's Care (Clinic)",
    address:
      'Shop 6, Main Double Road, next to 136 Van Stand, near PWD, Block E, Police Foundation, Rawalpindi',
    city: 'Rawalpindi',
    area: 'Police Foundation / PWD',
    location: point(33.572, 73.145),
    phone: '',
    contactUrl: '',
    timings: ALWAYS_OPEN_WEEK,
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [],
  },

  /* ------------------------------- Lahore ------------------------------ */
  {
    name: 'UVAS Pet Centre',
    address:
      'University of Veterinary & Animal Sciences, Shaykh Abdul Qadir Jilani (Outfall) Road, Lahore',
    city: 'Lahore',
    area: 'Outfall Road / Civil Lines',
    location: point(31.5745, 74.3108),
    phone: '+92 42 99211374',
    website: 'https://www.uvas.edu.pk/centers/pet-center/',
    contactUrl: '',
    timings: ALWAYS_OPEN_WEEK,
    services: ['emergency', 'surgery', 'vaccination', 'exotic-care'],
    petTypesTreated: ['dog', 'cat', 'bird', 'rabbit', 'exotic'],
    isEmergency: true,
    doctors: [],
  },
  {
    name: 'PetXpress – DHA Phase 3',
    address: '80 Y Block, DHA Phase 3, Lahore',
    city: 'Lahore',
    area: 'DHA Phase 3',
    location: point(31.4775, 74.379),
    phone: '0305 8883494', // branch call/WhatsApp line on petxpress.pk
    website: 'https://www.petxpress.pk',
    contactUrl: '',
    timings: ALWAYS_OPEN_WEEK,
    services: ['emergency', 'surgery', 'dental', 'vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: true,
    doctors: [],
  },
  {
    name: 'PetXpress – Near UVAS',
    address: '16/2 Outfall Road, opposite UVAS, Lahore',
    city: 'Lahore',
    area: 'Outfall Road',
    location: point(31.5738, 74.3125),
    phone: '0332 8883494', // branch call/WhatsApp line on petxpress.pk
    website: 'https://petxpress.pk/pet-clinic-near-uvas',
    contactUrl: '',
    timings: DAILY('08:00', '02:00'), // petxpress.pk: every day 8 AM – 2 AM
    services: ['surgery', 'dental', 'vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false, // not a 24/7 branch
    doctors: [],
  },
  {
    name: 'PetXpress – GT Road (UET)',
    address: 'Near UET Orange Line Station, GT Road, Lahore',
    city: 'Lahore',
    area: 'GT Road / UET',
    location: point(31.577, 74.357),
    phone: '0334 8883494', // branch call/WhatsApp line on petxpress.pk
    website: 'https://petxpress.pk/pet-clinic-gt-road',
    contactUrl: '',
    timings: DAILY('12:00', '22:00'), // petxpress.pk: every day 12 PM – 10 PM
    services: ['surgery', 'dental', 'vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false, // not a 24/7 branch
    doctors: [],
  },
  {
    name: 'PetXpress – Lake City',
    address: 'Pine Avenue, Eden Lane Villas 2, Lahore',
    city: 'Lahore',
    area: 'Lake City / Pine Avenue',
    location: point(31.448, 74.268),
    phone: '0331 8883494', // branch call/WhatsApp line on petxpress.pk
    website: 'https://petxpress.pk/pet-clinic-lake-city',
    contactUrl: '',
    timings: ALWAYS_OPEN_WEEK,
    services: ['emergency', 'surgery', 'dental', 'vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: true,
    doctors: [],
  },
  {
    name: 'Modern Pets Hospital',
    address: 'Model Town, Lahore',
    city: 'Lahore',
    area: 'Model Town',
    location: point(31.483, 74.326),
    phone: '',
    contactUrl: 'https://healthwire.pk/hospitals/lahore/modern-pets-hospital-48395',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [
      {
        name: 'Dr. Saleem Qaiser',
        specialization: 'General Veterinary Practice',
        qualification: 'MSc (UAF)',
        availability: 'Call to confirm',
      },
    ],
  },
  {
    name: 'Pet City Animal Hospital',
    address: 'Lane 39, C Block Market, Bank Square, Model Town, Lahore',
    city: 'Lahore',
    area: 'Model Town',
    location: point(31.4845, 74.3235),
    phone: '',
    contactUrl: 'https://healthwire.pk/hospitals/lahore/pet-city-animal-hospital',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [
      {
        name: 'Dr. Sajjad Javaid',
        specialization: 'General Veterinary Practice',
        qualification: 'PhD (Scholar)',
        availability: 'Call to confirm',
      },
    ],
  },
  {
    name: 'Asim Pets Clinic',
    address: 'Faisal Town, Lahore',
    city: 'Lahore',
    area: 'Faisal Town',
    location: point(31.477, 74.304),
    phone: '',
    contactUrl: 'https://healthwire.pk/hospitals/lahore/asim-pets-clinic-48391',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [
      {
        name: 'Prof. Dr. Asim Khalid Mahmood',
        specialization: 'Small Animal Clinical Sciences',
        qualification: 'PhD',
        availability: 'Call to confirm',
      },
    ],
  },

  /* ------------------------------ Karachi ------------------------------ */
  {
    name: 'Richmond Crawford Veterinary Hospital',
    address: 'M.A. Jinnah Road, Karachi',
    city: 'Karachi',
    area: 'M.A. Jinnah Road',
    location: point(24.863, 67.012),
    phone: '',
    contactUrl: '',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat', 'bird'],
    isEmergency: false,
    doctors: [],
  },
  {
    name: 'RPK Critter Care & Animal Hospital',
    address: 'Defence Housing Authority (DHA), Karachi',
    city: 'Karachi',
    area: 'DHA',
    location: point(24.807, 67.065),
    phone: '',
    contactUrl: '',
    timings: ALWAYS_OPEN_WEEK,
    services: ['emergency', 'surgery', 'grooming', 'vaccination', 'exotic-care'],
    petTypesTreated: ['dog', 'cat', 'exotic'],
    isEmergency: true,
    doctors: [],
  },
  {
    name: 'Animal Care Centre',
    address: 'C5E Nishat 2, Khayaban-e-Nishat, Phase 6, DHA, Karachi',
    city: 'Karachi',
    area: 'DHA Phase 6',
    location: point(24.801, 67.056),
    phone: '',
    contactUrl: 'https://healthwire.pk/hospitals/karachi/animal-care-centre-606',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [
      {
        name: 'Dr. Isma Gheewala',
        specialization: 'General Veterinary Practice',
        qualification: 'Veterinary Doctor',
        availability: 'Call to confirm',
      },
    ],
  },
  {
    name: 'Animal Care Hospital',
    address:
      'Shop 15, Glamour View 2, opposite Pizza Point, University Block 1, Gulistan-e-Johar, Karachi',
    city: 'Karachi',
    area: 'Gulistan-e-Johar',
    location: point(24.918, 67.127),
    phone: '',
    contactUrl: 'https://healthwire.pk/hospitals/karachi/animal-care-hospital-48400',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [
      {
        name: 'Dr. Younus Khan',
        specialization: 'General Veterinary Practice',
        qualification: 'Veterinary Doctor',
        availability: 'Call to confirm',
      },
    ],
  },

  /* ------------------------------- Multan ------------------------------ */
  {
    name: 'Multan Pets Clinic',
    address: 'Hassan Parwana Road, Tipu Sultan Colony, Multan',
    city: 'Multan',
    area: 'Tipu Sultan Colony',
    location: point(30.191, 71.495),
    phone: '',
    contactUrl: 'https://healthwire.pk/hospitals/multan/multan-pets-clinic',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [
      {
        name: 'Dr. Rafi Ullah',
        specialization: 'General Veterinary Practice',
        qualification: 'Veterinary Doctor',
        availability: 'Call to confirm',
      },
    ],
  },

  /* ----------------------------- Faisalabad ---------------------------- */
  {
    name: 'Pet Aid Clinic',
    address: 'Main Road, Block B, Samanabad, Faisalabad',
    city: 'Faisalabad',
    area: 'Samanabad',
    location: point(31.401, 73.061),
    phone: '',
    contactUrl: 'https://healthwire.pk/hospitals/faisalabad/pet-aid-clinic',
    timings: [],
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    isEmergency: false,
    doctors: [
      {
        name: 'Dr. Shumaila',
        specialization: 'General Veterinary Practice',
        qualification: 'Veterinary Doctor',
        availability: 'Call to confirm',
      },
    ],
  },
];

/**
 * Names of the made-up sample clinics used in earlier versions. The seed
 * removes them (and their sample appointments) so only real listings stay.
 */
export const LEGACY_SAMPLE_CLINIC_NAMES = [
  'Pets & Paws Veterinary Hospital',
  'Capital Exotic & Avian Care Clinic',
  'F-10 Margalla Pet Care & Emergency',
  'Chak Shahzad Farm & Companion Vets',
  'DHA Islamabad 24/7 Vet Trauma Center',
  'Bahria Paws Clinic & Grooming Lounge',
  'Chaklala Vet & Pet Diagnostic Lab',
  'Saddar Companion & Avian Dispensary',
  'Gulberg Animal Hospital & 24h ER',
  'DHA Lahore Pet Wellness & Dental',
  'Model Town Exotic & Aquatic Care',
  'Clifton SeaBreeze 24/7 Pet Emergency',
  'DHA Karachi Paws & Whiskers Clinic',
  'Gulshan Pet & Bird Hospital',
];

// Listings are managed by the demo vet account until a clinic claims them.
export const buildClinicsSeed = (vetOwnerId) =>
  CLINICS.map((clinic) => ({
    ...BASE,
    website: '',
    ...clinic,
    owner: vetOwnerId,
  }));

// Helpline entries from earlier versions whose numbers were wrong or that
// were renamed; the seed deletes them so only the checked list below is shown.
// Helplines removed from the list. The seed deletes them from the database.
// The last five are real numbers, but none is confirmed as a WhatsApp line by
// the organisation itself, and the Emergency page lists WhatsApp lines only.
// (Rescue 1122 stays on the page as the "Call Rescue 1122" button.)
export const RETIRED_HELPLINE_NAMES = [
  'PawConnect 24/7 Pet Triage Helpline',
  'CDRS Benji Project Rescue Desk',
  'Todd’s Welfare Society (TWS) Emergency',
  'Rescue 1122 Animal & Disaster Rescue',
  'Police Animal Rescue Centre (PARC) Lahore',
  'Islamabad Wildlife Management Board (IWMB)',
  'Todd’s Welfare Society (TWS)',
  'Ayesha Chundrigar Foundation (ACF) Rescue',
];

// Emergency WhatsApp lines. Each number is published by the organisation
// itself as a WhatsApp number (checked December 2026).
export const EMERGENCY_CONTACTS_SEED = [
  {
    name: 'CDRS Benji Project Rescue – Islamabad',
    category: 'city-rescue',
    city: 'Islamabad / Rawalpindi',
    // listed as "Islamabad (WhatsApp)" on cdrsbenji.org/report-rescue
    phone: '0310 5049720',
    whatsapp: true,
    availability: 'Message first',
    description: 'Stray animal rescue ambulance and shelter, Gulberg Greens, Islamabad.',
    order: 1,
  },
  {
    name: 'CDRS Benji Project Rescue – Karachi',
    category: 'city-rescue',
    city: 'Karachi',
    // listed as "Karachi (WhatsApp)" on cdrsbenji.org/report-rescue
    phone: '0300 2246736',
    whatsapp: true,
    availability: 'Message first',
    description: 'Stray animal rescue ambulance and shelter in Karachi.',
    order: 2,
  },
  {
    name: 'PetXpress Pet Hospital – DHA Phase 3',
    category: 'vet-hospital',
    city: 'Lahore',
    // "Call or WhatsApp" number on petxpress.pk; branch open 24/7
    phone: '0305 8883494',
    whatsapp: true,
    availability: '24/7',
    description: '24-hour pet hospital and emergency care, 80 Y Block, DHA Phase 3, Lahore.',
    order: 3,
  },
  {
    name: 'PetXpress Pet Hospital – Lake City',
    category: 'vet-hospital',
    city: 'Lahore',
    // "Call or WhatsApp" number on petxpress.pk; branch open 24/7
    phone: '0331 8883494',
    whatsapp: true,
    availability: '24/7',
    description: '24-hour pet hospital and emergency care in Lake City, Lahore.',
    order: 4,
  },
];

