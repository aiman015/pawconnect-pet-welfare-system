import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { MessageCircle, Phone } from 'lucide-react';
import { getTelHref, getWhatsAppHref } from '../../utils/contactLinks';
import { cn } from '../../utils/cn';

// Phones and tablets (touch screens) can dial; laptops usually cannot.
const useCanDial = () => {
  const query = '(pointer: coarse)';
  const [canDial, setCanDial] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return undefined;
    const update = () => setCanDial(mq.matches);
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);
  return Boolean(canDial);
};

/**
 * A phone number that always does something useful when clicked:
 *  - on a phone: opens the dialler with the number
 *  - on a computer: copies the number and says so (a laptop cannot dial)
 * Mobile numbers also get a WhatsApp button. Numbers that are not valid
 * are shown as plain text instead of a broken link.
 */
const PhoneNumberButton = ({
  phone,
  label,
  whatsappMessage = '',
  variant = 'soft', // soft | danger | solid
  size = 'sm', // sm | lg
  showWhatsApp = true,
  className = '',
}) => {
  const canDial = useCanDial();
  const value = String(phone || '').trim();
  const tel = getTelHref(value);
  const whatsapp = showWhatsApp ? getWhatsAppHref(value, whatsappMessage) : '';

  if (!value) return null;
  if (!tel) {
    return <span className={cn('text-xs font-bold text-ink-700', className)}>{value}</span>;
  }

  const handleClick = async (event) => {
    if (canDial) return; // let the tel: link open the dialler
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${value} copied. Dial it from your phone.`);
    } catch {
      toast(`Call ${value} from your phone.`, { icon: '📞' });
    }
  };

  const styles = {
    soft: 'bg-ivory text-brand-500 shadow-soft-sm hover:bg-brand-50 border border-ink-700/10 dark:bg-surface-2 dark:text-brand-200 dark:border-line dark:hover:bg-brand-500/25',
    danger: 'bg-danger text-white hover:bg-danger-hover border border-danger',
    solid: 'bg-brand-500 text-white hover:bg-brand-600 border border-brand-500',
  };
  const sizes = {
    sm: 'gap-1.5 px-3 py-2 text-xs',
    lg: 'gap-2 px-5 py-3 text-sm',
  };

  return (
    <span className={cn('inline-flex flex-wrap items-center gap-1.5', className)}>
      <a
        href={tel}
        onClick={handleClick}
        title={canDial ? `Call ${value}` : `Copy ${value} to call from your phone`}
        aria-label={`${label || 'Call'} ${value}`}
        className={cn(
          'inline-flex items-center whitespace-nowrap rounded-xl font-extrabold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
          styles[variant] || styles.soft,
          sizes[size] || sizes.sm
        )}
      >
        <Phone className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
        {label || value}
      </a>
      {whatsapp && (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`WhatsApp ${value}`}
          title={`WhatsApp ${value}`}
          className={cn(
            'inline-flex items-center justify-center rounded-xl bg-[#25D366] text-white transition hover:bg-[#1EB955] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/30',
            size === 'lg' ? 'h-11 w-11' : 'h-8 w-8'
          )}
        >
          <MessageCircle className={size === 'lg' ? 'h-5 w-5' : 'h-4 w-4'} />
        </a>
      )}
    </span>
  );
};

export default PhoneNumberButton;
