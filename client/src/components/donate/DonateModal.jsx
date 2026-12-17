import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  CreditCard,
  HeartHandshake,
  PackagePlus,
  Plus,
  Printer,
  Repeat,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { Button, Input, Modal, Select, Textarea, Badge } from '../ui';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { firstFormError, getFriendlyErrorMessage } from '../../utils/validators';

// MM/YY card expiry must be this month or later (and not absurdly far ahead).
const isExpiryInFuture = (value) => {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(String(value || '').trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  const current = now.getFullYear() * 12 + now.getMonth();
  const expiry = year * 12 + (month - 1);
  return expiry >= current && expiry <= current + 20 * 12;
};
import { IMAGES } from '../../constants/images';

const PRESET_AMOUNTS = [500, 1000, 2500, 5000, 10000];

const CATEGORY_OPTIONS = [
  { value: 'emergency-rescue', label: 'Emergency Rescue' },
  { value: 'surgery', label: 'Surgery & Medical Care' },
  { value: 'medicine', label: 'Medicines & Recovery' },
  { value: 'vaccination', label: 'Vaccination' },
  { value: 'food', label: 'Nutritious Food' },
  { value: 'shelter', label: 'Shelter & Boarding' },
  { value: 'supplies', label: 'Supplies & Blankets' },
  { value: 'monthly-sponsorship', label: 'Monthly Sponsorship' },
];

const donationSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: 'Enter a valid amount' })
    .int('Enter a whole number of rupees')
    .min(1, 'Minimum simulated donation is Rs. 1')
    .max(5000000, 'Maximum simulated donation is Rs. 5,000,000'),
  category: z.string().min(1, 'Select a category'),
  type: z.enum(['one-time', 'monthly']),
  donorName: z
    .string()
    .trim()
    .max(80, 'Name cannot exceed 80 characters')
    .refine((v) => !v || /^[\p{L}][\p{L}\p{M}\s.'-]*$/u.test(v), 'Name can only contain letters and spaces')
    .optional(),
  message: z.string().max(400, 'Message cannot exceed 400 characters').optional(),
  isAnonymous: z.boolean().optional(),
  cardHolder: z
    .string()
    .trim()
    .min(2, 'Enter demo cardholder name'),
  cardNumber: z
    .string()
    .transform((v) => v.replace(/\s+/g, ''))
    .refine((v) => /^\d{16}$/.test(v), 'Enter 16 digits for simulated card'),
  cardExpiry: z
    .string()
    .trim()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Use MM/YY format')
    .refine((v) => isExpiryInFuture(v), 'This card has expired. Use a future MM/YY date'),
  cardCvv: z
    .string()
    .trim()
    .regex(/^\d{3,4}$/, '3 or 4 digit CVV'),
});

const DonateModal = ({ isOpen, onClose, campaign, onSuccess }) => {
  const { user } = useAuth();
  const [receipt, setReceipt] = useState(null);
  const [suppliesItems, setSuppliesItems] = useState([]);
  const [newSupplyItem, setNewSupplyItem] = useState('');
  const [newSupplyQty, setNewSupplyQty] = useState(1);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(donationSchema),
    defaultValues: {
      amount: 1000,
      category: campaign?.category || 'emergency-rescue',
      type:
        campaign?.category === 'monthly-sponsorship' ? 'monthly' : 'one-time',
      donorName: user?.name || '',
      message: '',
      isAnonymous: false,
      cardHolder: user?.name || '',
      cardNumber: '',
      cardExpiry: '',
      cardCvv: '',
    },
  });

  const currentAmount = watch('amount');
  const currentType = watch('type');
  const currentCategory = watch('category');
  const isAnonymous = watch('isAnonymous');

  useEffect(() => {
    if (isOpen && campaign) {
      setReceipt(null);
      setSuppliesItems([]);
      reset({
        amount: 1000,
        category: campaign.category || 'emergency-rescue',
        type:
          campaign.category === 'monthly-sponsorship' ? 'monthly' : 'one-time',
        donorName: user?.name || '',
        message: '',
        isAnonymous: false,
        cardHolder: user?.name || '',
        cardNumber: '',
        cardExpiry: '',
        cardCvv: '',
      });
    }
  }, [isOpen, campaign, user, reset]);

  const fillDemoCard = () => {
    setValue('cardHolder', user?.name || 'PawConnect Supporter', {
      shouldValidate: true,
    });
    setValue('cardNumber', '4242 4242 4242 4242', { shouldValidate: true });
    setValue('cardExpiry', '12/28', { shouldValidate: true });
    setValue('cardCvv', '424', { shouldValidate: true });
  };

  const handleAddSupply = () => {
    if (!newSupplyItem.trim()) return;
    setSuppliesItems((prev) => [
      ...prev,
      {
        item: newSupplyItem.trim(),
        quantity: Math.max(1, Number(newSupplyQty) || 1),
      },
    ]);
    setNewSupplyItem('');
    setNewSupplyQty(1);
  };

  const handleRemoveSupply = (idx) => {
    setSuppliesItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const onSubmit = async (values) => {
    if (!campaign?._id) return;
    try {
      const { data } = await api.post(`/campaigns/${campaign._id}/donate`, {
        amount: Number(values.amount),
        category: values.category,
        type: values.type,
        donorName: values.donorName,
        message: values.message,
        isAnonymous: Boolean(values.isAnonymous),
        suppliesItems,
      });

      const createdDonation = data.data.donation;
      const updatedCampaign = data.data.campaign;

      setReceipt({
        donation: createdDonation,
        campaign: updatedCampaign,
      });

      confetti({
        particleCount: 85,
        spread: 70,
        origin: { y: 0.65 },
        colors: ['#C8553D', '#E9A23B', '#7C9A82', '#F4C7B8'],
      });

      toast.success('Simulated donation recorded! Thank you.');
      onSuccess?.(updatedCampaign, createdDonation);
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  if (!campaign) return null;

  return (
    <Modal
      image={IMAGES.PET_SUPPLIES}
      eyebrow="Support a rescue"
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={
        receipt
          ? 'Simulated Donation Receipt'
          : `Support ${campaign.petName || 'this campaign'}`
      }
      subtitle={
        receipt
          ? 'Demo confirmation — no real money was charged'
          : campaign.title
      }
    >
      {receipt ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-success/35 bg-success-50/70 p-5 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-success text-white shadow-sm">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <Badge variant="success" className="mb-2">
              Simulated Payment Successful (Demo)
            </Badge>
            <h3 className="font-display text-2xl font-bold text-ink-900">
              Thank you for helping {campaign.petName || 'this campaign'}!
            </h3>
            <p className="mt-1 text-sm text-ink-700">
              Your kind pledge brings {campaign.petName || 'this campaign'} closer to its goal.
            </p>
          </div>

          <div className="rounded-2xl border border-ink-700/15 bg-surface p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700/10 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-ink-700">
                  Receipt Number
                </p>
                <p className="font-mono text-sm font-extrabold text-ink-900">
                  {receipt.donation.receiptNumber}
                </p>
              </div>
              <Badge variant="accent">
                {receipt.donation.type === 'monthly'
                  ? 'Monthly Sponsorship'
                  : 'One-Time Gift'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-ink-700">Amount (Simulated)</p>
                <p className="font-extrabold text-brand-500 text-lg">
                  {formatCurrency(receipt.donation.amount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-700">Date</p>
                <p className="font-bold text-ink-900">
                  {formatDate(receipt.donation.createdAt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-700">Supporter</p>
                <p className="font-bold text-ink-900">
                  {receipt.donation.isAnonymous
                    ? 'Anonymous Supporter'
                    : receipt.donation.donorName}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-700">Category</p>
                <p className="font-bold text-ink-900 capitalize">
                  {receipt.donation.category?.replace(/-/g, ' ')}
                </p>
              </div>
            </div>

            {receipt.donation.suppliesItems?.length > 0 && (
              <div className="rounded-xl bg-surface-2/50 p-3">
                <p className="mb-1 text-xs font-bold text-ink-900">
                  Included Supplies Pledge:
                </p>
                <ul className="space-y-1 text-xs text-ink-700">
                  {receipt.donation.suppliesItems.map((s, idx) => (
                    <li key={idx}>
                      • {s.quantity}× {s.item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {receipt.donation.message && (
              <div className="rounded-xl bg-ivory p-3 text-xs italic text-ink-700">
                &ldquo;{receipt.donation.message}&rdquo;
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => window.print()}
            >
              <Printer className="h-4 w-4" />
              Print Receipt
            </Button>
            <Button type="button" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit, (formErrors) =>
            toast.error(firstFormError(formErrors) || 'Please fix the highlighted fields.')
          )}
          className="space-y-5"
          noValidate
        >
          {/* Simulated Warning Banner */}
          <div className="flex items-start gap-3 rounded-2xl border border-accent-500/45 bg-accent-50 p-3.5 text-xs text-ink-900">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent-500" />
            <div>
              <p className="font-extrabold">
                Simulated Payment (Demo Mode Only)
              </p>
              <p className="text-ink-700">
                No real bank transaction occurs. Use any 16-digit test number or
                click &ldquo;Fill Demo Card&rdquo; below to simulate a receipt.
              </p>
            </div>
          </div>

          {/* Donation Frequency */}
          <div>
            <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-ink-700">
              Contribution Frequency
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  id: 'one-time',
                  title: 'One-Time Gift',
                  desc: 'Immediate support',
                  icon: HeartHandshake,
                },
                {
                  id: 'monthly',
                  title: 'Monthly Sponsorship',
                  desc: 'Ongoing pet care pledge',
                  icon: Repeat,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = currentType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setValue('type', opt.id)}
                    className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all ${
                      active
                        ? 'text-brand-500 text-brand-500/10 shadow-xs'
                        : 'border-ink-700/15 bg-surface hover:bg-surface-2/50'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 shrink-0 ${
                        active ? 'text-brand-500' : 'text-ink-700'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-extrabold text-ink-900">
                        {opt.title}
                      </p>
                      <p className="text-[11px] text-ink-700">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preset Amounts + Custom Input */}
          <div>
            <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-ink-700">
              Select Amount (PKR)
            </label>
            <div className="mb-3 flex flex-wrap gap-2">
              {PRESET_AMOUNTS.map((amt) => {
                const active = Number(currentAmount) === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() =>
                      setValue('amount', amt, { shouldValidate: true })
                    }
                    className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-all ${
                      active
                        ? 'text-brand-500 text-brand-500 text-white'
                        : 'border-ink-700/15 bg-surface text-ink-900 hover:bg-brand-500/40'
                    }`}
                  >
                    Rs. {amt.toLocaleString()}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                type="number"
                label="Custom Amount (PKR)"
                min={1}
                max={5000000}
                step={1}
                inputMode="numeric"
                onKeyDown={(e) => {
                  if (['-', '+', 'e', 'E', '.'].includes(e.key)) e.preventDefault();
                }}
                error={errors.amount?.message}
                {...register('amount')}
              />
              <Select
                label="Allocation Category"
                options={CATEGORY_OPTIONS}
                error={errors.category?.message}
                {...register('category')}
              />
            </div>
          </div>

          {/* Supplies Builder */}
          <div className="rounded-2xl border border-ink-700/10 bg-surface-2/35 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink-900">
                <PackagePlus className="h-4 w-4 success" />
                {currentCategory === 'supplies'
                  ? 'Add Supplies Items & Quantities'
                  : 'Optional: Add Specific Supplies Items'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newSupplyItem}
                onChange={(e) => setNewSupplyItem(e.target.value)}
                placeholder="e.g., Warm kennel blanket, Puppy kibble bag"
                className="flex-1 min-w-[180px] rounded-xl border border-ink-700/15 bg-surface px-3 py-2 text-xs text-ink-900 focus:border-brand-500 focus:outline-none"
              />
              <input
                type="number"
                min={1}
                max={100}
                value={newSupplyQty}
                onChange={(e) => setNewSupplyQty(e.target.value)}
                className="w-20 rounded-xl border border-ink-700/15 bg-surface px-3 py-2 text-xs text-ink-900 focus:border-brand-500 focus:outline-none"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddSupply}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Add
              </Button>
            </div>
            {suppliesItems.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {suppliesItems.map((entry, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-full border border-success/35 bg-surface px-3 py-1 text-xs font-bold text-ink-900"
                  >
                    {entry.quantity}× {entry.item}
                    <button
                      type="button"
                      onClick={() => handleRemoveSupply(idx)}
                      className="text-danger hover:opacity-75"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Supporter Details */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Supporter Display Name"
              disabled={isAnonymous}
              placeholder={isAnonymous ? 'Hidden (Anonymous)' : 'Your name'}
              error={errors.donorName?.message}
              {...register('donorName')}
            />
            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-ink-700/15 bg-surface px-3.5 py-2.5 text-xs font-bold text-ink-900 w-full">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-brand-500"
                  {...register('isAnonymous')}
                />
                Donate anonymously on public supporters list
              </label>
            </div>
          </div>

          <Textarea
            label="Encouragement Note (Optional)"
            rows={2}
            placeholder={`Write a warm message for ${campaign.petName || 'the animals'} and the rescuers...`}
            error={errors.message?.message}
            {...register('message')}
          />

          {/* Simulated Payment Card Form */}
          <div className="rounded-2xl border border-ink-700/15 bg-surface p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ink-900">
                <CreditCard className="h-4 w-4 text-brand-500" />
                Simulated Payment Details (Demo Only)
              </p>
              <button
                type="button"
                onClick={fillDemoCard}
                className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-3 py-1 text-[11px] font-bold text-brand-500 hover:bg-brand-500 hover:text-white transition-colors"
              >
                <Sparkles className="h-3 w-3" />
                Fill Demo Card
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Cardholder Name (Demo)"
                placeholder="Name on test card"
                error={errors.cardHolder?.message}
                {...register('cardHolder')}
              />
              <Input
                label="16-Digit Demo Card Number"
                placeholder="4242 4242 4242 4242"
                maxLength={19}
                error={errors.cardNumber?.message}
                {...register('cardNumber')}
              />
              <Input
                label="Expiry (MM/YY)"
                placeholder="12/28"
                maxLength={5}
                error={errors.cardExpiry?.message}
                {...register('cardExpiry')}
              />
              <Input
                label="Demo CVV"
                placeholder="424"
                maxLength={4}
                error={errors.cardCvv?.message}
                {...register('cardCvv')}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-ink-700">
              Total Simulated Pledge:{' '}
              <strong className="text-ink-900">
                {formatCurrency(currentAmount || 0)}
              </strong>{' '}
              ({currentType === 'monthly' ? 'Monthly' : 'One-Time'})
            </p>
            <div className="flex gap-2.5">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" loading={isSubmitting} leftIcon={<HeartHandshake className="h-4 w-4" />}>
                Complete Simulated Donation
              </Button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default DonateModal;
