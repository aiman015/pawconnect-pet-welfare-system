import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Calendar,
  MapPin,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import api from '../api/axios';
import PageBanner from '../components/layout/PageBanner';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import LostFoundFormModal from '../components/lostfound/LostFoundFormModal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  SkeletonCard,
  Tabs,
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { PET_SPECIES } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { formatDate } from '../utils/formatters';
import { resolveMediaUrl } from '../utils/media';
import { getFriendlyErrorMessage } from '../utils/validators';

const LostFoundPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [activeTab, setActiveTab] = useState('lost'); // lost | found | mine
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [search, setSearch] = useState('');
  const [species, setSpecies] = useState('all');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('all');
  const [city, setCity] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('lost');

  const debouncedSearch = useDebounce(search, 300);
  const debouncedColor = useDebounce(color, 300);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = { page, limit: 9 };
      if (activeTab === 'mine') {
        params.mine = 'true';
      } else {
        params.type = activeTab;
      }
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (species !== 'all') params.species = species;
      if (debouncedColor.trim()) params.color = debouncedColor.trim();
      if (size !== 'all') params.size = size;
      if (city !== 'all') params.city = city;
      if (dateFrom) params.dateFrom = dateFrom;

      const res = await api.get('/lostfound', { params });
      setPosts(res.data?.data?.posts || []);
      setPagination(
        res.data?.data?.pagination || { total: 0, page: 1, totalPages: 1 }
      );
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [
    page,
    activeTab,
    debouncedSearch,
    species,
    debouncedColor,
    size,
    city,
    dateFrom,
  ]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleOpenCreate = (type) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to post a lost or found pet alert.');
      navigate('/login');
      return;
    }
    setModalType(type);
    setModalOpen(true);
  };

  const tabItems = [
    { id: 'lost', label: 'Lost Pets' },
    { id: 'found', label: 'Found Pets' },
    ...(isAuthenticated ? [{ id: 'mine', label: 'My Posts' }] : []),
  ];

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <PageBanner
        image={IMAGES.LOST_DOG}
        imagePos="50% 40%"
        badge="Smart Reunion Matcher"
        title="Lost &amp; Found Pets"
        subtitle="Post missing or found pets and automatically surface percentage matches by breed, color, size, marks, and proximity."
        actions={
          <>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="danger"
            onClick={() => handleOpenCreate('lost')}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Lost Post
          </Button>
          <Button
            variant="outline"
            onClick={() => handleOpenCreate('found')}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Found Post
          </Button>
        </div>
          </>
        }
      />

      {/* Tabs */}
      <Tabs
        activeTab={activeTab}
        onChange={(tab) => {
          setActiveTab(tab);
          setPage(1);
        }}
        tabs={tabItems}
      />

      {/* Filters */}
      <Card padding="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Input
            placeholder="Name, breed, marks..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            leftIcon={<Search className="h-4 w-4" />}
          />
          <Select
            value={species}
            onChange={(e) => {
              setSpecies(e.target.value);
              setPage(1);
            }}
            options={[{ value: 'all', label: 'All Species' }, ...PET_SPECIES]}
          />
          <Input
            placeholder="Color (e.g. Brown)"
            value={color}
            onChange={(e) => {
              setColor(e.target.value);
              setPage(1);
            }}
          />
          <Select
            value={size}
            onChange={(e) => {
              setSize(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Sizes' },
              { value: 'small', label: 'Small' },
              { value: 'medium', label: 'Medium' },
              { value: 'large', label: 'Large' },
            ]}
          />
          <Select
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Cities' },
              { value: 'Islamabad', label: 'Islamabad' },
              { value: 'Rawalpindi', label: 'Rawalpindi' },
              { value: 'Lahore', label: 'Lahore' },
              { value: 'Karachi', label: 'Karachi' },
            ]}
          />
          <Input
            type="date"
            title="From date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </Card>

      {/* Grid */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : errorMsg ? (
        <ErrorState message={errorMsg} onRetry={fetchPosts} />
      ) : posts.length === 0 ? (
        <EmptyState
          title="No posts match these filters"
          description="Try resetting filters or publish a new Lost or Found report."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setSpecies('all');
            setColor('');
            setSize('all');
            setCity('all');
            setDateFrom('');
            setPage(1);
          }}
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => {
              const photo =
                resolveMediaUrl(post.photos?.[0]) || IMAGES.PLACEHOLDER;
              const isReunited = post.status === 'reunited';

              return (
                <Card
                  key={post._id}
                  hoverable
                  padding="p-0"
                  className="flex flex-col overflow-hidden"
                >
                  <div className="relative">
                    <Link to={`/lost-found/${post._id}`}>
                      <SafeImage
                        src={photo}
                        alt={post.petName || post.species}
                        className="h-52 w-full object-cover"
                      />
                    </Link>
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <Badge
                        variant={post.type === 'lost' ? 'danger' : 'sky'}
                        size="sm"
                        dot
                      >
                        {post.type === 'lost' ? 'LOST' : 'FOUND'}
                      </Badge>
                      {isReunited && (
                        <Badge variant="done" size="sm">
                          Reunited!
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div className="space-y-2">
                      <Link
                        to={`/lost-found/${post._id}`}
                        className="font-display text-xl font-bold capitalize text-ink-900 transition hover:text-brand-600 dark:hover:text-brand-300"
                      >
                        {post.petName
                          ? `${post.petName} (${post.species})`
                          : `Found ${post.breed || post.species}`}
                      </Link>
                      <p className="text-xs font-bold text-ink-700">
                        {post.breed ? `${post.breed} · ` : ''}
                        {post.color} · <span className="capitalize">{post.size}</span>
                      </p>
                      <p className="flex items-start gap-1.5 text-xs text-ink-700">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-300" />
                        <span>
                          {post.lastSeenOrFoundLocation?.address},{' '}
                          {post.lastSeenOrFoundLocation?.city}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-700">
                        <Calendar className="h-3.5 w-3.5 text-accent-600" />
                        <span>{formatDate(post.dateTime)}</span>
                      </p>
                    </div>

                    <div className="mt-4 border-t border-ink-700/10 pt-3">
                      <Link to={`/lost-found/${post._id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          fullWidth
                          leftIcon={<Sparkles className="h-3.5 w-3.5 text-brand-600 dark:text-brand-300" />}
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                        >
                          View Details &amp; Matches
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </>
      )}

      <LostFoundFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultType={modalType}
        onCreated={() => fetchPosts()}
      />
    </PageTransition>
  );
};

export default LostFoundPage;

