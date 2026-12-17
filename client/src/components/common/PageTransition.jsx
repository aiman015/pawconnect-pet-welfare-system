import { motion, useReducedMotion } from 'framer-motion';
import { MOTION_VARIANTS } from '../../constants/theme';
import { cn } from '../../utils/cn';

const PageTransition = ({ children, className = '' }) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={cn('w-full', className)}>{children}</div>;
  }

  return (
    <motion.div
      variants={MOTION_VARIANTS.page}
      initial="initial"
      animate="animate"
      exit="exit"
      className={cn('w-full', className)}
    >
      {children}
    </motion.div>
  );
};

export default PageTransition;
