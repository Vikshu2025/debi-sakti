import * as React from "react";

export function PujaAddressPrivacyNoticePreviewPage() {
  return (
    <main className="puja-address-privacy-preview" data-testid="puja-address-privacy-preview">
      <header className="puja-address-privacy-preview__header">
        <span className="puja-address-privacy-preview__eyebrow">DEBI SAKTI · DEVELOPMENT PREVIEW</span>
        <h1>Delivery Address Privacy Notice</h1>
        <p className="puja-address-privacy-preview__status" data-testid="address-notice-draft-status">
          Internal Draft — Pending CA/Legal Review and Final Owner Approval
        </p>
      </header>

      <aside className="puja-address-privacy-preview__warning" role="note" data-testid="address-notice-preview-only">
        <strong>Preview / Draft only</strong>
        <span>
          This screen does not collect, submit, save, transmit, or persist any address or consent data.
          The controls below are disabled for review and are not connected to checkout or any API.
        </span>
      </aside>

      <article className="puja-address-privacy-preview__notice" aria-labelledby="address-notice-title">
        <p className="puja-address-privacy-preview__brand">DEBI SAKTI</p>
        <h2 id="address-notice-title">Delivery Address Privacy Notice</h2>
        <p className="puja-address-privacy-preview__status">
          Status: Internal Draft — Pending CA/Legal Review and Final Owner Approval
        </p>

        <section>
          <h3>1. When we collect your delivery address</h3>
          <p>DEBI SAKTI requests a delivery address only when you select “Delivered to you” for a service or purchase that requires physical delivery.</p>
          <p>We do not require a delivery address when you select:</p>
          <ul>
            <li>Offer at Temple</li>
            <li>Distressed People</li>
            <li>A digital service or other non-delivery option</li>
          </ul>
          <p>At launch, physical delivery is limited to eligible addresses in India.</p>
        </section>

        <section>
          <h3>2. Why we use your address</h3>
          <p>Your delivery address may be used for:</p>
          <ul>
            <li>Arranging and completing delivery of the items associated with your transaction.</li>
            <li>Coordinating delivery and resolving delivery-related issues.</li>
            <li>Responding to relevant customer-support enquiries.</li>
            <li>Maintaining the transaction record where necessary for applicable business, accounting or legal obligations.</li>
          </ul>
        </section>

        <section>
          <h3>3. Saved addresses and your choice</h3>
          <p>You may optionally save an address in your DEBI SAKTI Profile for future use.</p>
          <p>A Preferred Address may be suggested to you, but it will never be automatically selected or confirmed. You must review and confirm the address separately for each transaction.</p>
          <p>You may also enter a one-time address without saving it to your Profile.</p>
        </section>

        <section>
          <h3>4. Transaction-specific address record</h3>
          <p>When you confirm an address for a transaction, a separate transaction-specific address record is created.</p>
          <p>Changing or deleting an address in your Profile will not automatically change the address already associated with a transaction.</p>
        </section>

        <section>
          <h3>5. Retention and deletion</h3>
          <p>Profile addresses are intended to remain until you delete them or close your account, subject to applicable legal and statutory obligations.</p>
          <p>For transaction-specific delivery addresses, DEBI SAKTI is considering a standard retention period of 30 days after confirmed successful delivery.</p>
          <p className="puja-address-privacy-preview__proposed" data-testid="address-retention-provisional">
            This period is proposed and not yet approved or active. Different handling may be necessary for unresolved delivery issues, disputes, refunds or applicable legal and statutory requirements.
          </p>
          <p>The final retention and deletion policy will be published after the necessary review and approval.</p>
        </section>

        <section>
          <h3>6. Access and security</h3>
          <p>Address information is intended to be protected through access restrictions and appropriate security safeguards.</p>
          <p>Customer access is limited to the customer's own address information. Any future access by authorised fulfilment personnel or service providers will require separately defined permissions, purpose limitations and access auditing.</p>
          <p>The final notice will describe the approved operational and security arrangements.</p>
        </section>

        <section>
          <h3>7. Your choices and requests</h3>
          <p>You may manage saved Profile addresses through the available Profile controls.</p>
          <p>The process for account closure, deletion requests and any applicable legal-retention exceptions will be described in the final approved policy.</p>
        </section>

        <section>
          <h3>8. Responsible entity and support</h3>
          <p>Responsible legal entity / Data Controller: <strong>[To be confirmed]</strong></p>
          <p>Privacy and address-related support: <strong>[Approved support email or contact to be inserted]</strong></p>
          <p>Privacy policy URL: <strong>[To be confirmed]</strong></p>
        </section>
      </article>

      <section className="puja-address-privacy-preview__confirm" aria-labelledby="address-confirmation-title">
        <span className="puja-address-privacy-preview__eyebrow">SEPARATE PREVIEW CONTROLS</span>
        <h2 id="address-confirmation-title">Proposed Transaction Address Confirmation</h2>
        <p>
          The transaction-specific confirmation and optional Profile saving are separate choices. Both controls are
          shown unchecked for review only; neither records a choice.
        </p>
        <label className="puja-address-privacy-preview__checkbox" data-testid="address-confirmation-choice">
          <input
            type="checkbox"
            disabled
            defaultChecked={false}
            aria-describedby="address-confirmation-copy"
            data-testid="checkbox-transaction-address-confirmation"
          />
          <span id="address-confirmation-copy">
            <strong>Mandatory transaction confirmation checkbox</strong>
            <span>“I have reviewed and confirm that the delivery address displayed above is accurate for this transaction. I understand that it will be stored as a transaction-specific record and used for delivery and related support in accordance with the Delivery Address Privacy Notice.”</span>
          </span>
        </label>
        <label className="puja-address-privacy-preview__checkbox" data-testid="profile-save-choice">
          <input
            type="checkbox"
            disabled
            defaultChecked={false}
            aria-describedby="profile-save-copy"
            data-testid="checkbox-optional-profile-saving"
          />
          <span id="profile-save-copy">
            <strong>Optional Profile-saving checkbox</strong>
            <span>“Save this address to my DEBI SAKTI Profile for possible use in future transactions.”</span>
          </span>
        </label>
        <p className="puja-address-privacy-preview__important">
          <strong>Important:</strong> Transaction address confirmation and optional Profile saving are separate choices.
          This wording is a product-design draft, not a determination of the applicable legal basis for processing
          personal information.
        </p>
      </section>
    </main>
  );
}
