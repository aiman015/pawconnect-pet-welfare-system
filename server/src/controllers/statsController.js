import User from '../models/User.js';
import Pet from '../models/Pet.js';
import Clinic from '../models/Clinic.js';
import RescueCase from '../models/RescueCase.js';
import AdoptablePet from '../models/AdoptablePet.js';
import AdoptionRequest from '../models/AdoptionRequest.js';
import LostFoundPost from '../models/LostFoundPost.js';
import Campaign from '../models/Campaign.js';
import Donation from '../models/Donation.js';
import VolunteerProfile from '../models/VolunteerProfile.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';

// @desc    Get live public platform statistics & homepage highlights
// @route   GET /api/v1/stats/public
// @access  Public
export const getPublicStats = asyncHandler(async (req, res) => {
  const [
    usersCount,
    petsCount,
    clinicsCount,
    rescuesTotal,
    rescuesResolved,
    adoptableAvailableCount,
    adoptedCount,
    reunitedCount,
    volunteersCount,
    donationAgg,
    featuredAdoptablePets,
    latestRescueCases,
    featuredCampaigns,
  ] = await Promise.all([
    User.countDocuments({ isActive: true }),
    Pet.countDocuments({ isActive: true }),
    Clinic.countDocuments({ isVerified: true }),
    RescueCase.countDocuments({ isApproved: { $ne: false } }),
    RescueCase.countDocuments({ status: 'resolved', isApproved: { $ne: false } }),
    AdoptablePet.countDocuments({
      status: 'available',
      isApproved: { $ne: false },
    }),
    AdoptionRequest.countDocuments({ status: 'approved' }),
    LostFoundPost.countDocuments({ status: 'reunited' }),
    VolunteerProfile.countDocuments(),
    Donation.aggregate([
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    AdoptablePet.find({ status: 'available', isApproved: { $ne: false } })
      .sort({ createdAt: -1 })
      .limit(6)
      .select(
        'name species breed age gender city photos listingType healthStatus vaccinationStatus adoptionFee'
      ),
    RescueCase.find({ isApproved: { $ne: false } })
      .sort({ createdAt: -1 })
      .limit(4)
      .select(
        'animalType condition urgency status location photos description createdAt donation'
      ),
    Campaign.find({ status: 'active', isApproved: { $ne: false } })
      .sort({ createdAt: -1 })
      .limit(3)
      .select('title petName photo category targetAmount collectedAmount donorCount'),
  ]);

  const donationsTotal = donationAgg[0]?.total || 0;
  const donationsCount = donationAgg[0]?.count || 0;

  return apiSuccess(
    res,
    {
      stats: {
        usersCount,
        petsCount,
        clinicsCount,
        rescuesTotal,
        rescuesResolved,
        adoptableAvailableCount,
        adoptedCount,
        reunitedCount,
        volunteersCount,
        donationsTotal,
        donationsCount,
      },
      featuredAdoptablePets,
      latestRescueCases,
      featuredCampaigns,
    },
    'Public impact stats fetched'
  );
});

