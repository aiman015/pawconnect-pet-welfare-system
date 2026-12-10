import { cn } from '../../utils/cn';
import { useSpotlight } from '../../hooks/useSpotlight';

/** A surface that glows under the cursor. Use `as` to render a Link/anchor. */
const SpotlightCard = ({
  as: Tag = 'div',
  warm = false,
  className = '',
  children,
  ...props
}) => {
  const onMove = useSpotlight();
  return (
    <Tag
      onMouseMove={onMove}
      className={cn('spotlight', warm && 'spotlight-warm', className)}
      {...props}
    >
      {children}
    </Tag>
  );
};

export default SpotlightCard;
