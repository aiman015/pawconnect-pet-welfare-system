import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search } from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import { IMAGES } from '../constants/images';
import PageHeader from '../components/layout/PageHeader';
import PetCard from '../components/pets/PetCard';
import PetFormModal from '../components/pets/PetFormModal';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  SkeletonCard,
} from '../components/ui';
import { PET_SPECIES } from '../constants/theme';
import { useDebounce } from '../hooks/useDebounce';
import { cn } from '../utils/cn';
import { getFriendlyErrorMessage } from '../utils/validators';

const MyPetsPage = () => {
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingPet, setEditingPet] = useState(null);
  const [deletingPet, setDeletingPet] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const fetchPets = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {};
      if (speciesFilter !== 'all') params.species = speciesFilter;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await api.get('/pets', { params });
      setPets(res.data?.data?.pets || []);
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [speciesFilter, debouncedSearch]);

  useEffect(() => {
    fetchPets();
  }, [fetchPets]);

  const handleOpenAdd = () => {
    setEditingPet(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (pet) => {
    setEditingPet(pet);
    setFormOpen(true);
  };

  const handleSaved = (savedPet, wasEditing) => {
    setPets((prev) => {
      if (wasEditing) {
        return prev.map((item) =>
          (item._id || item.id) === (savedPet._id || savedPet.id)
            ? savedPet
            : item
        );
      }
      return [savedPet, ...prev];
    });
  };

  const handleConfirmDelete = async () => {
    if (!deletingPet) return;
    setDeleting(true);
    try {
      const id = deletingPet._id || deletingPet.id;
      await api.delete(`/pets/${id}`);
      setPets((prev) => prev.filter((item) => (item._id || item.id) !== id));
      toast.success(`${deletingPet.name}'s profile removed.`);
      setDeletingPet(null);
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        image={IMAGES.DOG_CAT_PLAY}
        imagePos="50% 40%"
        badge="Pet Profiles"
        title="My Companions"
        subtitle="Track health records, vaccination timelines, emergency contacts, and wellness scores for all your pets."
        actions={
          <Button
            size="md"
            onClick={handleOpenAdd}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Pet Profile
          </Button>
        }
      />

      {/* Search & Species Filter */}
      <div className="mb-8 space-y-4 rounded-2xl border border-line bg-surface p-4 shadow-soft-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Input
            placeholder="Search by pet name, breed, or color..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            wrapperClassName="md:max-w-sm"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            {[{ value: 'all', label: 'All Species' }, ...PET_SPECIES].map(
              (sp) => {
                const active = speciesFilter === sp.value;
                return (
                  <button
                    key={sp.value}
                    type="button"
                    onClick={() => setSpeciesFilter(sp.value)}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-xs font-extrabold transition',
                      active
                        ? 'bg-brand-500 text-white shadow-soft-sm'
                        : 'bg-surface-2/70 text-ink-700 hover:bg-surface-2 hover:text-ink-900'
                    )}
                  >
                    {sp.label}
                  </button>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <SkeletonCard key={n} />
          ))}
        </div>
      ) : errorMsg ? (
        <ErrorState message={errorMsg} onRetry={fetchPets} />
      ) : pets.length === 0 ? (
        <EmptyState
          illustration="pets"
          title={
            search || speciesFilter !== 'all'
              ? 'No matching pet profiles'
              : 'No pets added yet'
          }
          description={
            search || speciesFilter !== 'all'
              ? 'Try clearing your search or selecting All Species.'
              : 'Create your first pet profile to unlock wellness scoring, vaccination tracking, and emergency cards.'
          }
          actionLabel={
            search || speciesFilter !== 'all'
              ? 'Reset Filters'
              : 'Add Your First Pet'
          }
          onAction={() => {
            if (search || speciesFilter !== 'all') {
              setSearch('');
              setSpeciesFilter('all');
            } else {
              handleOpenAdd();
            }
          }}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pets.map((pet) => (
            <PetCard
              key={pet._id || pet.id}
              pet={pet}
              onEdit={handleOpenEdit}
              onDelete={setDeletingPet}
            />
          ))}
        </div>
      )}

      {/* Multi-step Add/Edit Wizard */}
      <PetFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        initialPet={editingPet}
        onSaved={handleSaved}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingPet)}
        onClose={() => setDeletingPet(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title={`Remove ${deletingPet?.name || 'Pet'}?`}
        message="This will archive the pet profile from your active pets list."
        confirmLabel="Remove Pet"
      />
    </PageTransition>
  );
};

export default MyPetsPage;

