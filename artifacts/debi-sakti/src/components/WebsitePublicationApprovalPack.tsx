import * as React from "react";

const confirmedFacts = [
  {
    title: "Platform operator",
    detail: "Vikshu Foundation, a Section 8 company. No additional corporate particulars are asserted in this pack.",
  },
  {
    title: "Current website status",
    detail: "The website is in preview. Puja booking submissions and payments are disabled.",
  },
  {
    title: "Public offers",
    detail: "Services, prices, schedules and availability displayed in preview are not live offers.",
  },
  {
    title: "General contact channels",
    detail: "The Contact page provides debisakti.in@gmail.com and the existing WhatsApp Business link for general enquiries. Neither is approved here as a legal, privacy or refund contact; no response-time or support-hours commitment is published.",
  },
  {
    title: "Contact behavior",
    detail: "The email link opens the visitor's email application and WhatsApp opens an external service. The website does not submit or store a contact form.",
  },
  {
    title: "Legal pages",
    detail: "The Privacy Policy, Terms & Conditions, and Refund & Cancellation pages are working drafts, not approved or effective policies.",
  },
];

const managementProposals = [
  "Keep the site and service information in preview-only wording until the Foundation separately approves public release.",
  "Keep the published email and WhatsApp channel limited to general enquiries unless the Foundation approves a separate legal/privacy/refund contact process.",
  "Do not present any policy as final until Foundation approval and qualified legal review are complete.",
  "Keep booking and payment controls disabled until service terms, operational readiness, payment controls and a separate activation decision are complete.",
  "Keep this approval pack out of public navigation and the footer; use it only as an internal review aid.",
];

const foundationInputs = [
  "Supply only the registered address, company identifiers, tax details or other entity particulars that the Foundation has verified and that a specific publication or Cashfree request actually requires. None are asserted here.",
  "Choose the approved privacy/legal/refund contact channel and who will receive, assess and respond to requests. Confirm any response-time or support-hours wording before it is published.",
  "Identify the policy approver(s), qualified legal reviewer, version owner and the process for recording approval and effective dates.",
  "Confirm the real service scope, providers, fulfilment responsibilities, schedules, availability, prices, taxes and booking-acceptance process before any service is described as available.",
  "Provide operational cancellation, rescheduling, non-availability, refund, product-delivery and escalation decisions if those offerings are planned.",
  "Confirm privacy decisions: user-request process, eligibility and age/minor handling, cookie/browser-storage description, data/provider inventory, data locations or transfers, and complete retention/deletion rules.",
  "Provide merchant onboarding facts through the appropriate Cashfree process. Do not put credentials, identity documents, payment identifiers or private records on this page.",
];

const privacyApprovals = [
  "Approve a verified data inventory and purposes, including browser storage and any future service data, without assuming the current preview inventory is complete.",
  "Decide the privacy-request process, designated contact, user eligibility and age/minor handling with qualified legal review.",
  "Verify service/provider roles, what information each receives, storage locations and any transfers before naming them in a public notice.",
  "Set separate retention and deletion rules for application records, logs, backups and legal records. The current saved-draft expiry does not establish deletion of logs or backups.",
  "Review the actual production safeguards and features before including security or compliance claims.",
];

const termsApprovals = [
  "Approve service scope, provider/fulfilment relationships and account rules; preview content is not a live offer.",
  "Approve eligibility, acceptable use, user-submitted content, intellectual property and moderation terms.",
  "Before services go live, approve schedules, prices/taxes, availability, booking acceptance and fulfilment rules.",
  "Align payment, cancellation and refund terms with the separate Refund & Cancellation Policy before any transaction is enabled.",
  "Have qualified legal review address service limits, complaints, account closure, liability wording, dispute handling, governing law and effective date.",
];

const refundApprovals = [
  "Confirm which future services or products, if any, the policy will cover. None is represented here as currently purchasable.",
  "Set cancellation cut-offs, eligibility, deductions and any non-refundable charges; no values or promises are supplied in this pack.",
  "Set rules for rescheduled, cancelled, unavailable or incomplete services.",
  "If products are offered, approve delivery exceptions, return eligibility and charges separately from Puja rules.",
  "Approve refund calculation, method, processing time, taxes/fees and a working escalation path before publishing refund terms.",
];

const legalReviewItems = [
  "Review each policy as a separate document and confirm the final wording matches the actual service and data practices.",
  "Determine the applicable jurisdiction and governing-law wording; neither is supplied or inferred here.",
  "Review legal bases, user rights/request process, age/minor handling, consumer/service obligations, liability and dispute wording as applicable.",
  "Verify that no unapproved address, company number, tax status, provider, transfer, price, refund promise or compliance claim has been added.",
  "Record the approving role, version, approval date and effective date only after the final text is accepted.",
];

const cashfreeReadinessItems = [
  "Foundation to complete merchant onboarding using verified business information and any documents requested directly by Cashfree.",
  "Publish final, approved public business/contact information and Privacy, Terms, and Refund & Cancellation policies before presenting them as final.",
  "Verify the intended production domain, DNS, HTTPS/TLS, Clerk production configuration and CORS allowlist in the actual Replit deployment. Domain and certificate readiness are not asserted by this pack.",
  "Approve the exact services, prices/taxes, schedules, fulfilment, cancellation and refund terms that customers would see before accepting payment.",
  "Keep the payment integration disabled until server-side amount validation, order creation, signed webhook verification, idempotency, status reconciliation and refund handling are independently tested and approved.",
  "Use Replit Secrets for credentials when authorized; never store credentials, raw keys, webhook secrets, identity documents or payment data in this page.",
  "Prepare monitoring, customer support ownership, incident handling, backup/restore and rollback steps before live transactions.",
];

const approvalRegister = [
  { area: "Operator wording", status: "Confirmed fact", approver: "Already confirmed by project owner", record: "No additional corporate particulars supplied" },
  { area: "Preview and transaction state", status: "Current state confirmed", approver: "Project owner", record: "Bookings and payments remain disabled" },
  { area: "Privacy Policy", status: "Pending approval", approver: "Vikshu Foundation + qualified legal reviewer", record: "No final sign-off or effective date recorded" },
  { area: "Terms & Conditions", status: "Pending approval", approver: "Vikshu Foundation + qualified legal reviewer", record: "No final sign-off or effective date recorded" },
  { area: "Refund & Cancellation Policy", status: "Pending approval", approver: "Vikshu Foundation + qualified legal reviewer", record: "No final sign-off or effective date recorded" },
  { area: "Public contact designation", status: "Pending Foundation decision", approver: "Vikshu Foundation", record: "Email and WhatsApp are general channels only at present" },
  { area: "Production domain and security setup", status: "Pending verification", approver: "Authorized technical owner", record: "Verify against the actual deployment; no live status asserted" },
  { area: "Cashfree merchant profile", status: "Pending Foundation action", approver: "Authorized Foundation representative", record: "Complete in Cashfree's onboarding flow; no credentials stored here" },
  { area: "Booking/payment activation", status: "Disabled; separate approval required", approver: "Vikshu Foundation", record: "No activation or live transaction authorized by this pack" },
];

function PackSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="business-info__section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function ReviewItems({
  items,
}: {
  items: readonly string[];
}) {
  return (
    <ul className="publication-pack__items">
      {items.map(item => <li key={item}>{item}</li>)}
    </ul>
  );
}

function StatusCards({
  items,
  status,
}: {
  items: readonly { title: string; detail: string }[];
  status: string;
}) {
  return (
    <div className="publication-pack__cards">
      {items.map(item => (
        <article className="publication-pack__fact" key={item.title}>
          <span className="publication-pack__status">{status}</span>
          <h3>{item.title}</h3>
          <p>{item.detail}</p>
        </article>
      ))}
    </div>
  );
}

export function WebsitePublicationApprovalPack() {
  return (
    <>
      <section className="page-hero business-info__hero">
        <div className="wrap">
          <span className="eyebrow">Internal review · working pack</span>
          <h1>Website publication &amp; legal approval pack</h1>
          <p>
            DEBI SAKTI / Vikshu Foundation. Internal preparation material for
            website publication and merchant review; not customer-facing policy text.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="wrap business-info__document publication-pack">
          <aside className="business-info__draft-notice business-info__draft-notice--internal" role="note">
            <strong>INTERNAL REVIEW — NOT APPROVED</strong>
            <p>
              This page is not access-controlled. Do not add confidential or sensitive
              information, credentials, identity documents, private customer data or
              payment details. It is not a public customer policy, legal advice,
              merchant approval or authorization to publish or enable transactions.
            </p>
          </aside>

          <PackSection title="Confirmed business facts">
            <StatusCards items={confirmedFacts} status="CONFIRMED" />
          </PackSection>

          <PackSection title="Management proposals — pending approval">
            <p className="publication-pack__intro">
              These are proposed controls for Foundation review, not approved policy
              or authorization.
            </p>
            <ReviewItems items={managementProposals} />
          </PackSection>

          <PackSection title="Information required from Vikshu Foundation">
            <ReviewItems items={foundationInputs} />
          </PackSection>

          <PackSection title="Privacy Policy approval requirements">
            <ReviewItems items={privacyApprovals} />
          </PackSection>

          <PackSection title="Terms & Conditions approval requirements">
            <ReviewItems items={termsApprovals} />
          </PackSection>

          <PackSection title="Refund & Cancellation approval requirements">
            <ReviewItems items={refundApprovals} />
          </PackSection>

          <PackSection title="Qualified legal review checklist">
            <ReviewItems items={legalReviewItems} />
          </PackSection>

          <PackSection title="Cashfree merchant-review readiness checklist">
            <p className="publication-pack__intro">
              Internal preparation only; this is not represented as Cashfree’s
              official checklist or an approval decision.
            </p>
            <ReviewItems items={cashfreeReadinessItems} />
          </PackSection>

          <PackSection title="Approval register">
            <div className="publication-pack__register">
              {approvalRegister.map(row => (
                <article className="publication-pack__register-row" key={row.area}>
                  <h3>{row.area}</h3>
                  <p><strong>Status:</strong> {row.status}</p>
                  <p><strong>Approver:</strong> {row.approver}</p>
                  <p><strong>Record:</strong> {row.record}</p>
                </article>
              ))}
            </div>
          </PackSection>

          <PackSection title="Launch controls">
            <ReviewItems items={[
              "Continue preview-only presentation; do not describe preview services, prices, schedules or availability as live offers.",
              "Do not publish draft policies as final or submit them as approved legal text.",
              "Keep Puja booking submissions and payments disabled until their independent technical and Foundation approval gates are met.",
              "Do not apply database migrations, use production credentials, or change DNS as part of this review pack.",
              "Verify deployment, domain, HTTPS/TLS, Clerk and CORS settings from the live Replit configuration before any publication decision.",
              "Require an explicit publication decision and a separate explicit transaction-activation decision; one does not imply the other.",
            ]} />
          </PackSection>

          <p className="business-info__review-note">
            This pack records current facts and open approvals only. It does not
            establish legal compliance, Cashfree acceptance, service availability
            or authority to publish.
          </p>
        </div>
      </section>
    </>
  );
}
