const IMG_RESCUE =
  '/images/stray-dog-drain.jpg';
const IMG_DOG =
  '/images/injured-dog-iv.jpg';
const IMG_CAT =
  '/images/cat-family.jpg';
const IMG_BEAGLE =
  '/images/beagle.jpg';
const IMG_PUPPY =
  '/images/pup-bernese.jpg';
const IMG_VET =
  '/images/vet-hospital-petcura.jpg';

export const buildRescuesSeed = ({ ownerUser, rescuerUser, clinicDoc }) => [
  {
    reporter: ownerUser._id,
    animalType: 'dog',
    estimatedAge: '1–2 years',
    gender: 'male',
    photos: [IMG_RESCUE, IMG_VET],
    location: {
      type: 'Point',
      coordinates: [73.0124, 33.6949],
      address: 'Near F-10 Markaz Service Road, Islamabad',
      city: 'Islamabad',
    },
    description:
      'Friendly caramel street dog limping on front right paw near the park entrance. Conscious and accepting water.',
    condition: 'injured',
    urgency: 'critical',
    dateTime: new Date(Date.now() - 3 * 3600 * 1000),
    reporterContact: {
      name: ownerUser.name,
      phone: ownerUser.phone,
      email: ownerUser.email,
    },
    status: 'at-vet-clinic',
    assignedRescuer: rescuerUser._id,
    assignedClinic: clinicDoc?._id,
    statusHistory: [
      {
        status: 'reported',
        note: 'Initial sighting reported near F-10 park.',
        updatedBy: ownerUser._id,
        updatedByName: ownerUser.name,
        at: new Date(Date.now() - 3 * 3600 * 1000),
      },
      {
        status: 'rescuer-assigned',
        note: 'Field rescuer dispatched with carrier.',
        updatedBy: rescuerUser._id,
        updatedByName: rescuerUser.name,
        at: new Date(Date.now() - 2.5 * 3600 * 1000),
      },
      {
        status: 'transported',
        note: 'Safely secured and en route to Pets & Paws Hospital.',
        updatedBy: rescuerUser._id,
        updatedByName: rescuerUser.name,
        at: new Date(Date.now() - 2 * 3600 * 1000),
      },
      {
        status: 'at-vet-clinic',
        note: 'X-ray shows minor paw sprain; bandaged and resting.',
        updatedBy: rescuerUser._id,
        updatedByName: rescuerUser.name,
        at: new Date(Date.now() - 1 * 3600 * 1000),
        photo: IMG_VET,
      },
    ],
    updates: [
      {
        text: 'X-ray confirmed no fracture! Pain meds and bandage applied.',
        photo: IMG_VET,
        author: rescuerUser._id,
        authorName: rescuerUser.name,
        authorRole: 'rescuer',
        createdAt: new Date(Date.now() - 45 * 60 * 1000),
      },
    ],
    donation: {
      target: 18000,
      collected: 11500,
      treatmentRequired: 'X-ray, bandage dressing, antibiotics & 5-day boarding',
    },
    isApproved: true,
  },
  {
    reporter: ownerUser._id,
    animalType: 'cat',
    estimatedAge: '3 months',
    gender: 'female',
    photos: [IMG_CAT],
    location: {
      type: 'Point',
      coordinates: [73.0475, 33.6667],
      address: 'Street 12, G-11/3 Drainage Culvert, Islamabad',
      city: 'Islamabad',
    },
    description:
      'Tiny tabby kitten heard meowing inside a covered storm drain. Needs gentle extraction and warm blanket.',
    condition: 'trapped-or-in-danger',
    urgency: 'high',
    dateTime: new Date(Date.now() - 50 * 60 * 1000),
    reporterContact: {
      name: ownerUser.name,
      phone: ownerUser.phone,
      email: ownerUser.email,
    },
    status: 'reported',
    statusHistory: [
      {
        status: 'reported',
        note: 'Reported near G-11/3 street corner.',
        updatedBy: ownerUser._id,
        updatedByName: ownerUser.name,
        at: new Date(Date.now() - 50 * 60 * 1000),
      },
    ],
    updates: [],
    donation: {
      target: 8000,
      collected: 2500,
      treatmentRequired: 'Rescue extraction, deworming & kitten milk replacer',
    },
    isApproved: true,
  },
  {
    reporter: rescuerUser._id,
    animalType: 'dog',
    estimatedAge: '2 years',
    gender: 'male',
    photos: [IMG_BEAGLE],
    location: {
      type: 'Point',
      coordinates: [73.058, 33.7204],
      address: 'Jinnah Super Market Parking, F-7, Islamabad',
      city: 'Islamabad',
    },
    description:
      'Well-groomed beagle wearing a faded blue nylon collar without a phone tag, wandering near cafes looking lost.',
    condition: 'lost-looking-pet',
    urgency: 'medium',
    dateTime: new Date(Date.now() - 6 * 3600 * 1000),
    reporterContact: {
      name: rescuerUser.name,
      phone: rescuerUser.phone,
      email: rescuerUser.email,
    },
    status: 'rescuer-assigned',
    assignedRescuer: rescuerUser._id,
    statusHistory: [
      {
        status: 'reported',
        note: 'Found wandering safely near Jinnah Super.',
        updatedBy: rescuerUser._id,
        updatedByName: rescuerUser.name,
        at: new Date(Date.now() - 6 * 3600 * 1000),
      },
      {
        status: 'rescuer-assigned',
        note: 'Held safely in temporary foster while checking Lost & Found posts.',
        updatedBy: rescuerUser._id,
        updatedByName: rescuerUser.name,
        at: new Date(Date.now() - 5 * 3600 * 1000),
      },
    ],
    updates: [
      {
        text: 'Dog is fed, calm, and safe indoors. Checking for microchip tomorrow morning.',
        author: rescuerUser._id,
        authorName: rescuerUser.name,
        authorRole: 'rescuer',
        createdAt: new Date(Date.now() - 4 * 3600 * 1000),
      },
    ],
    donation: { target: 0, collected: 0 },
    isApproved: true,
  },
  {
    reporter: rescuerUser._id,
    animalType: 'dog',
    estimatedAge: '4 months',
    gender: 'female',
    photos: [IMG_PUPPY, IMG_DOG],
    location: {
      type: 'Point',
      coordinates: [73.121, 33.548],
      address: 'Phase 4 Civic Center, Bahria Town, Rawalpindi',
      city: 'Rawalpindi',
    },
    description:
      'Mother dog with two healthy puppies sheltered behind a market wall. Rescued and vaccinated.',
    condition: 'mother-with-babies',
    urgency: 'low',
    dateTime: new Date(Date.now() - 6 * 86400000),
    reporterContact: {
      name: rescuerUser.name,
      phone: rescuerUser.phone,
      email: rescuerUser.email,
    },
    status: 'resolved',
    assignedRescuer: rescuerUser._id,
    statusHistory: [
      {
        status: 'reported',
        note: 'Family spotted behind Bahria Phase 4.',
        updatedBy: rescuerUser._id,
        updatedByName: rescuerUser.name,
        at: new Date(Date.now() - 6 * 86400000),
      },
      {
        status: 'recovering',
        note: 'Moved to Warm Paws Sanctuary foster room.',
        updatedBy: rescuerUser._id,
        updatedByName: rescuerUser.name,
        at: new Date(Date.now() - 4 * 86400000),
      },
      {
        status: 'resolved',
        note: 'Mother spayed & puppies adopted into loving homes!',
        updatedBy: rescuerUser._id,
        updatedByName: rescuerUser.name,
        at: new Date(Date.now() - 1 * 86400000),
      },
    ],
    updates: [
      {
        text: 'Happy update: All three family members are settled safely!',
        author: rescuerUser._id,
        authorName: rescuerUser.name,
        authorRole: 'rescuer',
        createdAt: new Date(Date.now() - 1 * 86400000),
      },
    ],
    donation: {
      target: 15000,
      collected: 15000,
      treatmentRequired: 'Vaccination & spay surgery',
    },
    isApproved: true,
  },
  {
    reporter: ownerUser._id,
    animalType: 'cat',
    estimatedAge: '1 year',
    gender: 'unknown',
    photos: ['/images/cats-roof.jpg'],
    location: {
      type: 'Point',
      coordinates: [74.349, 31.511],
      address: 'Main Boulevard, Gulberg III, Lahore',
      city: 'Lahore',
    },
    description:
      'Abandoned Persian mix with matted fur and mild eye discharge outside a closed pet shop.',
    condition: 'abandoned',
    urgency: 'high',
    dateTime: new Date(Date.now() - 9 * 3600 * 1000),
    reporterContact: {
      name: ownerUser.name,
      phone: ownerUser.phone,
      email: ownerUser.email,
    },
    status: 'recovering',
    assignedRescuer: rescuerUser._id,
    statusHistory: [
      {
        status: 'reported',
        note: 'Reported in Gulberg III.',
        updatedBy: ownerUser._id,
        updatedByName: ownerUser.name,
        at: new Date(Date.now() - 9 * 3600 * 1000),
      },
      {
        status: 'recovering',
        note: 'Eye drops started and sanitary grooming done.',
        updatedBy: rescuerUser._id,
        updatedByName: rescuerUser.name,
        at: new Date(Date.now() - 2 * 3600 * 1000),
      },
    ],
    updates: [],
    donation: {
      target: 12000,
      collected: 7200,
      treatmentRequired: 'Sanitary shave, eye ointment & blood panel',
    },
    isApproved: true,
  },
];

