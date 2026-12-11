import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Pet from '../models/Pet.js';
import CareGuide from '../models/CareGuide.js';
import CareTask from '../models/CareTask.js';
import Clinic from '../models/Clinic.js';
import Appointment from '../models/Appointment.js';
import EmergencyContact from '../models/EmergencyContact.js';
import RescueCase from '../models/RescueCase.js';
import LostFoundPost from '../models/LostFoundPost.js';
import AdoptablePet from '../models/AdoptablePet.js';
import Campaign from '../models/Campaign.js';
import Donation from '../models/Donation.js';
import VolunteerOpportunity from '../models/VolunteerOpportunity.js';
import VolunteerProfile from '../models/VolunteerProfile.js';
import ContentFlag from '../models/ContentFlag.js';
import AuditLog from '../models/AuditLog.js';
import CARE_GUIDES_SEED from '../data/careGuidesData.js';
import {
  buildClinicsSeed,
  LEGACY_SAMPLE_CLINIC_NAMES,
  RETIRED_HELPLINE_NAMES,
  EMERGENCY_CONTACTS_SEED,
} from '../data/clinicsSeedData.js';
import { buildRescuesSeed } from '../data/rescuesSeedData.js';
import {
  buildAdoptablePetsSeed,
  buildLostFoundSeed,
} from '../data/communitySeedData.js';
import {
  buildCampaignsSeed,
  buildSampleDonations,
  buildVolunteerOpportunitiesSeed,
} from '../data/campaignsVolunteerSeed.js';
import { syncPetCareStats } from './careTaskHelpers.js';

const DEMO_USERS = [
  {
    name: 'Aiman Farooq',
    email: 'owner@pawconnect.com',
    password: 'Owner@123',
    role: 'owner',
    phone: '+92 300 1112233',
    city: 'Islamabad',
    area: 'E-8 / Naval Complex',
    bio: 'Dog and tabby cat parent keeping vaccinations, walks, and cozy routines on schedule.',
    isVerified: true,
    isActive: true,
  },
  {
    name: 'Arhama Tariq',
    email: 'adopter@pawconnect.com',
    password: 'Adopter@123',
    role: 'adopter',
    phone: '+92 301 2223344',
    city: 'Islamabad',
    area: 'F-10 Markaz',
    bio: 'Looking to adopt or foster a gentle indoor companion.',
    isVerified: true,
    isActive: true,
  },
  {
    name: 'Rohab Israr',
    email: 'rescuer@pawconnect.com',
    password: 'Rescuer@123',
    role: 'rescuer',
    phone: '+92 302 3334455',
    city: 'Islamabad',
    area: 'G-11 Sector',
    bio: 'Field animal rescuer responding to urgent stray injuries and trapped pets.',
    isVerified: true,
    isActive: true,
  },
  {
    name: 'Hamza Siddiqui',
    email: 'volunteer@pawconnect.com',
    password: 'Volunteer@123',
    role: 'rescuer',
    phone: '+92 303 4445566',
    city: 'Rawalpindi',
    area: 'Chaklala Scheme III',
    bio: 'Weekend volunteer helping with clinic transport, feeding drives, and foster care.',
    isVerified: true,
    isActive: true,
  },
  {
    name: 'Dr. Sana Malik (Pets & Paws Vet)',
    email: 'vet@pawconnect.com',
    password: 'Vet@1234',
    role: 'vet',
    phone: '+92 51 5556677',
    city: 'Islamabad',
    area: 'F-7 Markaz',
    bio: 'Small-animal and avian veterinarian providing preventive care and emergency triage.',
    isVerified: true,
    isActive: true,
  },
  {
    name: 'Warm Paws Sanctuary',
    email: 'shelter@pawconnect.com',
    password: 'Shelter@123',
    role: 'shelter',
    phone: '+92 51 6667788',
    city: 'Islamabad',
    area: 'Bani Gala',
    bio: 'Community rescue shelter caring for abandoned dogs, cats, rabbits, and birds.',
    isVerified: true,
    isActive: true,
  },
  {
    name: 'Zainab Raza',
    email: 'donor@pawconnect.com',
    password: 'Donor@123',
    role: 'donor',
    phone: '+92 304 7778899',
    city: 'Islamabad',
    area: 'F-6 Super Market',
    bio: 'Sponsoring emergency surgeries, vaccines, and winter shelter supplies.',
    isVerified: true,
    isActive: true,
  },
  {
    name: 'PawConnect Admin',
    email: 'admin@pawconnect.com',
    password: 'Admin@123',
    role: 'admin',
    phone: '+92 51 1117292',
    city: 'Islamabad',
    area: 'Bahria University E-8',
    bio: 'Platform administrator overseeing shelter verification, safety reports, and analytics.',
    isVerified: true,
    isActive: true,
  },
];

const buildSamplePets = (ownerUser) => [
  {
    owner: ownerUser._id,
    name: 'Milo',
    species: 'dog',
    breed: 'Golden Retriever',
    gender: 'male',
    dateOfBirth: new Date(Date.now() - 2 * 365 * 24 * 60 * 60 * 1000),
    weight: { value: 27.5, unit: 'kg' },
    color: 'Golden Honey',
    photo:
      '/images/dog-cat-play.jpg',
    vaccinationStatus: 'up_to_date',
    lastCheckupDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
    allergies: ['Chicken by-product'],
    medicalConditions: [],
    specialCare: 'Needs 40-minute morning walk and cool water after play.',
    ownerContact: {
      name: ownerUser.name,
      phone: ownerUser.phone,
      email: ownerUser.email,
    },
    emergencyContact: {
      name: 'Arhama Tariq',
      phone: '+92 301 2223344',
      relation: 'Family Backup',
    },
    vaccinations: [
      {
        name: 'Rabies Booster',
        date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
        nextDueDate: new Date(Date.now() + 275 * 24 * 60 * 60 * 1000),
        notes: 'Administered at Pets & Paws Vet F-7',
      },
      {
        name: 'DHPPiL 5-in-1',
        date: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000),
        nextDueDate: new Date(Date.now() + 245 * 24 * 60 * 60 * 1000),
        notes: 'No adverse reaction',
      },
    ],
    careStats: { completedTasks: 12, overdueTasks: 0, upcomingTasks: 2 },
  },
  {
    owner: ownerUser._id,
    name: 'Cleo',
    species: 'cat',
    breed: 'Domestic Tabby',
    gender: 'female',
    dateOfBirth: new Date(Date.now() - 18 * 30 * 24 * 60 * 60 * 1000),
    weight: { value: 4.1, unit: 'kg' },
    color: 'Warm Brown Tabby',
    photo:
      '/images/cat-white.jpg',
    vaccinationStatus: 'due_soon',
    lastCheckupDate: new Date(Date.now() - 210 * 24 * 60 * 60 * 1000),
    allergies: ['Scented clay litter'],
    medicalConditions: ['Sensitive stomach'],
    specialCare: 'Prefers wet salmon meals and unscented tofu/paper litter.',
    ownerContact: {
      name: ownerUser.name,
      phone: ownerUser.phone,
      email: ownerUser.email,
    },
    emergencyContact: {
      name: 'Dr. Sana Malik',
      phone: '+92 51 5556677',
      relation: 'Primary Vet',
    },
    vaccinations: [
      {
        name: 'FVRCP Annual Booster',
        date: new Date(Date.now() - 350 * 24 * 60 * 60 * 1000),
        nextDueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        notes: 'Due in 2 weeks',
      },
    ],
    careStats: { completedTasks: 9, overdueTasks: 1, upcomingTasks: 3 },
  },
  {
    owner: ownerUser._id,
    name: 'Clover',
    species: 'rabbit',
    breed: 'Holland Lop',
    gender: 'female',
    dateOfBirth: new Date(Date.now() - 11 * 30 * 24 * 60 * 60 * 1000),
    weight: { value: 1.6, unit: 'kg' },
    color: 'Cream & Snow White',
    photo:
      '/images/rabbit-meadow.jpg',
    vaccinationStatus: 'not_applicable',
    lastCheckupDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
    allergies: [],
    medicalConditions: [],
    specialCare: 'Unlimited Timothy hay + fresh romaine/cilantro morning & evening.',
    ownerContact: {
      name: ownerUser.name,
      phone: ownerUser.phone,
      email: ownerUser.email,
    },
    emergencyContact: {
      name: 'Arhama Tariq',
      phone: '+92 301 2223344',
      relation: 'Family Backup',
    },
    vaccinations: [],
    careStats: { completedTasks: 8, overdueTasks: 0, upcomingTasks: 1 },
  },
];

const runSeed = async () => {
  try {
    console.log('PawConnect Seed: Connecting to MongoDB...');
    await connectDB();

    const seededCredentials = [];
    let ownerUser = null;
    let adopterUser = null;
    let rescuerUser = null;
    let volunteerUser = null;
    let shelterUser = null;
    let vetUser = null;
    let donorUser = null;
    let adminUser = null;

    for (const demo of DEMO_USERS) {
      let user = await User.findOne({ email: demo.email }).select('+password');
      if (!user) {
        user = new User(demo);
        await user.save();
        seededCredentials.push({ ...demo, status: 'created' });
      } else {
        user.name = demo.name;
        user.role = demo.role;
        user.phone = demo.phone;
        user.city = demo.city;
        user.area = demo.area;
        user.bio = demo.bio;
        user.isVerified = demo.isVerified;
        user.isActive = demo.isActive;
        user.password = demo.password;
        await user.save();
        seededCredentials.push({ ...demo, status: 'updated' });
      }
      if (demo.role === 'owner') ownerUser = user;
      if (demo.role === 'adopter') adopterUser = user;
      if (demo.email === 'rescuer@pawconnect.com') rescuerUser = user;
      if (demo.email === 'volunteer@pawconnect.com') volunteerUser = user;
      if (demo.role === 'shelter') shelterUser = user;
      if (demo.role === 'vet') vetUser = user;
      if (demo.role === 'donor') donorUser = user;
      if (demo.role === 'admin') adminUser = user;
    }

    if (adopterUser && !adopterUser.adoptionPreferences?.preferredSpecies) {
      adopterUser.adoptionPreferences = {
        preferredSpecies: 'dog',
        livingType: 'apartment',
        familyMembers: 3,
        hasChildren: true,
        otherPets: 'none',
        experienceLevel: 'some-experience',
        hoursAvailablePerDay: 3,
        monthlyBudget: 8000,
        preferredSize: 'medium',
        preferredTemperament: 'gentle',
      };
      await adopterUser.save();
    }

    // Seed Care Guides (7 species)
    for (const guide of CARE_GUIDES_SEED) {
      await CareGuide.findOneAndUpdate(
        { species: guide.species },
        guide,
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }
    console.log(`Seeded ${CARE_GUIDES_SEED.length} species Care Guides.`);

    // Seed starter pets & care tasks for demo owner if none exist
    if (ownerUser) {
      let existingPets = await Pet.find({
        owner: ownerUser._id,
        isActive: true,
      });
      if (existingPets.length === 0) {
        const samples = buildSamplePets(ownerUser);
        for (const p of samples) {
          await Pet.create(p);
        }
        existingPets = await Pet.find({
          owner: ownerUser._id,
          isActive: true,
        });
        console.log(`Seeded ${samples.length} sample pets for ${ownerUser.email}.`);
      }

      const existingTaskCount = await CareTask.countDocuments({
        owner: ownerUser._id,
      });
      if (existingTaskCount === 0 && existingPets.length > 0) {
        const now = new Date();
        const dayOffset = (d) =>
          new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12, 0, 0, 0);

        const milo = existingPets.find((p) => p.name === 'Milo') || existingPets[0];
        const cleo = existingPets.find((p) => p.name === 'Cleo') || existingPets[0];
        const clover = existingPets.find((p) => p.name === 'Clover') || existingPets[0];

        const sampleTasks = [
          {
            owner: ownerUser._id,
            pet: milo._id,
            title: 'Morning balanced kibble & hydration',
            category: 'feeding',
            frequency: 'daily',
            dueDate: dayOffset(0),
            time: '08:00',
            status: 'completed',
            completedAt: now,
            completionHistory: [{ date: now }],
            notes: 'Finished entire bowl happily',
          },
          {
            owner: ownerUser._id,
            pet: milo._id,
            title: 'Evening park walk (40 mins)',
            category: 'walking',
            frequency: 'daily',
            dueDate: dayOffset(0),
            time: '23:30',
            status: 'pending',
            notes: 'Bring water bottle & leash',
          },
          {
            owner: ownerUser._id,
            pet: cleo._id,
            title: 'Deworming chewable tablet',
            category: 'deworming',
            frequency: 'monthly',
            dueDate: dayOffset(-1),
            time: '10:00',
            status: 'overdue',
            notes: 'Mix with wet salmon meal',
          },
          {
            owner: ownerUser._id,
            pet: cleo._id,
            title: 'FVRCP annual booster vet visit',
            category: 'vaccination',
            frequency: 'once',
            dueDate: dayOffset(3),
            time: '15:00',
            status: 'pending',
            notes: 'Pets & Paws Vet Clinic F-7',
          },
          {
            owner: ownerUser._id,
            pet: clover._id,
            title: 'Fresh Timothy hay & romaine top-up',
            category: 'feeding',
            frequency: 'daily',
            dueDate: dayOffset(1),
            time: '09:00',
            status: 'pending',
            notes: 'Check water bowl cleanliness',
          },
          {
            owner: ownerUser._id,
            pet: clover._id,
            title: 'Litter tray paper pellet refresh',
            category: 'cleaning',
            frequency: 'daily',
            dueDate: dayOffset(-1),
            time: '19:00',
            status: 'completed',
            completedAt: dayOffset(-1),
            completionHistory: [{ date: dayOffset(-1) }],
          },
        ];

        await CareTask.insertMany(sampleTasks);
        await Promise.all(existingPets.map((p) => syncPetCareStats(p._id)));
        console.log(`Seeded ${sampleTasks.length} sample Care Tasks.`);
      }
    }

    // Veterinary clinics: real listings from public sources.
    // Runs on every seed, so an existing database is brought up to date:
    //  1. old made-up sample clinics (and their sample appointments) are removed
    //  2. each real clinic is added, or its listing details refreshed by name
    //     (reviews and ratings left by users are kept)
    if (vetUser) {
      const legacy = await Clinic.find({
        name: { $in: LEGACY_SAMPLE_CLINIC_NAMES },
      }).select('_id');
      if (legacy.length > 0) {
        const legacyIds = legacy.map((c) => c._id);
        await Appointment.deleteMany({ clinic: { $in: legacyIds } });
        await RescueCase.updateMany(
          { assignedClinic: { $in: legacyIds } },
          { $unset: { assignedClinic: '' } }
        );
        await Clinic.deleteMany({ _id: { $in: legacyIds } });
        console.log(`Removed ${legacy.length} old sample clinics.`);
      }

      const clinicDocs = buildClinicsSeed(vetUser._id);
      let added = 0;
      let refreshed = 0;
      for (const doc of clinicDocs) {
        const { reviews, rating, numReviews, ...listing } = doc;
        const existing = await Clinic.findOne({ name: doc.name });
        if (existing) {
          Object.assign(existing, listing);
          await existing.save();
          refreshed += 1;
        } else {
          await Clinic.create(doc);
          added += 1;
        }
      }
      console.log(
        `Veterinary clinics: ${added} added, ${refreshed} refreshed (${clinicDocs.length} real listings).`
      );

      // Starter appointments for the demo owner, only if they have none yet.
      if (ownerUser) {
        const existingAppts = await Appointment.countDocuments({ user: ownerUser._id });
        const ownerPets = await Pet.find({ owner: ownerUser._id, isActive: true });
        const milo = ownerPets.find((p) => p.name === 'Milo') || ownerPets[0];
        const cleo = ownerPets.find((p) => p.name === 'Cleo') || ownerPets[0];
        const primaryClinic = await Clinic.findOne({ name: "Dr. Rana's Pet Care Center" });

        if (existingAppts === 0 && primaryClinic && milo) {
          const inDays = (n) => {
            const d = new Date();
            d.setDate(d.getDate() + n);
            d.setHours(0, 0, 0, 0);
            return d;
          };
          await Appointment.insertMany([
            {
              clinic: primaryClinic._id,
              doctor: 'Dr. Akmal M. Rana',
              user: ownerUser._id,
              pet: cleo?._id || milo._id,
              date: inDays(3),
              time: '11:30',
              reason: 'Annual vaccination booster & wellness check',
              status: 'pending',
            },
            {
              clinic: primaryClinic._id,
              doctor: 'Any Available Doctor',
              user: ownerUser._id,
              pet: milo._id,
              date: inDays(7),
              time: '16:00',
              reason: 'Dental check & routine physical exam',
              status: 'confirmed',
              vetResponseNote: 'Confirmed! Please arrive 10 minutes early.',
            },
          ]);
          console.log('Seeded 2 sample veterinary appointments.');
        }
      }
    }

    // Older databases: give listings that shared a photo their own picture.
    await AdoptablePet.updateOne(
      { name: 'Mochi', photos: ['/images/cats-roof.jpg', '/images/cat-white.jpg'] },
      { $set: { photos: ['/images/cat-ragdoll.jpg'] } }
    );
    await AdoptablePet.updateOne(
      { name: 'Bella', photos: ['/images/dog-cat-play.jpg', '/images/pup-bernese.jpg'] },
      { $set: { photos: ['/images/dog-cat-play.jpg'] } }
    );
    await RescueCase.updateOne(
      { animalType: 'cat', estimatedAge: '1 year', photos: ['/images/cat-family.jpg'] },
      { $set: { photos: ['/images/cats-roof.jpg'] } }
    );

    // Emergency helplines: remove retired placeholder numbers, then add or
    // refresh each helpline by name.
    await EmergencyContact.deleteMany({ name: { $in: RETIRED_HELPLINE_NAMES } });
    for (const line of EMERGENCY_CONTACTS_SEED) {
      await EmergencyContact.updateOne({ name: line.name }, { $set: line }, { upsert: true });
    }
    console.log(`Emergency helplines up to date (${EMERGENCY_CONTACTS_SEED.length}).`);

    // Seed Sample Rescue Cases
    const rescueCount = await RescueCase.countDocuments();
    if (rescueCount === 0 && ownerUser && rescuerUser) {
      const firstClinic = await Clinic.findOne({ isEmergency: true });
      const rescueDocs = buildRescuesSeed({
        ownerUser,
        rescuerUser,
        clinicDoc: firstClinic,
      });
      await RescueCase.insertMany(rescueDocs);
      console.log(`Seeded ${rescueDocs.length} stray/rescue cases.`);
    }

    // Seed Lost & Found Posts
    const lfCount = await LostFoundPost.countDocuments();
    if (lfCount === 0 && ownerUser && rescuerUser) {
      const lfDocs = buildLostFoundSeed({ ownerUser, rescuerUser });
      await LostFoundPost.insertMany(lfDocs);
      console.log(`Seeded ${lfDocs.length} Lost & Found posts.`);
    }

    // Seed Adoptable Pets
    const adoptCount = await AdoptablePet.countDocuments();
    if (adoptCount === 0 && shelterUser && rescuerUser) {
      const adoptDocs = buildAdoptablePetsSeed({ shelterUser, rescuerUser });
      await AdoptablePet.insertMany(adoptDocs);
      console.log(`Seeded ${adoptDocs.length} adoptable/foster pets.`);
    }

    // Seed Campaigns & Sample Donations (Module 9)
    const campaignCount = await Campaign.countDocuments();
    if (campaignCount === 0 && shelterUser && rescuerUser) {
      const seededRescues = await RescueCase.find().sort({ createdAt: 1 });
      const campaignDocs = buildCampaignsSeed({
        shelterUser,
        rescuerUser,
        rescueCases: seededRescues,
      });
      const insertedCampaigns = await Campaign.insertMany(campaignDocs);
      console.log(`Seeded ${insertedCampaigns.length} donation campaigns.`);

      // Sync linked rescue cases with campaign totals
      for (const camp of insertedCampaigns) {
        if (camp.linkedRescueCase) {
          await RescueCase.findByIdAndUpdate(camp.linkedRescueCase, {
            $set: {
              'donation.target': camp.targetAmount,
              'donation.collected': camp.collectedAmount,
              'donation.treatmentRequired': camp.treatmentRequired,
            },
          });
        }
      }

      const donationCount = await Donation.countDocuments();
      if (donationCount === 0) {
        const donationDocs = buildSampleDonations({
          campaigns: insertedCampaigns,
          donorUser,
          ownerUser,
          adopterUser,
        });
        if (donationDocs.length > 0) {
          await Donation.insertMany(donationDocs);
          console.log(`Seeded ${donationDocs.length} sample donations.`);
        }
      }
    }

    // Seed Volunteer Opportunities & Demo Volunteer Profile (Module 10)
    const volOpCount = await VolunteerOpportunity.countDocuments();
    if (volOpCount === 0 && shelterUser && rescuerUser) {
      const volOps = buildVolunteerOpportunitiesSeed({
        shelterUser,
        rescuerUser,
        volunteerUser,
      });
      const insertedOps = await VolunteerOpportunity.insertMany(volOps);
      console.log(`Seeded ${insertedOps.length} volunteer opportunities.`);

      if (volunteerUser) {
        const existingProfile = await VolunteerProfile.findOne({
          user: volunteerUser._id,
        });
        if (!existingProfile) {
          await VolunteerProfile.create({
            user: volunteerUser._id,
            availability: [
              { day: 'Sat', from: '09:00', to: '15:00' },
              { day: 'Sun', from: '10:00', to: '16:00' },
            ],
            location: {
              city: volunteerUser.city || 'Rawalpindi',
              area: volunteerUser.area || 'Chaklala Scheme III',
            },
            skills: [
              'Safe Pet Transport',
              'Calm Cat Handling',
              'Basic Wound Care Aid',
            ],
            preferredActivities: [
              'transport-to-clinic',
              'feeding-strays',
              'foster-care',
            ],
            contributionHistory: [
              {
                opportunity: insertedOps[0]?._id,
                title: 'Emergency Vet Transport — Sector F-10 Pup',
                type: 'transport-to-clinic',
                hours: 3,
                date: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
              },
              {
                opportunity: insertedOps[1]?._id,
                title: 'Weekend Stray Feeding Drive — Rawalpindi',
                type: 'feeding-strays',
                hours: 2.5,
                date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
              },
            ],
            totalHours: 5.5,
            badges: [
              'First Step Supporter',
              'Rescue Helper',
              'Transport Hero',
            ],
          });
          console.log('Seeded demo VolunteerProfile with initial badges.');
        }
      }
    }

    // Seed starter Admin Content Flag & Audit Log entry if empty
    const flagCount = await ContentFlag.countDocuments();
    if (flagCount === 0 && ownerUser && adminUser) {
      const sampleLf = await LostFoundPost.findOne();
      if (sampleLf) {
        await ContentFlag.create({
          reporter: ownerUser._id,
          targetType: 'lostfound',
          targetId: sampleLf._id,
          targetTitle: sampleLf.petName || `${sampleLf.species} post`,
          reason: 'duplicate',
          details: 'Sample verification flag: possible duplicate neighborhood sighting.',
          status: 'pending',
        });
      }
      const sampleClinic = await Clinic.findOne();
      if (sampleClinic) {
        await AuditLog.create({
          admin: adminUser._id,
          action: 'clinic_approve',
          targetType: 'clinic',
          targetId: sampleClinic._id,
          targetLabel: sampleClinic.name,
          reason: 'Initial veterinary license verification completed',
        });
      }
      console.log('Seeded starter moderation flag & audit log.');
    }

    console.log('\nPawConnect Demo User Credentials (1 per role):');
    console.table(
      seededCredentials.map((u) => ({
        Role: u.role,
        Email: u.email,
        Password: u.password,
        Status: u.status,
      }))
    );

    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('PawConnect Seed failed:', error.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  }
};

runSeed();
