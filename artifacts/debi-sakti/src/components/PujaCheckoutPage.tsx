import { useState, type FormEvent } from 'react';
import {
  getGetPujaCheckoutQueryKey,
  getGetPujaCheckoutDeliveryAddressQueryKey,
  getListPujaCheckoutSavedAddressesQueryKey,
  useConfirmPujaCheckoutDeliveryAddress,
  useGetPujaCheckout,
  useGetPujaCheckoutDeliveryAddress,
  useListPujaCheckoutSavedAddresses,
  type ProfileSavedAddress,
  type PujaDeliveryAddress,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useClerk } from '@clerk/react';
import { CalendarDays, Check, CircleAlert, MapPin, ShieldCheck } from 'lucide-react';
import './deity-puja-booking-page.css';

type PujaCheckoutPageProps = {
  checkoutId: string;
};

type DeliveryAddressForm = PujaDeliveryAddress;

const blankAddress = (): DeliveryAddressForm => ({
  countryCode: 'IN',
  recipientName: '',
  mobile: '',
  houseNumber: '',
  streetAddress: '',
  locality: '',
  landmark: '',
  city: '',
  state: '',
  pinCode: '',
  instructions: '',
});

const formatMoney = (amount: number, currency: string) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);

const formatDate = (value: string) => {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
};

const describeAddress = (address: PujaDeliveryAddress) =>
  [
    address.houseNumber,
    address.streetAddress,
    address.locality,
    address.landmark,
    address.city,
    address.state,
    address.pinCode,
  ].filter(Boolean).join(', ');

function displayError(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'payload' in error) {
    const payload = (error as { payload?: { message?: unknown } }).payload;
    if (typeof payload?.message === 'string' && payload.message.trim()) return payload.message;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

function errorStatus(error: unknown) {
  if (!error || typeof error !== 'object') return null;
  const value = error as { status?: unknown; statusCode?: unknown };
  const status = typeof value.status === 'number' ? value.status : value.statusCode;
  return typeof status === 'number' ? status : null;
}

function AddressFields({
  value,
  onChange,
}: {
  value: DeliveryAddressForm;
  onChange: (next: DeliveryAddressForm) => void;
}) {
  const update = (key: keyof DeliveryAddressForm, next: string) => onChange({ ...value, [key]: next });
  return (
    <div className="puja-checkout__address-fields">
      <label className="puja-checkout__field puja-checkout__field--wide">
        Recipient name
        <input autoComplete="name" required maxLength={120} value={value.recipientName} onChange={event => update('recipientName', event.target.value)} />
      </label>
      <label className="puja-checkout__field">
        Mobile number
        <input autoComplete="tel" required inputMode="tel" maxLength={24} value={value.mobile} onChange={event => update('mobile', event.target.value)} />
      </label>
      <label className="puja-checkout__field">
        House / flat number
        <input autoComplete="address-line1" required maxLength={100} value={value.houseNumber} onChange={event => update('houseNumber', event.target.value)} />
      </label>
      <label className="puja-checkout__field puja-checkout__field--wide">
        Street address
        <input autoComplete="address-line2" required maxLength={160} value={value.streetAddress} onChange={event => update('streetAddress', event.target.value)} />
      </label>
      <label className="puja-checkout__field">
        Locality
        <input autoComplete="address-level3" required maxLength={120} value={value.locality} onChange={event => update('locality', event.target.value)} />
      </label>
      <label className="puja-checkout__field">
        Landmark <span className="puja-checkout__optional">Optional</span>
        <input maxLength={120} value={value.landmark ?? ''} onChange={event => update('landmark', event.target.value)} />
      </label>
      <label className="puja-checkout__field">
        City
        <input autoComplete="address-level2" required maxLength={100} value={value.city} onChange={event => update('city', event.target.value)} />
      </label>
      <label className="puja-checkout__field">
        State
        <input autoComplete="address-level1" required maxLength={100} value={value.state} onChange={event => update('state', event.target.value)} />
      </label>
      <label className="puja-checkout__field">
        PIN code
        <input autoComplete="postal-code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={value.pinCode} onChange={event => update('pinCode', event.target.value)} />
      </label>
      <label className="puja-checkout__field puja-checkout__field--wide">
        Delivery instructions <span className="puja-checkout__optional">Optional</span>
        <textarea maxLength={500} rows={3} value={value.instructions ?? ''} onChange={event => update('instructions', event.target.value)} />
      </label>
    </div>
  );
}

function AddressCard({ item, checked, onSelect }: {
  item: ProfileSavedAddress;
  checked: boolean;
  onSelect: () => void;
}) {
  return (
    <label className={`puja-checkout__saved-address${checked ? ' is-selected' : ''}`}>
      <input type="radio" name="saved-delivery-address" value={item.id} checked={checked} onChange={onSelect} />
      <span className="puja-checkout__saved-address-copy">
        <span className="puja-checkout__saved-title">
          <strong>{item.label}</strong>
          {item.isPreferred && <span className="puja-checkout__preferred">Preferred · suggestion</span>}
        </span>
        <span>{item.address.recipientName} · {item.address.mobile}</span>
        <span>{describeAddress(item.address)}</span>
      </span>
    </label>
  );
}

export default function PujaCheckoutPage({ checkoutId }: PujaCheckoutPageProps) {
  const queryClient = useQueryClient();
  const { openSignIn } = useClerk();
  const checkoutQuery = useGetPujaCheckout(checkoutId, {
    query: { enabled: !!checkoutId, queryKey: getGetPujaCheckoutQueryKey(checkoutId), retry: false },
  });
  const checkout = checkoutQuery.data?.checkout;
  const addressFlowEnabled = Boolean(checkout?.addressCollectionEnabled && checkout.fulfilment === 'delivered');
  const savedAddressesQuery = useListPujaCheckoutSavedAddresses(checkoutId, {
    query: {
      enabled: Boolean(checkoutId && addressFlowEnabled),
      queryKey: getListPujaCheckoutSavedAddressesQueryKey(checkoutId),
      retry: false,
    },
  });
  const savedAddress = useGetPujaCheckoutDeliveryAddress(checkoutId, {
    query: {
      enabled: Boolean(checkoutId && addressFlowEnabled && checkout?.checkoutStatus === 'ready_for_payment'),
      queryKey: getGetPujaCheckoutDeliveryAddressQueryKey(checkoutId),
      retry: false,
    },
  });
  const confirmAddress = useConfirmPujaCheckoutDeliveryAddress();
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [addressForm, setAddressForm] = useState<DeliveryAddressForm>(blankAddress);
  const [saveAsProfile, setSaveAsProfile] = useState(false);
  const [profileLabel, setProfileLabel] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const confirmSavedAddress = () => {
    if (!selectedAddressId) {
      setConfirmError('Choose a saved address before confirming it for this checkout.');
      return;
    }
    setConfirmError('');
    confirmAddress.mutate({
      checkoutId,
      data: {
        mode: 'saved',
        savedAddressId: selectedAddressId,
        confirmationKey: crypto.randomUUID(),
        confirmForTransaction: true,
      },
    }, {
      onSuccess: response => {
        queryClient.setQueryData(getGetPujaCheckoutDeliveryAddressQueryKey(checkoutId), response);
        void queryClient.invalidateQueries({ queryKey: getGetPujaCheckoutQueryKey(checkoutId) });
      },
      onError: error => setConfirmError(displayError(error, 'The address could not be confirmed. Your selection remains on this page.')),
    });
  };

  const confirmOneTimeAddress = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setConfirmError('');
    confirmAddress.mutate({
      checkoutId,
      data: {
        mode: 'one_time',
        address: addressForm,
        confirmationKey: crypto.randomUUID(),
        confirmForTransaction: true,
        saveAsProfileAddress: saveAsProfile,
        ...(saveAsProfile ? { profileLabel: profileLabel.trim() } : {}),
      },
    }, {
      onSuccess: response => {
        queryClient.setQueryData(getGetPujaCheckoutDeliveryAddressQueryKey(checkoutId), response);
        void queryClient.invalidateQueries({ queryKey: getGetPujaCheckoutQueryKey(checkoutId) });
        if (saveAsProfile) void queryClient.invalidateQueries({ queryKey: getListPujaCheckoutSavedAddressesQueryKey(checkoutId) });
      },
      onError: error => setConfirmError(displayError(error, 'The address could not be confirmed. Your entered details remain on this page.')),
    });
  };

  if (checkoutQuery.isPending) {
    return (
      <main className="puja-checkout" aria-busy="true">
        <div className="puja-checkout__wrap">
          <div className="puja-checkout__skeleton puja-checkout__skeleton--title" />
          <div className="puja-checkout__skeleton" />
          <div className="puja-checkout__skeleton puja-checkout__skeleton--large" />
        </div>
      </main>
    );
  }

  if (checkoutQuery.isError || !checkout) {
    const signInRequired = errorStatus(checkoutQuery.error) === 401;
    return (
      <main className="puja-checkout">
        <div className="puja-checkout__wrap">
          <div className="puja-checkout__eyebrow">DEBI SAKTI · Puja request</div>
          <h1 className="puja-checkout__heading">Checkout is unavailable</h1>
          <div className="puja-checkout__alert" role="alert">
            <CircleAlert aria-hidden="true" />
            <div>
              <strong>No booking has been submitted.</strong>
              <p>{displayError(checkoutQuery.error, 'This checkout is unavailable right now.')}</p>
               <p>This page did not create an address or start payment.</p>
            </div>
          </div>
          {signInRequired && (
            <button
              className="puja-checkout__secondary-button"
              type="button"
              onClick={() => openSignIn({ forceRedirectUrl: `${window.location.pathname}${window.location.search}` })}
            >
              Sign in to continue
            </button>
          )}
          <button className="puja-checkout__secondary-button" type="button" onClick={() => void checkoutQuery.refetch()}>Try again</button>
        </div>
      </main>
    );
  }

  const quote = checkout.quote;
  const confirmedAddress = savedAddress.data?.deliveryAddress;
  const addressConfirmed = Boolean(confirmedAddress);
  const bookingNotSubmitted = checkout.bookingStatus === 'not_submitted';
  const checkoutClosed = checkout.checkoutStatus === 'expired' || checkout.checkoutStatus === 'cancelled';

  if (checkoutClosed) {
    return (
      <main className="puja-checkout" data-testid="puja-checkout-page">
        <div className="puja-checkout__wrap">
          <header className="puja-checkout__intro">
            <div className="puja-checkout__eyebrow">DEBI SAKTI <span aria-hidden="true">/</span> PUJA CHECKOUT</div>
            <h1 className="puja-checkout__heading">{checkoutClosed ? 'This checkout has ended' : 'Checkout is unavailable'}</h1>
            <p>{checkoutQuery.data?.message || 'This checkout cannot continue right now.'}</p>
          </header>
          <div className="puja-checkout__alert" role="status">
            <CircleAlert aria-hidden="true" />
            <div>
              <strong>No booking has been submitted.</strong>
              <p>No payment has been started, and no address has been saved.</p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="puja-checkout" data-testid="puja-checkout-page">
      <div className="puja-checkout__wrap">
        <header className="puja-checkout__intro">
          <div className="puja-checkout__eyebrow">DEBI SAKTI <span aria-hidden="true">/</span> PUJA CHECKOUT</div>
          <h1 className="puja-checkout__heading">A final review, with care.</h1>
          <p>Take a moment to check the request details and the server-calculated amount before continuing.</p>
          <div className="puja-checkout__steps" aria-label="Booking journey">
            <span className="is-complete"><Check aria-hidden="true" /> Review</span>
            <span className="is-current" aria-current="step">Checkout</span>
            <span>Booking · not submitted</span>
          </div>
        </header>

        {checkoutQuery.data?.message && <p className="puja-checkout__server-note">{checkoutQuery.data.message}</p>}

        <div className="puja-checkout__layout">
          <section className="puja-checkout__main-column" aria-label="Checkout details">
            <section className="puja-checkout__panel">
              <div className="puja-checkout__section-heading">
                <div><span className="puja-checkout__kicker">01 · Your puja</span><h2>Request summary</h2></div>
                <span className="puja-checkout__status">Awaiting completion</span>
              </div>
              <dl className="puja-checkout__details">
                <div><dt>Deity</dt><dd>{checkout.deityName}</dd></div>
                  <div><dt>Category</dt><dd>{checkout.category === 'Special' ? 'Special Day Puja' : 'Regular Puja'}</dd></div>
                <div><dt>Participation</dt><dd>{quote.package.name}</dd></div>
                <div><dt>Date</dt><dd><CalendarDays aria-hidden="true" />{formatDate(checkout.pujaDate)}</dd></div>
                  <div><dt>Fulfilment</dt><dd>{checkout.fulfilment === 'delivered' ? 'Delivered to you' : checkout.fulfilment === 'temple' ? 'Offer at Temple' : 'Distressed People'}</dd></div>
              </dl>
            </section>

            {checkout.fulfilment === 'delivered' ? (
              <section className="puja-checkout__panel" aria-labelledby="puja-checkout-address-title">
                <div className="puja-checkout__section-heading">
                  <div><span className="puja-checkout__kicker">02 · Delivery details</span><h2 id="puja-checkout-address-title">Address for this checkout</h2></div>
                  <MapPin aria-hidden="true" className="puja-checkout__section-icon" />
                </div>
                {!checkout.addressCollectionEnabled ? (
                  <p className="puja-checkout__inline-error" role="status">
                    Delivery address collection is not enabled for this checkout. No address has been requested or saved, and payment cannot continue.
                  </p>
                ) : (
                <>
                {savedAddress.isError && (
                  <p className="puja-checkout__inline-error" role="alert">
                    We could not check whether an address was already confirmed. {displayError(savedAddress.error, 'Please try again before relying on the status below.')}
                    <button type="button" onClick={() => void savedAddress.refetch()}>Retry</button>
                  </p>
                )}
                {confirmedAddress ? (
                  <div className="puja-checkout__confirmed" role="status">
                    <Check aria-hidden="true" />
                    <div><strong>Address confirmed for this checkout</strong><p>{confirmedAddress.recipientName} · {describeAddress(confirmedAddress)}</p><small>This confirms delivery details only. No booking has been submitted and payment remains unavailable.</small></div>
                  </div>
                ) : (
                  <>
                    <p className="puja-checkout__helper">Choose an address yourself, or enter a one-time delivery address. Nothing is selected automatically.</p>
                    <div className="puja-checkout__address-loading" aria-live="polite">
                      {savedAddressesQuery.isPending && <div className="puja-checkout__skeleton puja-checkout__skeleton--row" aria-label="Loading saved addresses" />}
                      {savedAddressesQuery.isError && (
                        <p className="puja-checkout__inline-error" role="alert">
                          Saved addresses could not be loaded. You can still enter a one-time address. {displayError(savedAddressesQuery.error, '')}
                          <button type="button" onClick={() => void savedAddressesQuery.refetch()}>Retry</button>
                        </p>
                      )}
                      {savedAddressesQuery.data?.addresses.length === 0 && <p className="puja-checkout__empty-addresses">No saved addresses are available. You can enter one for this checkout below.</p>}
                      {!!savedAddressesQuery.data?.addresses.length && (
                        <fieldset className="puja-checkout__saved-list">
                          <legend>Saved addresses <span>Preferred is a suggestion only</span></legend>
                          {savedAddressesQuery.data.addresses.map(item => (
                            <AddressCard key={item.id} item={item} checked={selectedAddressId === item.id} onSelect={() => setSelectedAddressId(item.id)} />
                          ))}
                          <button className="puja-checkout__primary-button" type="button" disabled={!selectedAddressId || confirmAddress.isPending} onClick={confirmSavedAddress}>
                            {confirmAddress.isPending ? 'Confirming address…' : 'Confirm selected address for this checkout'}
                          </button>
                        </fieldset>
                      )}
                    </div>

                    <details className="puja-checkout__one-time">
                      <summary>Enter a one-time address</summary>
                      <form onSubmit={confirmOneTimeAddress}>
                        <AddressFields value={addressForm} onChange={setAddressForm} />
                        <label className="puja-checkout__save-option">
                          <input type="checkbox" checked={saveAsProfile} onChange={event => setSaveAsProfile(event.target.checked)} />
                          <span><strong>Save as my Profile address</strong><small>Optional. This is separate from confirming the address for this checkout.</small></span>
                        </label>
                        {saveAsProfile && (
                          <label className="puja-checkout__field puja-checkout__profile-label">
                            Address label
                            <input required maxLength={40} value={profileLabel} onChange={event => setProfileLabel(event.target.value)} placeholder="For example, Home" />
                          </label>
                        )}
                        <button className="puja-checkout__primary-button" type="submit" disabled={confirmAddress.isPending}>
                          {confirmAddress.isPending ? 'Confirming address…' : 'Confirm this address for this checkout'}
                        </button>
                      </form>
                    </details>
                  </>
                )}
                {confirmError && <p className="puja-checkout__inline-error" role="alert">{confirmError}</p>}
                </>
                )}
              </section>
            ) : (
              <section className="puja-checkout__panel puja-checkout__no-address">
                <div className="puja-checkout__section-heading">
                  <div><span className="puja-checkout__kicker">02 · Location</span><h2>No address needed</h2></div>
                  <ShieldCheck aria-hidden="true" className="puja-checkout__section-icon" />
                </div>
                <p>No address will be requested for this fulfilment choice.</p>
              </section>
            )}

            <section className="puja-checkout__panel puja-checkout__payment-note">
              <span className="puja-checkout__kicker">03 · Booking and payment</span>
              <h2>Not available yet</h2>
              <p>Payment is disabled. This checkout will not start a payment or submit a booking.</p>
              <button className="puja-checkout__disabled-button" type="button" disabled aria-disabled="true">Payment unavailable</button>
            </section>
          </section>

          <aside className="puja-checkout__quote" aria-label="Price summary">
            <span className="puja-checkout__kicker">Server-calculated quote</span>
            <h2>Offering summary</h2>
            <div className="puja-checkout__quote-line"><span>{quote.package.name}</span><strong>{formatMoney(quote.package.amount, quote.currency)}</strong></div>
            {quote.arpanItems.length > 0 && (
              <div className="puja-checkout__quote-group">
                <span>Arpan offerings</span>
                {quote.arpanItems.map(item => <div className="puja-checkout__quote-line" key={item.id}><span>{item.name}</span><strong>{formatMoney(item.amount, quote.currency)}</strong></div>)}
                <div className="puja-checkout__subtotal"><span>Arpan subtotal</span><strong>{formatMoney(quote.arpanSubtotal, quote.currency)}</strong></div>
              </div>
            )}
            {quote.sevaItems.length > 0 && (
              <div className="puja-checkout__quote-group">
                <span>Seva offerings</span>
                {quote.sevaItems.map(item => <div className="puja-checkout__quote-line" key={item.id}><span>{item.name}</span><strong>{formatMoney(item.amount, quote.currency)}</strong></div>)}
                <div className="puja-checkout__subtotal"><span>Seva subtotal</span><strong>{formatMoney(quote.sevaSubtotal, quote.currency)}</strong></div>
              </div>
            )}
            <div className="puja-checkout__total"><span>Total</span><strong>{formatMoney(quote.grandTotal, quote.currency)}</strong></div>
            <p className="puja-checkout__quote-note">No delivery charge has been added. The total shown is the amount returned with this checkout quote.</p>
            <div className="puja-checkout__safety">
              <ShieldCheck aria-hidden="true" />
              <p>{bookingNotSubmitted ? 'No booking has been submitted.' : 'Booking status is not confirmed.'}<br />No payment has been started.</p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
