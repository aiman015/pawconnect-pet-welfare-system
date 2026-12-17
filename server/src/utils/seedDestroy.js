import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Pet from '../models/Pet.js';
import CareGuide from '../models/CareGuide.js';
import CareTask from '../models/CareTask.js';
import Notification from '../models/Notification.js';
import Clinic from '../models/Clinic.js';
import Appointment from '../models/Appointment.js';
import EmergencyContact from '../models/EmergencyContact.js';
import RescueCase from '../models/RescueCase.js';
import LostFoundPost from '../models/LostFoundPost.js';
import AdoptablePet from '../models/AdoptablePet.js';
import AdoptionRequest from '../models/AdoptionRequest.js';
import Campaign from '../models/Campaign.js';
import Donation from '../models/Donation.js';
import VolunteerOpportunity from '../models/VolunteerOpportunity.js';
import VolunteerProfile from '../models/VolunteerProfile.js';
import ContentFlag from '../models/ContentFlag.js';
import AuditLog from '../models/AuditLog.js';

const destroySeedData = async () => {
  try {
    console.log('PawConnect Seed Destroy: Connecting to MongoDB...');
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Pet.deleteMany({}),
      CareGuide.deleteMany({}),
      CareTask.deleteMany({}),
      Notification.deleteMany({}),
      Clinic.deleteMany({}),
      Appointment.deleteMany({}),
      EmergencyContact.deleteMany({}),
      RescueCase.deleteMany({}),
      LostFoundPost.deleteMany({}),
      AdoptablePet.deleteMany({}),
      AdoptionRequest.deleteMany({}),
      Campaign.deleteMany({}),
      Donation.deleteMany({}),
      VolunteerOpportunity.deleteMany({}),
      VolunteerProfile.deleteMany({}),
      ContentFlag.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);

    console.log('All PawConnect demo collections cleared.');
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('Seed destroy failed:', error.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  }
};

destroySeedData();

