export const FALLBACK_EMERGENCY_HELPLINES = [
  {
    name: 'PawConnect 24/7 Pet Triage Helpline',
    category: 'national',
    city: 'National',
    phone: '+92 51 111-729-227',
    availability: '24/7',
    description: 'Immediate guidance to nearest emergency veterinary clinic & first-aid steps.',
  },
  {
    name: 'Rescue 1122 Animal & Disaster Rescue',
    category: 'national',
    city: 'National',
    phone: '1122',
    availability: '24/7',
    description: 'Emergency dispatch for trapped or injured animals in urban hazards.',
  },
  {
    name: 'Islamabad Wildlife Management Board (IWMB)',
    category: 'wildlife',
    city: 'Islamabad',
    phone: '+92 51 9241510',
    availability: '24/7 Hotline',
    description: 'Injured native birds, turtles, and wildlife in ICT.',
  },
  {
    name: 'CDRS Benji Project Rescue Desk',
    category: 'city-rescue',
    city: 'Islamabad / Rawalpindi',
    phone: '+92 300 5002377',
    availability: '08:00–22:00',
    description: 'Stray animal rescue and trauma transport.',
  },
];

export const FALLBACK_EMERGENCY_CLINICS = [
  {
    _id: 'offline-er-1',
    name: 'Pets & Paws Veterinary Hospital',
    city: 'Islamabad',
    area: 'F-7 Markaz',
    address: 'Plot 14, Street 22, F-7 Markaz, Islamabad',
    phone: '+92 51 2654321',
    isEmergency: true,
    location: { coordinates: [73.0551, 33.7215] },
  },
  {
    _id: 'offline-er-2',
    name: 'Gulberg Animal Hospital & 24h ER',
    city: 'Lahore',
    area: 'Gulberg III',
    address: '42-B Main Boulevard, Gulberg III, Lahore',
    phone: '+92 42 35761122',
    isEmergency: true,
    location: { coordinates: [74.3487, 31.5102] },
  },
  {
    _id: 'offline-er-3',
    name: 'Clifton SeaBreeze 24/7 Pet Emergency',
    city: 'Karachi',
    area: 'Clifton Block 5',
    address: 'Plot 18, Block 5, Clifton, Karachi',
    phone: '+92 21 35831199',
    isEmergency: true,
    location: { coordinates: [67.0289, 24.8138] },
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

