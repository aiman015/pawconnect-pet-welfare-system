import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import Clinic from '../models/Clinic.js';
import Pet from '../models/Pet.js';
import AdoptablePet from '../models/AdoptablePet.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const parseHHMM = (str = '09:00') => {
  const [h, m] = String(str).split(':').map((n) => Number.parseInt(n, 10));
  return (Number.isFinite(h) ? h : 9) * 60 + (Number.isFinite(m) ? m : 0);
};

const formatHHMM = (mins) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

// @desc    Get available & booked time slots for a clinic/doctor on a date
// @route   GET /api/v1/appointments/slots
// @access  Public
// A pending request whose date has passed is closed, so old requests do not
// pile up as "pending" for the owner and the vet.
const expireStaleAppointments = async (filter) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  await Appointment.updateMany(
    { ...filter, status: 'pending', date: { $lt: todayStart } },
    { $set: { status: 'cancelled', vetResponseNote: 'Expired: the visit date passed before the clinic confirmed.' } }
  );
};

export const getClinicAvailableSlots = asyncHandler(async (req, res) => {
  const { clinicId, date, doctor } = req.query;
  if (!clinicId || !mongoose.Types.ObjectId.isValid(clinicId)) {
    throw new ApiError(400, 'Valid clinicId is required.');
  }
  if (!date) {
    throw new ApiError(400, 'Date (YYYY-MM-DD) is required.');
  }

  const clinic = await Clinic.findById(clinicId);
  if (!clinic) {
    throw new ApiError(404, 'Clinic not found.');
  }

  const targetDate = new Date(date);
  if (Number.isNaN(targetDate.getTime())) {
    throw new ApiError(400, 'Invalid date provided.');
  }

  const dayName = WEEKDAYS[targetDate.getDay()];
  const dayTiming = (clinic.timings || []).find((t) => t.day === dayName);

  if (!clinic.isEmergency && dayTiming?.isClosed) {
    return apiSuccess(
      res,
      { dayName, isClosed: true, slots: [] },
      'Clinic is closed on this day.'
    );
  }

  let openMins = clinic.isEmergency ? 8 * 60 : parseHHMM(dayTiming?.open || '09:00');
  let closeMins = clinic.isEmergency ? 22 * 60 : parseHHMM(dayTiming?.close || '20:00');

  // Refine bounds if specific doctor has an availability window like "09:00–19:00"
  if (doctor && doctor !== 'Any Available Doctor') {
    const docObj = (clinic.doctors || []).find((d) => d.name === doctor);
    const timeMatch = docObj?.availability?.match(/(\d{2}:\d{2})\s*[–-]\s*(\d{2}:\d{2})/);
    if (timeMatch) {
      openMins = Math.max(openMins, parseHHMM(timeMatch[1]));
      closeMins = Math.min(closeMins, parseHHMM(timeMatch[2]));
    }
  }

  if (closeMins <= openMins) {
    closeMins = openMins + 8 * 60;
  }

  const dayStart = new Date(targetDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(targetDate);
  dayEnd.setHours(23, 59, 59, 999);

  const apptQuery = {
    clinic: clinic._id,
    date: { $gte: dayStart, $lte: dayEnd },
    status: { $in: ['pending', 'confirmed'] },
  };
  if (doctor && doctor !== 'Any Available Doctor') {
    apptQuery.doctor = doctor;
  }

  const booked = await Appointment.find(apptQuery).select('time');
  const bookedSet = new Set(booked.map((b) => b.time));

  const slots = [];
  for (let mins = openMins; mins < closeMins; mins += 60) {
    const timeStr = formatHHMM(mins);
    slots.push({
      time: timeStr,
      isBooked: bookedSet.has(timeStr),
    });
  }

  return apiSuccess(
    res,
    { dayName, isClosed: false, slots, hoursKnown: Boolean(clinic.isEmergency || (clinic.timings || []).length > 0) },
    'Available slots fetched.'
  );
});

// Allowed status changes. Rejected / cancelled / completed are final so an approved
// or finished visit can never be silently re-opened or overwritten.
const STATUS_TRANSITIONS = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  rejected: [],
  cancelled: [],
  completed: [],
};

const populateForUser = (query) =>
  query
    .populate('clinic', 'name city area address phone isEmergency')
    .populate('pet', 'name species photo')
    .populate('adoptablePet', 'name species breed photos');

const withPetName = (appointmentDoc) => {
  const obj =
    typeof appointmentDoc.toObject === 'function'
      ? appointmentDoc.toObject()
      : { ...appointmentDoc };
  obj.petName =
    obj.pet?.name || obj.adoptablePet?.name || obj.petName || '';
  return obj;
};

export const createAppointment = asyncHandler(async (req, res) => {
  const {
    clinic: clinicId,
    doctor,
    pet: petId,
    adoptablePet: adoptablePetId,
    date,
    time,
    reason,
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(clinicId)) {
    throw new ApiError(400, 'Invalid clinic identifier.');
  }

  const clinic = await Clinic.findById(clinicId);
  if (!clinic) {
    throw new ApiError(404, 'Selected veterinary clinic not found.');
  }

  let validPet = null;
  if (petId) {
    if (!mongoose.Types.ObjectId.isValid(petId)) {
      throw new ApiError(400, 'Invalid pet identifier.');
    }
    validPet = await Pet.findById(petId);
    if (!validPet || !validPet.isActive) {
      throw new ApiError(404, 'Selected pet profile not found.');
    }
    if (validPet.owner.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You can only book appointments for your own pets.');
    }
  }

  // Adopters have no pet profile of their own: they can book for a listing instead.
  let validAdoptablePet = null;
  if (adoptablePetId) {
    if (!mongoose.Types.ObjectId.isValid(adoptablePetId)) {
      throw new ApiError(400, 'Invalid adoptable pet identifier.');
    }
    validAdoptablePet = await AdoptablePet.findById(adoptablePetId);
    if (!validAdoptablePet) {
      throw new ApiError(404, 'Selected adoptable pet could not be found.');
    }
  }

  // FR-VET-11: the preferred date and time must be in the future
  const requestedAt = new Date(`${String(date).slice(0, 10)}T${String(time).trim()}:00`);
  if (Number.isNaN(requestedAt.getTime()) || requestedAt <= new Date()) {
    throw new ApiError(400, 'Please choose a future date and time for the appointment.');
  }

  const selectedDoctor = doctor || 'Any Available Doctor';
  const parsedDate = new Date(date);
  const dayStart = new Date(parsedDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(parsedDate);
  dayEnd.setHours(23, 59, 59, 999);

  const conflict = await Appointment.findOne({
    clinic: clinic._id,
    doctor: selectedDoctor,
    date: { $gte: dayStart, $lte: dayEnd },
    time,
    status: { $in: ['pending', 'confirmed'] },
  });
  if (conflict) {
    throw new ApiError(
      409,
      `The ${time} slot with ${selectedDoctor} on this date is already booked. Please choose a free time slot.`
    );
  }

  const appointment = await Appointment.create({
    clinic: clinic._id,
    doctor: selectedDoctor,
    user: req.user._id,
    pet: validPet?._id || undefined,
    adoptablePet: validAdoptablePet?._id || undefined,
    petName: validPet?.name || validAdoptablePet?.name || '',
    date: parsedDate,
    time,
    reason,
    status: 'pending',
  });

  // Notify clinic owner (vet)
  await Notification.create({
    user: clinic.owner,
    type: 'system',
    severity: 'upcoming',
    title: `New Appointment Request: ${clinic.name}`,
    message: `${req.user.name} requested a visit${validPet || validAdoptablePet ? ` for ${(validPet || validAdoptablePet).name}` : ''} at ${time}.`,
    link: '/vet-console',
    relatedId: appointment._id,
  });

  const populated = withPetName(
    await populateForUser(Appointment.findById(appointment._id))
  );

  return apiSuccess(
    res,
    { appointment: populated },
    (clinic.timings || []).length > 0 || clinic.isEmergency
      ? 'Appointment request submitted! The clinic will confirm shortly.'
      : 'Request sent. This clinic has not listed its opening hours, so it will confirm your time or suggest another one.',
    201
  );
});

export const getMyAppointments = asyncHandler(async (req, res) => {
  await expireStaleAppointments({ user: req.user._id });
  // Every status is returned (pending, confirmed, rejected, completed, cancelled):
  // an approved appointment must stay reachable after the vet moves it on.
  const appointments = (
    await populateForUser(Appointment.find({ user: req.user._id })).sort({
      date: -1,
      createdAt: -1,
    })
  ).map(withPetName);

  return apiSuccess(
    res,
    { appointments },
    'Appointments fetched successfully.'
  );
});

export const getClinicAppointments = asyncHandler(async (req, res) => {
  let clinicFilter = {};
  if (req.user.role !== 'admin') {
    const myClinics = await Clinic.find({ owner: req.user._id }).select('_id');
    const ids = myClinics.map((c) => c._id);
    clinicFilter = { clinic: { $in: ids } };
  }

  await expireStaleAppointments(clinicFilter);
  const appointments = await Appointment.find(clinicFilter)
    .populate('clinic', 'name city area')
    .populate('user', 'name email phone')
    .populate('pet', 'name species breed photo')
    .populate('adoptablePet', 'name species breed photos')
    .sort({ createdAt: -1 });

  return apiSuccess(
    res,
    { appointments: appointments.map(withPetName) },
    'Clinic appointment requests fetched successfully.'
  );
});

// @desc    One appointment in full (booking user, owning clinic, or admin)
// @route   GET /api/v1/appointments/:id
// @access  Private
export const getAppointmentById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid appointment identifier.');
  }

  const appointment = await populateForUser(Appointment.findById(id))
    .populate('clinic', 'name city area address phone isEmergency owner')
    .populate('user', 'name email phone');
  if (!appointment) throw new ApiError(404, 'Appointment not found.');

  const isBookingUser =
    String(appointment.user?._id || appointment.user) === String(req.user._id);
  const isClinicOwner =
    String(appointment.clinic?.owner || '') === String(req.user._id);
  if (!isBookingUser && !isClinicOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to view this appointment.');
  }

  const obj = withPetName(appointment);
  if (obj.clinic) delete obj.clinic.owner;
  if (!isClinicOwner && req.user.role !== 'admin') delete obj.user;
  return apiSuccess(res, { appointment: obj }, 'Appointment fetched successfully.');
});

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, vetResponseNote } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid appointment identifier.');
  }

  const appointment = await Appointment.findById(id).populate('clinic', 'owner name');
  if (!appointment) {
    throw new ApiError(404, 'Appointment not found.');
  }

  const isBookingUser =
    appointment.user.toString() === req.user._id.toString();
  const isClinicOwner =
    appointment.clinic?.owner?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (status === 'cancelled') {
    if (!isBookingUser && !isClinicOwner && !isAdmin) {
      throw new ApiError(403, 'You do not have permission to cancel this appointment.');
    }
  } else {
    if (!isClinicOwner && !isAdmin) {
      throw new ApiError(
        403,
        'Only the veterinary clinic or an administrator can update appointment status.'
      );
    }
  }

  // A visit can only be marked completed on or after its day.
  if (status === 'completed' && appointment.date) {
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    if (new Date(appointment.date) > endOfToday) {
      throw new ApiError(
        400,
        'This visit has not happened yet. You can mark it completed on or after the visit date.'
      );
    }
  }

  if (status !== appointment.status) {
    const allowed = STATUS_TRANSITIONS[appointment.status] || [];
    if (!allowed.includes(status)) {
      throw new ApiError(
        409,
        `An appointment that is ${appointment.status} cannot be changed to ${status}.`
      );
    }
  }

  appointment.status = status;
  if (vetResponseNote !== undefined) {
    appointment.vetResponseNote = vetResponseNote;
  }
  await appointment.save();

  // A finished visit is the pet's latest checkup (updates the wellness score too).
  if (status === 'completed' && appointment.pet) {
    const petId = appointment.pet._id || appointment.pet;
    const visitDate = appointment.date || new Date();
    const { default: Pet } = await import('../models/Pet.js');
    await Pet.updateOne(
      { _id: petId, $or: [{ lastCheckupDate: null }, { lastCheckupDate: { $lt: visitDate } }] },
      { $set: { lastCheckupDate: visitDate } }
    );
    const { syncPetCareStats } = await import('../utils/careTaskHelpers.js');
    await syncPetCareStats(petId);
  }

  if (isClinicOwner || isAdmin) {
    await Notification.create({
      user: appointment.user,
      type: 'system',
      severity: status === 'confirmed' ? 'done' : status === 'rejected' ? 'overdue' : 'info',
      title: `Appointment ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: `${appointment.clinic?.name || 'Veterinary clinic'} marked your request as ${
        status === 'confirmed' ? 'approved' : status
      }.${vetResponseNote ? ` Note: ${vetResponseNote}` : ''}`.slice(0, 500),
      link: '/appointments',
      relatedId: appointment._id,
    });
  }

  const populated = withPetName(
    await populateForUser(Appointment.findById(appointment._id)).populate(
      'user',
      'name email phone'
    )
  );

  return apiSuccess(
    res,
    { appointment: populated },
    `Appointment marked as ${status}.`
  );
});

