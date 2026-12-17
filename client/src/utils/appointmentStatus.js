// One place that names every appointment status so the dashboards, the
// My Appointments page and the detail modal always agree.
export const APPOINTMENT_STATUS_META = {
  pending: { label: 'Pending', variant: 'upcoming', hint: 'Waiting for the clinic to respond.' },
  confirmed: { label: 'Approved', variant: 'done', hint: 'The clinic approved this visit.' },
  rejected: { label: 'Rejected', variant: 'danger', hint: 'The clinic could not accept this request.' },
  completed: { label: 'Completed', variant: 'success', hint: 'This visit has taken place.' },
  cancelled: { label: 'Cancelled', variant: 'default', hint: 'This request was cancelled.' },
};

export const getAppointmentStatus = (status) =>
  APPOINTMENT_STATUS_META[status] || APPOINTMENT_STATUS_META.pending;

export const getAppointmentPetName = (appt) =>
  appt?.petName || appt?.pet?.name || appt?.adoptablePet?.name || '';
