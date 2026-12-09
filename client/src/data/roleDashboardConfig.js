import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CalendarHeart,
  CheckCircle2,
  ClipboardCheck,
  Heart,
  HeartHandshake,
  LayoutDashboard,
  MapPin,
  PawPrint,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Stethoscope,
  Users,
} from 'lucide-react';
import { IMAGES } from '../constants/images';

export const ROLE_SIDEBAR_ITEMS = {
  owner: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/pets', label: 'My Pets', icon: PawPrint },
    { to: '/care-planner', label: 'Care Planner', icon: CalendarHeart },
    { to: '/appointments', label: 'My Appointments', icon: ClipboardCheck },
    { to: '/care-guide', label: 'Care Guide', icon: BookOpen },
    { to: '/vets', label: 'Find Vets', icon: Stethoscope },
    { to: '/emergency', label: 'Emergency Plan', icon: Siren },
  ],
  adopter: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/adoption', label: 'Browse Adoptables', icon: Heart },
    { to: '/lost-found', label: 'Lost & Found', icon: Search },
    { to: '/appointments', label: 'My Appointments', icon: ClipboardCheck },
    { to: '/care-guide', label: 'First-Time Guides', icon: BookOpen },
    { to: '/vets', label: 'Nearby Vets', icon: Stethoscope },
  ],
  rescuer: [
    { to: '/dashboard', label: 'Rescue Desk', icon: LayoutDashboard, end: true },
    { to: '/rescue', label: 'Active Rescue Cases', icon: MapPin },
    { to: '/rescue/report', label: 'Submit Rescue Report', icon: Siren },
    { to: '/emergency', label: 'Emergency Triage', icon: ShieldAlert },
    { to: '/vets', label: '24/7 Vet Clinics', icon: Stethoscope },
    { to: '/lost-found', label: 'Lost & Found', icon: Search },
  ],
  volunteer: [
    { to: '/dashboard', label: 'Volunteer Hub', icon: LayoutDashboard, end: true },
    { to: '/volunteer', label: 'Open Shifts & Tasks', icon: Users },
    { to: '/rescue', label: 'Transport Requests', icon: MapPin },
    { to: '/adoption', label: 'Foster Opportunities', icon: Heart },
  ],
  vet: [
    { to: '/dashboard', label: 'Clinic Overview', icon: LayoutDashboard, end: true },
    { to: '/vet-console', label: 'Clinic & Appointments', icon: Stethoscope },
    { to: '/vets', label: 'Public Vet Directory', icon: MapPin },
    { to: '/emergency', label: 'Emergency Triage', icon: Siren },
    { to: '/care-guide', label: 'Care Resources', icon: BookOpen },
  ],
  shelter: [
    { to: '/dashboard', label: 'Shelter Console', icon: LayoutDashboard, end: true },
    { to: '/adoption', label: 'Adoption Listings', icon: Heart },
    { to: '/rescue', label: 'Shelter Rescue Intake', icon: MapPin },
    { to: '/donate', label: 'Donation Campaigns', icon: HeartHandshake },
    { to: '/volunteer', label: 'Volunteer Roster', icon: Users },
  ],
  donor: [
    { to: '/dashboard', label: 'Impact Overview', icon: LayoutDashboard, end: true },
    { to: '/donate', label: 'Active Campaigns', icon: HeartHandshake },
    { to: '/donations/history', label: 'Donation History', icon: Award },
    { to: '/rescue', label: 'Treatment Cases', icon: MapPin },
    { to: '/adoption', label: 'Sponsored Pets', icon: Heart },
  ],
  admin: [
    { to: '/dashboard/admin', label: 'Admin Analytics', icon: LayoutDashboard, end: true },
    { to: '/rescue', label: 'Rescue Moderation', icon: ShieldCheck },
    { to: '/vets', label: 'Verify Clinics', icon: Stethoscope },
    { to: '/donate', label: 'Campaign Audit', icon: HeartHandshake },
    { to: '/volunteer', label: 'Community Ops', icon: Users },
  ],
};

export const COMMON_SIDEBAR_ITEMS = [
  { to: '/notifications', label: 'Notification Center', icon: Bell },
  { to: '/dashboard/profile', label: 'Profile & Settings', icon: Settings },
];

export const ROLE_DASHBOARD_VIEWS = {
  owner: {
    badge: 'Pet Owner Workspace',
    headline: 'Keep every routine, vaccine, and vet visit on track',
    subtitle:
      'Your central dashboard for pet wellness scores, daily checklists, and emergency readiness.',
    bannerImage: IMAGES.HERO_DOG,
    stats: [
      { label: 'Pet Profiles', value: '0', note: 'Add pets in Prompt 3', icon: PawPrint, tone: 'brand' },
      { label: 'Due Today', value: '0', note: 'Care tasks & meals', icon: CalendarHeart, tone: 'accent' },
      { label: 'Completed', value: '0%', note: 'Weekly routine score', icon: CheckCircle2, tone: 'success' },
      { label: 'Overdue Alerts', value: '0', note: 'Vaccines & checkups', icon: ShieldAlert, tone: 'danger' },
    ],
    quickActions: [
      { label: 'Add Pet Profile', to: '/pets', variant: 'primary' },
      { label: 'Open Care Planner', to: '/care-planner', variant: 'outline' },
      { label: 'Emergency Checklist', to: '/emergency', variant: 'danger' },
    ],
    widgets: [
      {
        title: 'Upcoming Care & Vaccination Schedule',
        description: 'Daily feeding, walks, deworming, and booster indicators will appear here in Prompt 3.',
        progressLabel: 'Sample Pet Wellness Readiness',
        progressValue: 85,
        badgeText: 'Prompt 3 Ready',
        badgeVariant: 'success',
      },
      {
        title: 'Nearby Emergency Clinics',
        description: 'Quick-dial saved veterinary clinics and home-visit doctors from the Vet Finder module.',
        progressLabel: 'Emergency Plan Completeness',
        progressValue: 60,
        badgeText: 'Prompt 5 Ready',
        badgeVariant: 'upcoming',
      },
    ],
  },
  adopter: {
    badge: 'Adopter & Foster Workspace',
    headline: 'Find a companion matched to your home and lifestyle',
    subtitle:
      'Complete your home preference profile to unlock compatibility scores across verified shelter listings.',
    bannerImage: IMAGES.ADOPTION,
    stats: [
      { label: 'Compatible Pets', value: '12+', note: 'Across dogs, cats & rabbits', icon: Heart, tone: 'brand' },
      { label: 'Saved Favorites', value: '0', note: 'Shortlisted companions', icon: Award, tone: 'accent' },
      { label: 'Foster Ready', value: 'Yes', note: 'Temporary care options', icon: Building2, tone: 'success' },
      { label: 'Match Score', value: '—', note: 'Set preferences in Prompt 8', icon: CheckCircle2, tone: 'sky' },
    ],
    quickActions: [
      { label: 'Browse Adoptables', to: '/adoption', variant: 'primary' },
      { label: 'Read Care Guides', to: '/care-guide', variant: 'outline' },
    ],
    widgets: [
      {
        title: 'Lifestyle Compatibility Matcher',
        description: 'Tell shelters about your living space, daily schedule, and family to see personalized percentage matches.',
        progressLabel: 'Profile Readiness',
        progressValue: 50,
        badgeText: 'Prompt 8 Ready',
        badgeVariant: 'brand',
      },
      {
        title: 'First-Time Pet Owner Checklist',
        description: 'Prepare bowls, carrier, safe spaces, and initial vet checkup steps before adoption day.',
        progressLabel: 'Preparation Guide',
        progressValue: 75,
        badgeText: 'Prompt 4 Ready',
        badgeVariant: 'success',
      },
    ],
  },
  rescuer: {
    badge: 'Field Rescuer Console',
    headline: 'Respond rapidly to stray and injured animal reports',
    subtitle:
      'Track geo-pinned emergencies, coordinate clinic transport, and update live 7-stage rescue timelines.',
    bannerImage: IMAGES.RESCUE,
    stats: [
      { label: 'Active Cases', value: '0', note: 'In your city/area', icon: Siren, tone: 'danger' },
      { label: 'Assigned to Me', value: '0', note: 'Ongoing field rescues', icon: MapPin, tone: 'brand' },
      { label: 'At Vet Clinic', value: '0', note: 'Recovering companions', icon: Stethoscope, tone: 'accent' },
      { label: 'Resolved', value: '0', note: 'Safe & rehomed', icon: CheckCircle2, tone: 'success' },
    ],
    quickActions: [
      { label: 'View Rescue Map', to: '/rescue', variant: 'primary' },
      { label: '24/7 Vet Clinics', to: '/vets', variant: 'outline' },
      { label: 'Emergency Triage', to: '/emergency', variant: 'danger' },
    ],
    widgets: [
      {
        title: 'Rescue Timeline Queue',
        description: 'Reported → Rescuer Assigned → Transported → Veterinary Clinic → Recovering → Ready for Adoption → Resolved.',
        progressLabel: 'Field Response Readiness',
        progressValue: 90,
        badgeText: 'Prompt 6 Ready',
        badgeVariant: 'brand',
      },
      {
        title: 'Lost & Found Area Alerts',
        description: 'Cross-check stray sightings against owner-posted lost pet reports with match percentages.',
        progressLabel: 'Community Matching',
        progressValue: 70,
        badgeText: 'Prompt 7 Ready',
        badgeVariant: 'sky',
      },
    ],
  },
  volunteer: {
    badge: 'Volunteer & Community Hub',
    headline: 'Lend your time, transport, or temporary foster home',
    subtitle:
      'View open shelter tasks, manage your weekly availability, and earn community appreciation badges.',
    bannerImage: IMAGES.VOLUNTEER,
    stats: [
      { label: 'Open Requests', value: '0', note: 'Transport & feeding tasks', icon: Users, tone: 'brand' },
      { label: 'Hours Logged', value: '0h', note: 'Community contribution', icon: Activity, tone: 'success' },
      { label: 'Badges Earned', value: '1', note: 'Welcome Supporter', icon: Award, tone: 'accent' },
      { label: 'Foster Status', value: 'Open', note: 'Update in Volunteer Hub', icon: Heart, tone: 'sky' },
    ],
    quickActions: [
      { label: 'Browse Volunteer Tasks', to: '/volunteer', variant: 'primary' },
      { label: 'See Rescue Needs', to: '/rescue', variant: 'outline' },
    ],
    widgets: [
      {
        title: 'Availability & Skills Profile',
        description: 'Highlight clinic transport, pet photography, shelter cleaning, or temporary foster availability.',
        progressLabel: 'Volunteer Onboarding',
        progressValue: 65,
        badgeText: 'Prompt 10 Ready',
        badgeVariant: 'success',
      },
      {
        title: 'Appreciation Badges',
        description: 'Unlock "Rescue Helper", "Foster Supporter", and "Care Champion" milestones as you contribute.',
        progressLabel: 'Next Badge Progress',
        progressValue: 40,
        badgeText: 'Active',
        badgeVariant: 'upcoming',
      },
    ],
  },
  vet: {
    badge: 'Veterinary Clinic Console',
    headline: 'Connect local pet parents with trusted veterinary care',
    subtitle:
      'Manage your clinic hours, doctor specializations, exotic pet services, and emergency triage availability.',
    bannerImage: IMAGES.VET_CLINIC,
    stats: [
      { label: 'My Clinics', value: '0', note: 'Listed directories', icon: Stethoscope, tone: 'sky' },
      { label: 'Pending Requests', value: '0', note: 'Awaiting confirmation', icon: ClipboardCheck, tone: 'accent' },
      { label: 'Confirmed Visits', value: '0', note: 'Upcoming patient visits', icon: CalendarHeart, tone: 'success' },
      { label: 'Verified Status', value: 'Active', note: 'Clinic profile status', icon: ShieldCheck, tone: 'brand' },
    ],
    quickActions: [
      { label: 'Open Vet Console', to: '/vet-console', variant: 'primary' },
      { label: 'Preview Vet Directory', to: '/vets', variant: 'outline' },
      { label: 'Emergency Protocol', to: '/emergency', variant: 'danger' },
    ],
    widgets: [
      {
        title: 'Services & Species Matrix',
        description: 'List vaccination, surgery, dental, grooming, home-visits, and bird/rabbit/fish care specializations.',
        progressLabel: 'Directory Listing Setup',
        progressValue: 55,
        badgeText: 'Prompt 5 Ready',
        badgeVariant: 'sky',
      },
      {
        title: 'Rescue Clinic Referrals',
        description: 'Receive incoming injured stray notifications from verified rescuers in your sector.',
        progressLabel: 'Clinic Readiness',
        progressValue: 80,
        badgeText: 'Connected',
        badgeVariant: 'done',
      },
    ],
  },
  shelter: {
    badge: 'Shelter & Rescue Org Console',
    headline: 'Coordinate adoptions, rescue intake, and medical campaigns',
    subtitle:
      'Publish adoptable pet profiles, manage volunteer shifts, and fundraise transparently for treatment cases.',
    bannerImage: IMAGES.SHELTER,
    stats: [
      { label: 'Adoptable Pets', value: '0', note: 'Listings in Prompt 8', icon: Heart, tone: 'brand' },
      { label: 'Rescue Intakes', value: '0', note: 'Under treatment/foster', icon: MapPin, tone: 'accent' },
      { label: 'Campaigns', value: '0', note: 'Active fundraising', icon: HeartHandshake, tone: 'success' },
      { label: 'Volunteers', value: '0', note: 'Matched helpers', icon: Users, tone: 'sky' },
    ],
    quickActions: [
      { label: 'Adoption Listings', to: '/adoption', variant: 'primary' },
      { label: 'Donation Campaigns', to: '/donate', variant: 'secondary' },
      { label: 'Volunteer Ops', to: '/volunteer', variant: 'outline' },
    ],
    widgets: [
      {
        title: 'Adoption & Foster Pipeline',
        description: 'Review incoming compatibility-scored adoption applications and temporary foster offers.',
        progressLabel: 'Shelter Operations',
        progressValue: 70,
        badgeText: 'Prompt 8 Ready',
        badgeVariant: 'brand',
      },
      {
        title: 'Medical Sponsorship Campaigns',
        description: 'Share pet stories, target treatment costs, and live supporter progress bars.',
        progressLabel: 'Campaign Transparency',
        progressValue: 85,
        badgeText: 'Prompt 9 Ready',
        badgeVariant: 'success',
      },
    ],
  },
  donor: {
    badge: 'Donor & Sponsor Hub',
    headline: 'Empower rescues, vaccinations, and shelter meals',
    subtitle:
      'Follow real treatment campaigns, sponsor essential supplies, and track every rescue outcome you help fund.',
    bannerImage: IMAGES.DONATION,
    stats: [
      { label: 'Campaigns Supported', value: '0', note: 'Across rescue causes', icon: HeartHandshake, tone: 'brand' },
      { label: 'Total Contributed', value: 'Rs. 0', note: 'Simulated contributions', icon: Award, tone: 'accent' },
      { label: 'Active Gifts', value: '0', note: 'Receipts generated', icon: Heart, tone: 'success' },
      { label: 'Urgent Campaigns', value: '0', note: 'Need support now', icon: Siren, tone: 'danger' },
    ],
    quickActions: [
      { label: 'Explore Campaigns', to: '/donate', variant: 'primary' },
      { label: 'My Receipts', to: '/donations/history', variant: 'outline' },
      { label: 'View Rescue Cases', to: '/rescue', variant: 'ghost' },
    ],
    widgets: [
      {
        title: 'Featured Rescue Treatment Needs',
        description: 'Sponsor food bowls, vaccines, surgeries, and winter blankets with transparent progress meters.',
        progressLabel: 'Community Fund Goal',
        progressValue: 72,
        badgeText: 'Prompt 9 Ready',
        badgeVariant: 'accent',
      },
      {
        title: 'Supporter Impact Feed',
        description: 'Receive updates when a sponsored stray moves from Veterinary Clinic to Ready for Adoption.',
        progressLabel: 'Impact Tracking',
        progressValue: 100,
        badgeText: 'Active',
        badgeVariant: 'done',
      },
    ],
  },
  admin: {
    badge: 'Platform Administrator Console',
    headline: 'Oversee platform health, verifications, and welfare analytics',
    subtitle:
      'Monitor user roles, verify veterinary clinics and shelters, moderate rescue reports, and inspect system metrics.',
    bannerImage: IMAGES.VET_CLINIC,
    stats: [
      { label: 'User Roles', value: '8', note: 'Active RBAC matrix', icon: Users, tone: 'brand' },
      { label: 'Pending Verifications', value: '0', note: 'Vets & shelters', icon: ShieldCheck, tone: 'accent' },
      { label: 'Moderation Queue', value: '0', note: 'Flagged reports', icon: ShieldAlert, tone: 'danger' },
      { label: 'System Health', value: '100%', note: 'API & MongoDB online', icon: BarChart3, tone: 'success' },
    ],
    quickActions: [
      { label: 'Rescue Moderation', to: '/rescue', variant: 'primary' },
      { label: 'Verify Clinics', to: '/vets', variant: 'outline' },
    ],
    widgets: [
      {
        title: 'Verification & Moderation Center',
        description: 'Approve shelter registrations, clinic credentials, and review community safety reports.',
        progressLabel: 'Governance Readiness',
        progressValue: 92,
        badgeText: 'Prompt 10 Ready',
        badgeVariant: 'done',
      },
      {
        title: 'Welfare Analytics Snapshot',
        description: 'Recharts dashboards for adoptions, rescue resolution time, and campaign funding will populate here.',
        progressLabel: 'Analytics Pipeline',
        progressValue: 65,
        badgeText: 'Prompt 10 Ready',
        badgeVariant: 'sky',
      },
    ],
  },
};

