import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Search } from 'lucide-react';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import { Badge, Button, Card } from '../components/ui';
import { IMAGES } from '../constants/images';

const NotFoundPage = () => {
  return (
    <PageTransition className="mx-auto flex min-h-[72vh] max-w-4xl items-center justify-center px-4 py-12">
      <Card
        variant="elevated"
        padding="p-8 sm:p-10"
        className="w-full text-center"
      >
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="mx-auto mb-6 w-48 overflow-hidden rounded-3xl border-4 border-surface-2 shadow-soft"
        >
          <SafeImage
            src={IMAGES.PORTRAIT_DOG_PUG}
            alt="Curious puppy looking for a lost page"
            className="h-48 w-48 object-cover"
          />
        </motion.div>

        <Badge variant="warmth" className="mb-3">
          404 · Trail Went Cold
        </Badge>
        <h1 className="font-display text-3xl font-bold text-ink-900 sm:text-4xl">
          This paw print wandered off the map
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-700">
          We sniffed everywhere, but the page you&apos;re looking for doesn&apos;t
          exist or has been moved. Let&apos;s guide you back to safety.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/">
            <Button leftIcon={<Home className="h-4 w-4" />}>
              Return Home
            </Button>
          </Link>
          <Link to="/lost-found">
            <Button
              variant="outline"
              leftIcon={<Search className="h-4 w-4" />}
            >
              Lost &amp; Found
            </Button>
          </Link>
        </div>
      </Card>
    </PageTransition>
  );
};

export default NotFoundPage;

