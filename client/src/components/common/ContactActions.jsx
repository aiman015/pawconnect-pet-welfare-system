import { Mail, MessageCircle, Phone } from 'lucide-react';
import { getMailHref, getWhatsAppHref } from '../../utils/contactLinks';
import { cn } from '../../utils/cn';

/**
 * Phone number + email with two quick buttons: WhatsApp and Email.
 * `message` is typed into WhatsApp for the user (they can edit it).
 * tone="danger" uses red for emergency contacts.
 */
const ContactActions = ({
  phone = '',
  email = '',
  message = '',
  emailSubject = '',
  tone = 'brand',
  size = 'md',
  className = '',
}) => {
  const whatsapp = getWhatsAppHref(phone, message);
  const mail = getMailHref(email, emailSubject);

  if (!phone && !email) return null;

  const isDanger = tone === 'danger';
  const textSize = size === 'sm' ? 'text-xs' : 'text-sm';
  const chip =
    'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25';

  return (
    <div className={cn('space-y-2', className)}>
      {phone && (
        <p
          className={cn(
            'inline-flex items-center gap-2 font-bold',
            textSize,
            isDanger ? 'text-danger' : 'text-ink-900'
          )}
        >
          <Phone className={cn('h-4 w-4', isDanger ? 'text-danger' : 'text-brand-500')} />
          {phone}
        </p>
      )}
      {email && (
        <p className={cn('flex items-center gap-2 break-all text-ink-700', textSize)}>
          <Mail className="h-4 w-4 shrink-0 text-brand-500" />
          {email}
        </p>
      )}

      {(whatsapp || mail) && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(chip, 'border-[#25D366] bg-[#25D366] text-white hover:bg-[#1EB955]')}
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
            </a>
          )}
          {mail && (
            <a
              href={mail}
              className={cn(chip, 'border-ink-700/20 bg-surface text-ink-900 hover:bg-surface-2')}
            >
              <Mail className="h-3.5 w-3.5" /> Email
            </a>
          )}
        </div>
      )}
    </div>
  );
};

export default ContactActions;
