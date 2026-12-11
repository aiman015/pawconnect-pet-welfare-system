import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Building2,
  CalendarCheck,
  Check,
  Plus,
  Save,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  Input,
  Select,
  SkeletonCard,
  Tabs,
} from '../components/ui';
import { formatDate } from '../utils/formatters';
import {
  getFriendlyErrorMessage,
  isValidEmail,
  isValidPhone,
  PHONE_ERROR,
  EMAIL_ERROR,
} from '../utils/validators';

// Pakistan's rough bounding box, so a clinic pin cannot land in the sea or abroad.
const PK_BOUNDS = { minLat: 23.5, maxLat: 37.2, minLng: 60.8, maxLng: 77.9 };

const validateClinicForm = (form) => {
  const errors = {};
  const name = form.name.trim();
  if (!name) errors.name = 'Clinic name is required.';
  else if (name.length < 3) errors.name = 'Clinic name must be at least 3 characters.';
  else if (name.length > 120) errors.name = 'Clinic name cannot exceed 120 characters.';

  if (!form.phone.trim()) errors.phone = 'Phone number is required.';
  else if (!isValidPhone(form.phone)) errors.phone = PHONE_ERROR;

  if (form.email.trim() && !isValidEmail(form.email)) errors.email = EMAIL_ERROR;

  if (form.website.trim()) {
    try {
      const url = new URL(form.website.trim());
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('bad');
    } catch {
      errors.website = 'Website must be a full link starting with https://';
    }
  }

  const city = form.city.trim();
  if (!city) errors.city = 'City is required.';
  else if (!/^[\p{L}][\p{L}\s.'-]*$/u.test(city)) errors.city = 'City can only contain letters and spaces.';

  if (form.address.trim().length < 5) errors.address = 'Enter the full clinic address (at least 5 characters).';

  const lat = Number(form.lat);
  const lng = Number(form.lng);
  if (form.lat === '' || !Number.isFinite(lat)) errors.lat = 'Latitude must be a number.';
  else if (lat < PK_BOUNDS.minLat || lat > PK_BOUNDS.maxLat) errors.lat = 'Latitude must be inside Pakistan (23.5 to 37.2).';
  if (form.lng === '' || !Number.isFinite(lng)) errors.lng = 'Longitude must be a number.';
  else if (lng < PK_BOUNDS.minLng || lng > PK_BOUNDS.maxLng) errors.lng = 'Longitude must be inside Pakistan (60.8 to 77.9).';

  if (!form.petTypesTreated.length) errors.petTypesTreated = 'Choose at least one pet type.';

  form.doctors.forEach((doc, idx) => {
    if (doc.name.trim() && !doc.specialization?.trim()) {
      errors[`doctor-${idx}`] = 'Add a specialization for this doctor.';
    }
  });
  return errors;
};

const SERVICE_OPTIONS = [
  'emergency',
  'vaccination',
  'surgery',
  'dental',
  'grooming',
  'home-visit',
  'exotic-care',
  'boarding',
  'diagnostics',
];

const PET_SPECIES_OPTIONS = [
  'dog',
  'cat',
  'bird',
  'rabbit',
  'fish',
  'turtle',
  'hamster',
];

const STATUS_BADGE = {
  pending: { label: 'Pending', variant: 'upcoming' },
  confirmed: { label: 'Confirmed', variant: 'done' },
  rejected: { label: 'Declined', variant: 'danger' },
  completed: { label: 'Completed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'default' },
};

const VetConsolePage = () => {
  const [activeTab, setActiveTab] = useState('appointments');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [clinics, setClinics] = useState([]);
  const [selectedClinicId, setSelectedClinicId] = useState('');
  const [appointments, setAppointments] = useState([]);

  // Editable clinic form state
  const [clinicForm, setClinicForm] = useState({
    name: '',
    address: '',
    city: 'Islamabad',
    area: '',
    phone: '',
    email: '',
    website: '',
    lat: '33.7215',
    lng: '73.0551',
    isEmergency: false,
    homeVisit: false,
    services: ['vaccination'],
    petTypesTreated: ['dog', 'cat'],
    doctors: [],
  });
  const [savingClinic, setSavingClinic] = useState(false);
  const [clinicErrors, setClinicErrors] = useState({});

  const updateClinicField = (key) => (e) => {
    const value = e.target.value;
    setClinicForm((p) => ({ ...p, [key]: value }));
    if (clinicErrors[key]) setClinicErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const loadConsole = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [clinicsRes, apptsRes] = await Promise.all([
        api.get('/clinics/my'),
        api.get('/appointments/clinic'),
      ]);
      const myClinics = clinicsRes.data?.data?.clinics || [];
      setClinics(myClinics);
      setAppointments(apptsRes.data?.data?.appointments || []);

      if (myClinics.length > 0) {
        const first = myClinics[0];
        setSelectedClinicId(first._id);
        setClinicForm({
          name: first.name || '',
          address: first.address || '',
          city: first.city || 'Islamabad',
          area: first.area || '',
          phone: first.phone || '',
          email: first.email || '',
          website: first.website || '',
          lat: String(first.location?.coordinates?.[1] ?? '33.7215'),
          lng: String(first.location?.coordinates?.[0] ?? '73.0551'),
          isEmergency: Boolean(first.isEmergency),
          homeVisit: Boolean(first.homeVisit),
          services: first.services || [],
          petTypesTreated: first.petTypesTreated || ['dog', 'cat'],
          doctors: first.doctors || [],
        });
      }
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConsole();
  }, [loadConsole]);

  const handleSelectClinic = (id) => {
    setSelectedClinicId(id);
    const found = clinics.find((c) => c._id === id);
    if (!found) return;
    setClinicForm({
      name: found.name || '',
      address: found.address || '',
      city: found.city || 'Islamabad',
      area: found.area || '',
      phone: found.phone || '',
      email: found.email || '',
      website: found.website || '',
      lat: String(found.location?.coordinates?.[1] ?? '33.7215'),
      lng: String(found.location?.coordinates?.[0] ?? '73.0551'),
      isEmergency: Boolean(found.isEmergency),
      homeVisit: Boolean(found.homeVisit),
      services: found.services || [],
      petTypesTreated: found.petTypesTreated || ['dog', 'cat'],
      doctors: found.doctors || [],
    });
  };

  const handleUpdateAppointment = async (apptId, status) => {
    try {
      const res = await api.patch(`/appointments/${apptId}/status`, {
        status,
        vetResponseNote:
          status === 'confirmed'
            ? 'Confirmed! Please bring any prior vaccination cards.'
            : status === 'rejected'
            ? 'Requested slot unavailable; please choose another time.'
            : '',
      });
      setAppointments((prev) =>
        prev.map((a) => (a._id === apptId ? res.data.data.appointment : a))
      );
      toast.success(`Appointment marked as ${status}.`);
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  const toggleArrayField = (key, value) => {
    setClinicForm((prev) => {
      const list = prev[key] || [];
      return {
        ...prev,
        [key]: list.includes(value)
          ? list.filter((item) => item !== value)
          : [...list, value],
      };
    });
  };

  const handleAddDoctor = () => {
    setClinicForm((prev) => ({
      ...prev,
      doctors: [
        ...prev.doctors,
        {
          name: '',
          specialization: 'General Veterinary',
          qualification: 'DVM',
          availability: 'Mon–Sat · 09:00–18:00',
        },
      ],
    }));
  };

  const handleDoctorChange = (idx, field, val) => {
    setClinicForm((prev) => ({
      ...prev,
      doctors: prev.doctors.map((d, i) =>
        i === idx ? { ...d, [field]: val } : d
      ),
    }));
  };

  const handleRemoveDoctor = (idx) => {
    setClinicForm((prev) => ({
      ...prev,
      doctors: prev.doctors.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveClinic = async (e) => {
    e.preventDefault();
    const errors = validateClinicForm(clinicForm);
    setClinicErrors(errors);
    const firstError = Object.values(errors).find(Boolean);
    if (firstError) {
      toast.error(firstError);
      return;
    }
    setSavingClinic(true);
    try {
      const payload = {
        name: clinicForm.name,
        address: clinicForm.address,
        city: clinicForm.city,
        area: clinicForm.area,
        phone: clinicForm.phone.trim(),
        email: clinicForm.email.trim(),
        website: clinicForm.website.trim(),
        isEmergency: clinicForm.isEmergency,
        homeVisit: clinicForm.homeVisit,
        services: clinicForm.services,
        petTypesTreated: clinicForm.petTypesTreated,
        doctors: clinicForm.doctors.filter((d) => d.name.trim()),
        location: {
          type: 'Point',
          coordinates: [Number(clinicForm.lng), Number(clinicForm.lat)],
        },
      };

      if (selectedClinicId) {
        await api.put(`/clinics/${selectedClinicId}`, payload);
        toast.success('Clinic profile updated!');
      } else {
        await api.post('/clinics', payload);
        toast.success('Clinic created!');
      }
      await loadConsole();
    } catch (error) {
      if (Array.isArray(error?.errors)) {
        const mapped = {};
        error.errors.forEach((item) => {
          if (item?.field) mapped[item.field.replace('location.coordinates', 'lat')] = item.message;
        });
        setClinicErrors((prev) => ({ ...prev, ...mapped }));
      }
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setSavingClinic(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState message={errorMsg} onRetry={loadConsole} />
      </div>
    );
  }

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <Badge variant="success" className="mb-2">
          Veterinary Clinic Portal
        </Badge>
        <h1 className="font-display text-3xl font-bold text-ink-900">
          Clinic &amp; Appointment Console
        </h1>
        <p className="mt-1 text-sm text-ink-700">
          Accept or decline incoming pet parent requests and keep your clinic
          services, hours, and doctors updated.
        </p>
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          {
            id: 'appointments',
            label: 'Appointment Requests',
            icon: CalendarCheck,
            count: appointments.filter((a) => a.status === 'pending').length,
          },
          {
            id: 'clinic',
            label: 'Manage Clinic & Doctors',
            icon: Building2,
            count: clinics.length,
          },
        ]}
      />

      {activeTab === 'appointments' && (
        <div className="space-y-4">
          {appointments.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No appointment requests yet"
              description="When pet parents book visits at your clinic, they will appear right here."
            />
          ) : (
            appointments.map((appt) => {
              const st = STATUS_BADGE[appt.status] || STATUS_BADGE.pending;
              return (
                <Card key={appt._id} padding="p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={st.variant} dot>
                          {st.label}
                        </Badge>
                        <Badge variant="subtle" size="sm">
                          {appt.clinic?.name}
                        </Badge>
                        {appt.pet?.name && (
                          <Badge variant="brand" size="sm">
                            {appt.pet.name} ({appt.pet.species})
                          </Badge>
                        )}
                      </div>

                      <p className="font-display text-lg font-bold text-ink-900">
                        {appt.user?.name || 'Pet Parent'} ·{' '}
                        <span className="text-sm font-semibold text-ink-700">
                          {formatDate(appt.date)} at {appt.time}
                        </span>
                      </p>
                      <p className="text-xs font-bold text-ink-700">
                        Requested Doctor: {appt.doctor} · Phone:{' '}
                        {appt.user?.phone || appt.user?.email}
                      </p>
                      <p className="text-sm text-ink-900">{appt.reason}</p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      {appt.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              handleUpdateAppointment(appt._id, 'confirmed')
                            }
                            leftIcon={<Check className="h-3.5 w-3.5" />}
                          >
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() =>
                              handleUpdateAppointment(appt._id, 'rejected')
                            }
                            leftIcon={<X className="h-3.5 w-3.5" />}
                          >
                            Decline
                          </Button>
                        </>
                      )}
                      {appt.status === 'confirmed' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleUpdateAppointment(appt._id, 'completed')
                          }
                        >
                          Mark Completed
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'clinic' && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-3">
              <Stethoscope className="h-5 w-5 text-brand-500" />
              <h2 className="font-display text-xl font-bold text-ink-900">
                {selectedClinicId ? 'Edit Clinic Details' : 'Register Clinic'}
              </h2>
            </div>

            {clinics.length > 1 && (
              <Select
                value={selectedClinicId}
                onChange={(e) => handleSelectClinic(e.target.value)}
                wrapperClassName="w-64"
                options={clinics.map((c) => ({
                  value: c._id,
                  label: c.name,
                }))}
              />
            )}
          </CardHeader>

          <CardBody>
            <form onSubmit={handleSaveClinic} className="space-y-5" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Clinic Name"
                  required
                  value={clinicForm.name}
                  error={clinicErrors.name}
                  onChange={updateClinicField('name')}
                />
                <Input
                  label="Phone"
                  required
                  type="tel"
                  inputMode="tel"
                  placeholder="051 1234567 or 0300 1234567"
                  value={clinicForm.phone}
                  error={clinicErrors.phone}
                  onChange={updateClinicField('phone')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="City"
                  required
                  value={clinicForm.city}
                  error={clinicErrors.city}
                  onChange={updateClinicField('city')}
                />
                <Input
                  label="Area / Sector"
                  value={clinicForm.area}
                  error={clinicErrors.area}
                  onChange={updateClinicField('area')}
                />
                <Input
                  label="Email"
                  type="email"
                  placeholder="clinic@example.com"
                  value={clinicForm.email}
                  error={clinicErrors.email}
                  onChange={updateClinicField('email')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full Address"
                  required
                  value={clinicForm.address}
                  error={clinicErrors.address}
                  onChange={updateClinicField('address')}
                />
                <Input
                  label="Official Website (optional)"
                  type="url"
                  placeholder="https://yourclinic.pk"
                  helperText="The Contact button on your clinic card opens this link."
                  value={clinicForm.website}
                  error={clinicErrors.website}
                  onChange={updateClinicField('website')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Latitude"
                  inputMode="decimal"
                  value={clinicForm.lat}
                  error={clinicErrors.lat}
                  onChange={updateClinicField('lat')}
                />
                <Input
                  label="Longitude"
                  inputMode="decimal"
                  value={clinicForm.lng}
                  error={clinicErrors.lng}
                  onChange={updateClinicField('lng')}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between rounded-xl bg-surface-2/60 px-4 py-3 text-xs font-bold text-ink-900">
                  <span>24/7 Emergency Services Available</span>
                  <input
                    type="checkbox"
                    checked={clinicForm.isEmergency}
                    onChange={(e) =>
                      setClinicForm((p) => ({
                        ...p,
                        isEmergency: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-danger"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-xl bg-surface-2/60 px-4 py-3 text-xs font-bold text-ink-900">
                  <span>Home Visits Available</span>
                  <input
                    type="checkbox"
                    checked={clinicForm.homeVisit}
                    onChange={(e) =>
                      setClinicForm((p) => ({
                        ...p,
                        homeVisit: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-brand-500"
                  />
                </label>
              </div>

              {/* Services Chips */}
              <div>
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink-700">
                  Services Offered
                </p>
                <div className="flex flex-wrap gap-2">
                  {SERVICE_OPTIONS.map((srv) => {
                    const active = clinicForm.services.includes(srv);
                    return (
                      <button
                        key={srv}
                        type="button"
                        onClick={() => toggleArrayField('services', srv)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                          active
                            ? 'bg-brand-500 text-white'
                            : 'bg-surface-2 text-ink-900 hover:bg-warmth-50 dark:hover:bg-warmth-700/20'
                        }`}
                      >
                        {srv.replace('-', ' ')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pet Types */}
              <div>
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink-700">
                  Pet Types Treated
                </p>
                <div className="flex flex-wrap gap-2">
                  {PET_SPECIES_OPTIONS.map((sp) => {
                    const active = clinicForm.petTypesTreated.includes(sp);
                    return (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => toggleArrayField('petTypesTreated', sp)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                          active
                            ? 'bg-success-700 text-white'
                            : 'bg-surface-2 text-ink-900 hover:bg-success-50 dark:hover:bg-success/15'
                        }`}
                      >
                        {sp}
                      </button>
                    );
                  })}
                </div>
                {clinicErrors.petTypesTreated && (
                  <p className="mt-1.5 text-xs font-semibold text-danger">
                    {clinicErrors.petTypesTreated}
                  </p>
                )}
              </div>

              {/* Doctors List */}
              <div className="rounded-2xl border border-ink-700/10 bg-surface-2/40 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-ink-900">
                    Clinic Doctors
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddDoctor}
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                  >
                    Add Doctor
                  </Button>
                </div>

                {clinicForm.doctors.map((doc, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2 rounded-xl border border-ink-700/10 bg-ivory p-3 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-3">
                      <Input
                        placeholder="Doctor Name"
                        value={doc.name}
                        onChange={(e) =>
                          handleDoctorChange(idx, 'name', e.target.value)
                        }
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        placeholder="Specialization"
                        error={clinicErrors[`doctor-${idx}`]}
                        value={doc.specialization}
                        onChange={(e) =>
                          handleDoctorChange(
                            idx,
                            'specialization',
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Input
                        placeholder="Qualification"
                        value={doc.qualification}
                        onChange={(e) =>
                          handleDoctorChange(
                            idx,
                            'qualification',
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        placeholder="Availability"
                        value={doc.availability}
                        onChange={(e) =>
                          handleDoctorChange(
                            idx,
                            'availability',
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <div className="flex items-center justify-end sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => handleRemoveDoctor(idx)}
                        className="rounded-lg p-2 text-danger hover:bg-danger-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <Button
                type="submit"
                size="lg"
                loading={savingClinic}
                leftIcon={<Save className="h-4 w-4" />}
              >
                {savingClinic ? 'Saving Clinic…' : 'Save Clinic Profile'}
              </Button>
            </form>
          </CardBody>
        </Card>
      )}
    </PageTransition>
  );
};

export default VetConsolePage;

