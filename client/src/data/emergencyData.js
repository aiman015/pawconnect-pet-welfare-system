// Shown only when the server cannot be reached.
// Emergency WhatsApp lines (same as the server seed), used when offline.
export const FALLBACK_EMERGENCY_HELPLINES = [
  {
    name: 'CDRS Benji Project Rescue – Islamabad',
    category: 'city-rescue',
    city: 'Islamabad / Rawalpindi',
    phone: '0310 5049720',
    whatsapp: true,
    availability: 'Message first',
    description: 'Stray animal rescue ambulance and shelter, Gulberg Greens, Islamabad.',
  },
  {
    name: 'CDRS Benji Project Rescue – Karachi',
    category: 'city-rescue',
    city: 'Karachi',
    phone: '0300 2246736',
    whatsapp: true,
    availability: 'Message first',
    description: 'Stray animal rescue ambulance and shelter in Karachi.',
  },
  {
    name: 'PetXpress Pet Hospital – DHA Phase 3',
    category: 'vet-hospital',
    city: 'Lahore',
    phone: '0305 8883494',
    whatsapp: true,
    availability: '24/7',
    description: '24-hour pet hospital and emergency care, 80 Y Block, DHA Phase 3, Lahore.',
  },
  {
    name: 'PetXpress Pet Hospital – Lake City',
    category: 'vet-hospital',
    city: 'Lahore',
    phone: '0331 8883494',
    whatsapp: true,
    availability: '24/7',
    description: '24-hour pet hospital and emergency care in Lake City, Lahore.',
  },
];

// Real 24/7 clinics (same listings as the server seed), used offline only.
export const FALLBACK_EMERGENCY_CLINICS = [
  {
    _id: 'offline-er-1',
    name: 'Animals Oasis Hospital',
    city: 'Islamabad',
    area: 'Jeddah Town / DHA Phase II',
    address: 'Plot 12, Jeddah Town, opposite Giga Mall, GT Road, Islamabad',
    phone: '',
    isEmergency: true,
    location: { coordinates: [73.1605, 33.5205] },
  },
  {
    _id: 'offline-er-2',
    name: 'UVAS Pet Centre',
    city: 'Lahore',
    area: 'Outfall Road / Civil Lines',
    address:
      'University of Veterinary & Animal Sciences, Shaykh Abdul Qadir Jilani (Outfall) Road, Lahore',
    phone: '+92 42 99211374',
    website: 'https://www.uvas.edu.pk/centers/pet-center/',
    isEmergency: true,
    location: { coordinates: [74.3108, 31.5745] },
  },
  {
    _id: 'offline-er-3',
    name: 'PetXpress – DHA Phase 3',
    city: 'Lahore',
    area: 'DHA Phase 3',
    address: '80 Y Block, DHA Phase 3, Lahore',
    phone: '0305 8883494',
    website: 'https://www.petxpress.pk',
    isEmergency: true,
    location: { coordinates: [74.379, 31.4775] },
  },
  {
    _id: 'offline-er-4',
    name: 'RPK Critter Care & Animal Hospital',
    city: 'Karachi',
    area: 'DHA',
    address: 'Defence Housing Authority (DHA), Karachi',
    phone: '',
    isEmergency: true,
    location: { coordinates: [67.065, 24.807] },
  },
];

export const EMERGENCY_CHECKLISTS = {
  firstAid: {
    title: 'Basic Emergency First-Aid Checklist',
    items: [
      'Stay calm and speak softly; injured pets may snap out of pain or fear',
      'Check breathing and airway without placing fingers directly between jaws',
      'Apply gentle direct pressure with clean sterile gauze on active bleeding',
      'Keep the pet warm with a light blanket (unless experiencing heatstroke)',
      'For suspected poisoning, DO NOT induce vomiting unless a vet explicitly instructs',
      'Call the nearest 24/7 emergency vet clinic before arriving so triage prepares',
    ],
  },
  transport: {
    title: 'Safe Transport Checklist',
    items: [
      'Place cats, rabbits, birds, and small dogs inside a latched hard carrier',
      'Use a flat board or firm blanket sling as a stretcher for spinal/leg trauma',
      'Keep carrier level and strapped with a seatbelt during vehicle transit',
      'Line carrier bottom with clean absorbent towels or puppy pads',
      'Ensure gentle airflow—avoid direct hot sun or freezing AC vents',
    ],
  },
  evacuation: {
    title: 'Pet Evacuation Checklist',
    items: [
      'Collar/harness with readable phone tag secured on pet before exiting',
      '72-hour supply of species food and sealed bottled drinking water',
      'Spare leash, portable travel bowls, and familiar comfort blanket',
      'Portable litter pan/waste bags and paper towels',
      'Daily prescription medications (minimum 5-day reserve)',
    ],
  },
  documents: {
    title: 'Important Documents Checklist',
    items: [
      'Printed & phone-saved vaccination certificate (Rabies / core boosters)',
      'Recent medical conditions, allergies, and current medication dosage card',
      'Recent clear photo of your pet for ID verification if separated',
      'Microchip number & registration contact (if microchipped)',
      'Primary veterinarian and emergency backup contact phone numbers',
    ],
  },
};

export const SUPPLIES_BY_SPECIES = {
  dog: [
    'Sturdy leash, Y-harness, and basket muzzle (for pain safety)',
    '3-day dry food + collapsible water bowl',
    'Digital thermometer, gauze rolls, antiseptic wipes, and vet wrap',
    'Large absorbent blanket for shock/stretcher transport',
  ],
  cat: [
    'Top-opening hard carrier lined with familiar towel',
    '3-day wet/dry food pouches + bottled water',
    'Compact travel litter box + small scoop + zip-bag litter',
    'Calm dark breathable cover for carrier in busy ER rooms',
  ],
  rabbit: [
    'Hard carrier with non-slip cotton towel (never bare plastic)',
    'Emergency Critical Care herbivore powder + feeding syringes',
    'Fresh Timothy hay, watery leafy greens, and water dish',
    'Wrapped cool pack for heat-stress prevention',
  ],
  bird: [
    'Small ventilated travel cage with low secure perch',
    'Cornstarch or styptic powder (for broken blood feathers)',
    '3-day avian pellets + moist cucumber/apple slices for transit water',
    'Breathable dark cover to calm flight panic',
  ],
  fish: [
    'Battery-powered air pump + extra batteries & air stone',
    'Water conditioner (dechlorinator) & ammonia test strips',
    'Clean insulated bucket or breathable fish transport bags',
  ],
  hamster: [
    'Ventilated small-pet carrier with familiar paper bedding',
    'Seed/pellet mix + cucumber cubes for safe hydration',
    'Warm fleece wrap to prevent dangerous chilling',
  ],
  turtle: [
    'Ventilated tote lined with damp (not soaked) soft towels',
    'Bottled water + water conditioner + spare hand warmer',
    'Recent water temp & UVB bulb schedule notes for reptile vet',
  ],
  other: [
    'Secure ventilated travel carrier with absorbent liner',
    '72-hour species-specific food, clean water, and vet records',
    'Thermal blanket and emergency vet phone number',
  ],
};

