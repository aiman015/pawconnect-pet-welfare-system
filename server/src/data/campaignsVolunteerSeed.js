
const daysFromNow = (days) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000);

export const buildCampaignsSeed = ({
  shelterUser,
  rescuerUser,
  rescueCases = [],
}) => {
  const injuredDogCase =
    rescueCases.find((r) => r.urgency === 'critical' || r.urgency === 'high') ||
    rescueCases[0];
  const kittenCase = rescueCases[1] || null;

  return [
    {
      createdBy: rescuerUser._id,
      linkedRescueCase: injuredDogCase?._id,
      title: 'Orthopedic Fracture Surgery for Bruno',
      petName: 'Bruno',
      photo: '/images/feeding-strays.jpg',
      story:
        'Bruno was rescued near Margalla Road with a fractured hind leg after a roadside accident. He is safe at our partner vet clinic and urgently needs orthopedic pinning plus two weeks of pain-management boarding.',
      treatmentRequired:
        'Hind-leg X-rays, orthopedic pin fixation surgery & 14-day recovery meds',
      category: 'surgery',
      targetAmount: 45000,
      collectedAmount: 31500,
      donorCount: 9,
      deadline: daysFromNow(10),
      status: 'active',
      isApproved: true,
    },
    {
      createdBy: shelterUser._id,
      linkedRescueCase: kittenCase?._id,
      title: 'Neonatal Kitten Formula & Incubator Care',
      petName: 'Mochi & Siblings (4 Kittens)',
      photo: '/images/cat-family.jpg',
      story:
        'Four 3-week-old kittens were found sheltered behind a market stall in F-10. They require round-the-clock kitten milk replacer (KMR), heating pads, and mild antibiotic eye drops until ready for weaning.',
      treatmentRequired:
        'KMR formula tins, feeding syringes, eye ointment & first deworming',
      category: 'emergency-rescue',
      targetAmount: 22000,
      collectedAmount: 16500,
      donorCount: 6,
      deadline: daysFromNow(7),
      status: 'active',
      isApproved: true,
    },
    {
      createdBy: shelterUser._id,
      title: 'Winter Kennel Blankets & Nutritious Kibble Drive',
      petName: '38 Shelter Dogs & Cats',
      photo: '/images/shelter-volunteer.jpg',
      story:
        'Paws & Haven Shelter Islamabad is stocking up on hypoallergenic dry kibble, warm fleece kennel blankets, and stainless feeding bowls for 38 recovering strays this season.',
      treatmentRequired:
        '15x 15kg dry food sacks, 40 fleece blankets & disinfectant supplies',
      category: 'supplies',
      targetAmount: 60000,
      collectedAmount: 42000,
      donorCount: 14,
      deadline: daysFromNow(18),
      status: 'active',
      isApproved: true,
    },
    {
      createdBy: shelterUser._id,
      title: 'Community Rabies & Parvo Vaccination Camp',
      petName: 'Rawalpindi & Islamabad Strays',
      photo: '/images/injured-dog-iv.jpg',
      story:
        'Sponsor preventive 5-in-1 and anti-rabies vaccination doses administered by partner veterinarians for free-roaming community dogs and newly rescued shelter animals.',
      treatmentRequired:
        '50 Rabies + DHPPiL vaccine vials, cold-chain coolers & ear-tag records',
      category: 'vaccination',
      targetAmount: 35000,
      collectedAmount: 35000,
      donorCount: 12,
      deadline: daysFromNow(-2),
      status: 'completed',
      isApproved: true,
    },
    {
      createdBy: rescuerUser._id,
      title: 'Monthly Sponsorship: Senior Lab Shadow',
      petName: 'Shadow',
      photo: '/images/pup-bernese.jpg',
      story:
        'Shadow is a gentle 9-year-old Labrador with mild hip arthritis who thrives in calm foster care. Monthly sponsors help cover his glucosamine joint supplements and soft orthopedic diet.',
      treatmentRequired:
        'Monthly joint supplements, senior soft food & quarterly blood panel',
      category: 'monthly-sponsorship',
      targetAmount: 18000,
      collectedAmount: 9500,
      donorCount: 4,
      deadline: daysFromNow(25),
      status: 'active',
      isApproved: true,
    },
  ];
};

export const buildSampleDonations = ({
  campaigns,
  donorUser,
  ownerUser,
  adopterUser,
}) => {
  const [brunoCamp, kittenCamp, suppliesCamp, vaccineCamp, shadowCamp] =
    campaigns;

  const docs = [];
  if (brunoCamp && donorUser) {
    docs.push(
      {
        campaign: brunoCamp._id,
        donor: donorUser._id,
        donorName: donorUser.name,
        amount: 10000,
        category: 'surgery',
        message: 'Wishing Bruno a speedy orthopedic recovery!',
        isAnonymous: false,
        type: 'one-time',
        status: 'success',
        receiptNumber: 'PAW-DON-SEED-1001',
      },
      {
        campaign: brunoCamp._id,
        donor: ownerUser?._id,
        donorName: 'Anonymous Supporter',
        amount: 5000,
        category: 'medicine',
        message: 'For post-op pain relief & bandages.',
        isAnonymous: true,
        type: 'one-time',
        status: 'success',
        receiptNumber: 'PAW-DON-SEED-1002',
      }
    );
  }

  if (kittenCamp && donorUser) {
    docs.push({
      campaign: kittenCamp._id,
      donor: donorUser._id,
      donorName: donorUser.name,
      amount: 6500,
      category: 'emergency-rescue',
      message: 'Keep the little kittens warm and fed!',
      isAnonymous: false,
      type: 'one-time',
      suppliesItems: [
        { item: 'KMR Kitten Milk Replacer Tin', quantity: 2 },
        { item: 'Micro-fleece Heating Pad', quantity: 2 },
      ],
      status: 'success',
      receiptNumber: 'PAW-DON-SEED-1003',
    });
  }

  if (suppliesCamp && donorUser) {
    docs.push({
      campaign: suppliesCamp._id,
      donor: donorUser._id,
      donorName: donorUser.name,
      amount: 12000,
      category: 'supplies',
      message: 'Donating winter blankets and two kibble bags.',
      isAnonymous: false,
      type: 'one-time',
      suppliesItems: [
        { item: '15kg Adult Dog Kibble', quantity: 2 },
        { item: 'Warm Kennel Fleece Blanket', quantity: 5 },
      ],
      status: 'success',
      receiptNumber: 'PAW-DON-SEED-1004',
    });
  }

  if (shadowCamp && donorUser) {
    docs.push({
      campaign: shadowCamp._id,
      donor: donorUser._id,
      donorName: donorUser.name,
      amount: 4500,
      category: 'monthly-sponsorship',
      message: 'Monthly pledge for sweet senior Shadow.',
      isAnonymous: false,
      type: 'monthly',
      status: 'success',
      receiptNumber: 'PAW-DON-SEED-1005',
    });
  }

  if (vaccineCamp && adopterUser) {
    docs.push({
      campaign: vaccineCamp._id,
      donor: adopterUser._id,
      donorName: adopterUser.name,
      amount: 5000,
      category: 'vaccination',
      message: 'Happy to see community dogs protected!',
      isAnonymous: false,
      type: 'one-time',
      status: 'success',
      receiptNumber: 'PAW-DON-SEED-1006',
    });
  }

  return docs;
};

export const buildVolunteerOpportunitiesSeed = ({
  shelterUser,
  rescuerUser,
  volunteerUser,
}) => [
  {
    postedBy: rescuerUser._id,
    title: 'Weekend Clinic Transport Relay (F-10 to G-8 Vet)',
    type: 'transport-to-clinic',
    description:
      'Safely transport 2 recovering stray pups in padded carriers from F-10 foster home to Pets & Paws Vet for follow-up bandage changes.',
    location: {
      city: 'Islamabad',
      area: 'F-10 Markaz',
      address: 'Meet near F-10 Veterinary Intake Point',
    },
    date: daysFromNow(3),
    estimatedHours: 3,
    requiredVolunteers: 2,
    volunteers: volunteerUser ? [volunteerUser._id] : [],
    completedVolunteers: [],
    status: 'open',
    urgency: 'high',
  },
  {
    postedBy: shelterUser._id,
    title: 'Evening Stray Feeding Route — Sector E-8 & Margalla Trail',
    type: 'feeding-strays',
    description:
      'Distribute pre-packed kibble and clean water refills at 6 designated stray feeding stations. Flashlights and reflective vests provided.',
    location: {
      city: 'Islamabad',
      area: 'E-8 / Naval Complex',
      address: 'E-8 Gate 2 Community Park',
    },
    date: daysFromNow(2),
    estimatedHours: 2,
    requiredVolunteers: 4,
    volunteers: [],
    completedVolunteers: [],
    status: 'open',
    urgency: 'medium',
  },
  {
    postedBy: shelterUser._id,
    title: 'Adoption Meet-and-Greet & Pet Photography Booth',
    type: 'pet-photography',
    description:
      'Capture warm portraits of 10 adoptable dogs and cats during our Saturday adoption showcase and help greet prospective adopter families.',
    location: {
      city: 'Islamabad',
      area: 'F-6 Super Market',
      address: 'Paws & Haven Courtyard Lawn',
    },
    date: daysFromNow(5),
    estimatedHours: 4,
    requiredVolunteers: 5,
    volunteers: [],
    completedVolunteers: [],
    status: 'open',
    urgency: 'medium',
  },
  {
    postedBy: shelterUser._id,
    title: 'Kennel Sanitization & Cozy Bedding Refresh',
    type: 'shelter-cleaning',
    description:
      'Help deep-clean recovery kennels with pet-safe disinfectant, wash water bowls, and lay out fresh winter fleece bedding.',
    location: {
      city: 'Rawalpindi',
      area: 'Chaklala Scheme III',
      address: 'Bahria Rescue Annex Road',
    },
    date: daysFromNow(4),
    estimatedHours: 3.5,
    requiredVolunteers: 6,
    volunteers: [],
    completedVolunteers: [],
    status: 'open',
    urgency: 'low',
  },
  {
    postedBy: rescuerUser._id,
    title: '7-Day Post-Surgery Quiet Foster Care (Cat)',
    type: 'foster-care',
    description:
      'Host a calm spayed tabby cat in a spare quiet room for 7 days post-surgery. Food, litter, carrier, and vet follow-up are fully covered.',
    location: {
      city: 'Islamabad',
      area: 'G-11 Sector',
      address: 'G-11/3 Rescue Coordinator Hub',
    },
    date: daysFromNow(1),
    estimatedHours: 6,
    requiredVolunteers: 1,
    volunteers: [],
    completedVolunteers: [],
    status: 'open',
    urgency: 'high',
  },
  {
    postedBy: shelterUser._id,
    title: 'University Campus Pet Welfare Awareness Stall',
    type: 'social-media-awareness',
    description:
      'Set up an informational PawConnect desk distributing basic pet care checklists, lost-pet QR flyers, and fundraising QR posters.',
    location: {
      city: 'Lahore',
      area: 'Gulberg III',
      address: 'Liberty Community Lawn',
    },
    date: daysFromNow(9),
    estimatedHours: 4,
    requiredVolunteers: 4,
    volunteers: [],
    completedVolunteers: [],
    status: 'open',
    urgency: 'low',
  },
];

