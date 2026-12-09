import { useId, type FormEvent, type MouseEvent } from 'react';
import { Loader2, TicketPercent } from 'lucide-react';
import { createPromoCode } from '../../api/adminApi';
import { ModalFrame } from '../../components/ui/ModalFrame';
import { useForm } from '../../hooks/useForm';
import type { PromoCodeType } from '../../types/promoCode';
import type { FieldErrors } from '../../utils/validation';

interface PromoCodeForm {
  code: string;
  type: PromoCodeType;
  amount: string;
  startsAt: string;
  expiresAt: string;
}

const TYPE_OPTIONS: { value: PromoCodeType; label: string; unit: string }[] = [
  { value: 'PERCENTAGE', label: 'Pourcentage', unit: '%' },
  { value: 'FIXED_AMOUNT', label: 'Montant fixe', unit: '€' },
];

const todayKey = () => {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  return today.toISOString().slice(0, 10);
};

/** `AAAA-MM-JJ` (champ date) → date ISO, au début ou à la fin de la journée locale. */
const toIsoDate = (day: string, endOfDay: boolean) =>
  new Date(`${day}T${endOfDay ? '23:59:59' : '00:00:00'}`).toISOString();

function validate(values: PromoCodeForm): FieldErrors<PromoCodeForm> {
  const amount = Number(values.amount.replace(',', '.'));
  return {
    code: !values.code.trim()
      ? 'Le code est obligatoire.'
      : /^[A-Z0-9_-]{3,30}$/.test(values.code)
        ? undefined
        : 'De 3 à 30 caractères : lettres, chiffres, - ou _.',
    amount: !values.amount
      ? 'La réduction est obligatoire.'
      : !Number.isFinite(amount) || amount <= 0
        ? 'La réduction doit être un nombre positif.'
        : values.type === 'PERCENTAGE' && amount > 100
          ? 'Un pourcentage ne peut pas dépasser 100.'
          : undefined,
    startsAt: values.startsAt ? undefined : 'Choisis une date de début.',
    expiresAt: !values.expiresAt
      ? 'Choisis une date de fin.'
      : values.startsAt && values.expiresAt < values.startsAt
        ? 'La fin doit être après le début.'
        : undefined,
  };
}

/** Ouvre le calendrier du navigateur dès qu'on clique n'importe où dans le champ date. */
function openDatePicker(event: MouseEvent<HTMLInputElement>) {
  try {
    event.currentTarget.showPicker();
  } catch {
    // Navigateur sans showPicker : le calendrier s'ouvre avec l'icône du champ.
  }
}

interface PromoCodeModalProps {
  onClose: () => void;
  onCreated: (code: string) => void;
}

export function PromoCodeModal({ onClose, onCreated }: PromoCodeModalProps) {
  const titleId = useId();
  const { values, errors, serverError, isSubmitting, handleChange, setField, submit } = useForm<PromoCodeForm>(
    { code: '', type: 'PERCENTAGE', amount: '', startsAt: todayKey(), expiresAt: '' },
    validate,
  );

  const unit = TYPE_OPTIONS.find((option) => option.value === values.type)?.unit ?? '';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit(async (form) => {
      await createPromoCode({
        code: form.code,
        type: form.type,
        amount: Number(form.amount.replace(',', '.')),
        startsAt: toIsoDate(form.startsAt, false),
        expiresAt: toIsoDate(form.expiresAt, true),
      });
      onCreated(form.code);
      onClose();
    });
  };

  const fieldError = (name: keyof PromoCodeForm) =>
    errors[name] && (
      <p id={`promo-${name}-error`} className="confirm-modal__field-error">
        {errors[name]}
      </p>
    );

  const a11y = (name: keyof PromoCodeForm) => ({
    id: `promo-${name}`,
    name,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `promo-${name}-error` : undefined,
    disabled: isSubmitting,
  });

  return (
    <ModalFrame
      onClose={onClose}
      onSubmit={handleSubmit}
      isBusy={isSubmitting}
      labelledBy={titleId}
      className="confirm-modal__box--formulaire"
    >
      <div className="confirm-modal__body">
        <div className="confirm-modal__header">
          <span className="confirm-modal__icon" aria-hidden="true">
            <TicketPercent size={24} />
          </span>
          <div>
            <h2 id={titleId} className="confirm-modal__title">
              Créer un code promo
            </h2>
            <p className="confirm-modal__description">Le code sera utilisable dans le panier entre ces deux dates.</p>
          </div>
        </div>

        <div className="confirm-modal__field">
          <label htmlFor="promo-code">Code</label>
          <input
            {...a11y('code')}
            type="text"
            placeholder="EX. VAPEUR20"
            autoComplete="off"
            value={values.code}
            onChange={(event) => setField('code', event.target.value.toUpperCase().replace(/\s/g, ''))}
            autoFocus
          />
          {fieldError('code')}
        </div>

        <div className="confirm-modal__ligne">
          <div className="confirm-modal__field">
            <label htmlFor="promo-type">Type</label>
            <select {...a11y('type')} value={values.type} onChange={handleChange}>
              {TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="confirm-modal__field">
            <label htmlFor="promo-amount">Réduction</label>
            <div className="confirm-modal__unite">
              <input
                {...a11y('amount')}
                type="number"
                inputMode="decimal"
                min="0"
                max={values.type === 'PERCENTAGE' ? 100 : undefined}
                step={values.type === 'PERCENTAGE' ? 1 : 0.01}
                placeholder={values.type === 'PERCENTAGE' ? '20' : '5,00'}
                value={values.amount}
                onChange={handleChange}
              />
              <span aria-hidden="true">{unit}</span>
            </div>
            {fieldError('amount')}
          </div>
        </div>

        <div className="confirm-modal__ligne">
          <div className="confirm-modal__field">
            <label htmlFor="promo-startsAt">Début</label>
            <input
              {...a11y('startsAt')}
              type="date"
              value={values.startsAt}
              max={values.expiresAt || undefined}
              onChange={handleChange}
              onClick={openDatePicker}
            />
            {fieldError('startsAt')}
          </div>

          <div className="confirm-modal__field">
            <label htmlFor="promo-expiresAt">Fin</label>
            <input
              {...a11y('expiresAt')}
              type="date"
              value={values.expiresAt}
              min={values.startsAt || undefined}
              onChange={handleChange}
              onClick={openDatePicker}
            />
            {fieldError('expiresAt')}
          </div>
        </div>

        {serverError && (
          <p className="confirm-modal__message confirm-modal__message--error" role="alert">
            {serverError}
          </p>
        )}
      </div>

      <div className="confirm-modal__footer">
        <button
          type="button"
          className="confirm-modal__button confirm-modal__button--ghost"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Annuler
        </button>
        <button type="submit" className="confirm-modal__button" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="confirm-modal__spinner" size={16} aria-hidden="true" />}
          Créer code promo
        </button>
      </div>
    </ModalFrame>
  );
}
