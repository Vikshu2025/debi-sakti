import * as React from "react";
import { Link } from "wouter";
import {
  officialSocialAccounts,
  officialSocialAccountsPath,
} from "../official-social-accounts";

export const businessInformationPaths = {
  about: "/about",
  contact: "/contact",
  privacy: "/privacy-policy",
  terms: "/terms-and-conditions",
  refunds: "/refund-cancellation",
  services: "/services",
  legalReview: "/legal-review-checklist",
  websitePublicationPack: "/internal/website-publication-approval-pack",
} as const;

export function isNoIndexPage(path: string) {
  return path === businessInformationPaths.websitePublicationPack;
}

const OPERATOR_DESCRIPTION = "Vikshu Foundation, a Section 8 company.";
const CONTACT_EMAIL = "debisakti.in@gmail.com";

const approvalItems = {
  privacy: [
    "Confirm the applicable jurisdiction and whether the general enquiry email is also approved for privacy requests.",
    "Approve the data inventory, purposes, user-request process, age/minor handling, cookies and browser-storage description.",
    "Confirm the service/provider inventory, what data each receives, storage locations and any transfers before naming them.",
    "Approve retention and deletion rules for saved drafts, logs, backups and legal records; distinguish app draft expiry from complete deletion.",
    "Review the actual production safeguards and features before making any security or compliance statement.",
  ],
  terms: [
    "Approve the actual service scope, provider/fulfilment relationships and account rules; do not treat preview content as a live offer.",
    "Approve user eligibility, acceptable use, user-submitted content, intellectual property and moderation terms.",
    "If services are to become live, approve their schedules, prices/taxes, availability, booking acceptance and fulfilment rules.",
    "Align payment, cancellation and refund terms with the separate Refund & Cancellation Policy before enabling transactions.",
    "Approve service limits, complaints, account closure, liability wording, dispute handling, governing law and effective date.",
  ],
  refunds: [
    "Confirm which future services or products, if any, this policy will cover; none is represented here as currently purchasable.",
    "Set cancellation cut-offs, eligibility, deductions and any non-refundable charges.",
    "Set rules for rescheduled, cancelled, unavailable or incomplete services.",
    "If products are offered, approve delivery exceptions, return eligibility and charges separately from Puja rules.",
    "Approve refund calculation, method, processing time, taxes/fees and a working customer-support escalation path.",
  ],
} as const;

const sharedBusinessApprovalItems = [
  "Confirm the public operator wording. The currently confirmed wording is Vikshu Foundation, a Section 8 company; add no other corporate particulars without approval.",
  "Keep booking submissions and payments described as disabled until the owner separately approves activation.",
  "Keep public services, prices, schedules and availability described as preview information, not live offers, until approved for release.",
  "Confirm the general contact channels: debisakti.in@gmail.com and the existing WhatsApp Business link. Decide separately whether either is approved for privacy/legal requests.",
  "Approve policy owners, effective dates and versioning only when final text is ready.",
] as const;

function BusinessHero({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <section className="page-hero business-info__hero">
      <div className="wrap">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
        <p className="business-info__operator">
          DEBI SAKTI is operated by <strong>{OPERATOR_DESCRIPTION}</strong>
        </p>
      </div>
    </section>
  );
}

function DraftNotice() {
  return (
    <aside className="business-info__draft-notice" role="note" data-testid="policy-draft-notice">
      <strong>WORKING DRAFT — NOT APPROVED OR EFFECTIVE</strong>
      <p>
        This page is for owner and qualified legal review. It is not a final
        policy, contract, or legal advice. Do not rely on it as an effective
        policy until the missing details below are approved and the page is
        updated.
      </p>
    </aside>
  );
}

function OperatorLine() {
  return (
    <p className="business-info__operator-line">
      Platform operator: <strong>{OPERATOR_DESCRIPTION}</strong>
    </p>
  );
}

function PageSection({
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

function CurrentPreviewStatus() {
  return (
    <PageSection title="Current preview status">
      <p>
        DEBI SAKTI is in preview. Puja booking submissions and payments are
        disabled. Public services, prices, schedules and availability shown in
        the preview are not live offers.
      </p>
      <p>
        For general enquiries, use the <Link href={businessInformationPaths.contact}>Contact page</Link>,
        which provides the confirmed general email and existing WhatsApp Business
        link. The general email has not been approved as a privacy/legal contact.
      </p>
    </PageSection>
  );
}

function ApprovalChecklist({
  title = "Items requiring Vikshu Foundation approval",
  items,
  testId = "foundation-approval-checklist",
}: {
  title?: string;
  items: readonly string[];
  testId?: string;
}) {
  return (
    <PageSection title={title}>
      <ul className="business-info__approval-checklist" data-testid={testId}>
        {items.map(item => (
          <li key={item}>
            <span className="business-info__approval-box" aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </PageSection>
  );
}

function DraftPolicyPage({
  kind,
}: {
  kind: "privacy" | "terms" | "refunds";
}) {
  const title = kind === "privacy"
    ? "Privacy Policy"
    : kind === "terms"
      ? "Terms & Conditions"
      : "Refund & Cancellation Policy";
  const description = kind === "privacy"
    ? "A transparent working draft of the privacy information that still needs owner and legal approval."
    : kind === "terms"
      ? "A working outline of service terms. It is not an agreement and does not create service or payment commitments."
      : "A working outline only. No refund or cancellation terms are active through this website.";

  return (
    <>
      <BusinessHero
        eyebrow="Legal information · working draft"
        title={title}
        description={description}
      />
      <section className="section">
        <div className="wrap business-info__document">
          <DraftNotice />
          <OperatorLine />
          <CurrentPreviewStatus />
          {kind === "privacy" && <PrivacyDraft />}
          {kind === "terms" && <TermsDraft />}
          {kind === "refunds" && <RefundDraft />}
          <ApprovalChecklist items={approvalItems[kind]} />
          <p className="business-info__review-note">
            This is not a compliance statement or an effective policy. Approved
            legal text must replace this draft before it is presented as policy.
          </p>
          <PageLinks />
        </div>
      </section>
    </>
  );
}

function PrivacyDraft() {
  return (
    <>
      <PageSection title="Current information for review">
        <ul>
          <li>
            The preview uses Clerk for sign-in. Production account settings and
            applicable data-processing information have not been approved for this page.
          </li>
          <li>
            A signed-in user may save a Puja draft containing participant names,
            relationship labels, Gotra choices, Sankalp text, Puja selections and
            date. The current app draft expiry is the earlier of 90 days without
            activity or the end of the selected Puja date; this is not a statement
            that related logs or backups are deleted on that schedule.
          </li>
          <li>
            Saved Puja draft data is stored in the application database. The current
            implementation does not apply application-layer encryption to participant
            and Sankalp fields. Do not infer any other encryption or backup protection
            from this statement; those details need review before a security claim is made.
          </li>
          <li>
            Puja booking submission and payments are disabled. Production
            delivery-address collection is disabled; a separate address notice is
            only an internal draft preview.
          </li>
          <li>
            AI Sevak asks users for consent before sending a selected question to a
            configured AI provider. The provider identity and its data handling are
            not specified in this draft and need approval.
          </li>
          <li>
            Some preview preferences and sample-cart state use browser storage.
            Their complete inventory and retention description need review.
          </li>
          <li>
            External social and messaging links open third-party services. Any
            message is sent only if the visitor chooses to send it in that service.
          </li>
        </ul>
      </PageSection>
      <PageSection title="Items not yet finalized">
        <p>
          This draft does not state legal bases, a privacy-request process, cookie
          consent rules, complete retention/deletion terms, data locations or
          transfer arrangements, or production Satsang/community data handling.
          Vikshu Foundation must approve these details before a final notice is prepared.
        </p>
        <p>
          The Contact page provides the confirmed general email and existing
          WhatsApp Business link. Neither has been approved here as a dedicated
          privacy-request contact.
        </p>
      </PageSection>
    </>
  );
}

function TermsDraft() {
  return (
    <>
      <PageSection title="Current terms status">
        <ul>
          <li>
            This website is a preview for cultural and devotional information.
            Public services, prices, schedules and availability shown in the
            preview are not live offers.
          </li>
          <li>
            A saved Puja draft or review is not a submitted booking, availability
            check, confirmed service or payment.
          </li>
          <li>
            Puja booking submission and payments are disabled.
          </li>
          <li>
            AI Sevak is informational only, is not a priest or temple authority,
            and does not make bookings or promise outcomes.
          </li>
        </ul>
      </PageSection>
      <PageSection title="General contact">
        <p>
          For general enquiries, use the <Link href={businessInformationPaths.contact}>Contact page</Link>.
          The general contact email is not designated here for legal notices or
          privacy requests.
        </p>
      </PageSection>
    </>
  );
}

function RefundDraft() {
  return (
    <>
      <PageSection title="Current preview and payment status">
        <p>
          Puja booking submissions and payments are disabled. Public services,
          prices, schedules and availability shown in the preview are not live
          offers. This draft creates no refund process, timeline or cancellation
          entitlement.
        </p>
      </PageSection>
      <PageSection title="General contact">
        <p>
          For general enquiries, use the <Link href={businessInformationPaths.contact}>Contact page</Link>.
          The available general contact channels are not a refund or support-hours
          commitment.
        </p>
      </PageSection>
    </>
  );
}

function PageLinks() {
  return (
    <nav className="business-info__crosslinks" aria-label="Business information pages">
      <Link href={businessInformationPaths.about}>About</Link>
      <Link href={businessInformationPaths.services}>Services</Link>
      <Link href={businessInformationPaths.contact}>Contact</Link>
      <Link href={businessInformationPaths.privacy}>Privacy draft</Link>
      <Link href={businessInformationPaths.terms}>Terms draft</Link>
      <Link href={businessInformationPaths.refunds}>Refund draft</Link>
    </nav>
  );
}

export function LegalApprovalChecklistPage() {
  return (
    <>
      <BusinessHero
        eyebrow="Internal review · working draft"
        title="Legal and business approval checklist"
        description="A consolidated review aid for Vikshu Foundation. It is not a customer policy or service offer."
      />
      <section className="section">
        <div className="wrap business-info__document">
          <aside
            className="business-info__draft-notice business-info__draft-notice--internal"
            role="note"
            data-testid="internal-legal-review-notice"
          >
            <strong>INTERNAL REVIEW CHECKLIST — NOT A PUBLIC POLICY</strong>
            <p>
              This page is linked from the footer as an internal working draft.
              It is not an effective policy, contract, legal advice or customer
              commitment. Do not rely on it as one.
            </p>
          </aside>
          <OperatorLine />
          <CurrentPreviewStatus />
          <ApprovalChecklist
            title="Shared legal and business items"
            items={sharedBusinessApprovalItems}
            testId="shared-business-approval-checklist"
          />
          <ApprovalChecklist
            title="Privacy Policy items"
            items={approvalItems.privacy}
            testId="privacy-approval-checklist"
          />
          <ApprovalChecklist
            title="Terms & Conditions items"
            items={approvalItems.terms}
            testId="terms-approval-checklist"
          />
          <ApprovalChecklist
            title="Refund & Cancellation items"
            items={approvalItems.refunds}
            testId="refund-approval-checklist"
          />
        </div>
      </section>
    </>
  );
}

export function AboutPage() {
  return (
    <>
      <BusinessHero
        eyebrow="About DEBI SAKTI"
        title="One Shakti. Many forms. A living connection."
        description="A digital cultural platform for discovering, connecting with and preserving living Devi Shakti traditions."
      />
      <section className="section">
        <div className="wrap business-info__document">
          <OperatorLine />
          <PageSection title="About the platform">
            <p>
              DEBI SAKTI brings together cultural and devotional information,
              Puja information, Satsang and digital guidance. Editorial content
              distinguishes sourced information, traditional accounts and
              material still under review.
            </p>
          </PageSection>
          <PageSection title="Current website status">
            <p>
              This website is in preview. Some pages show sample catalogue
              information. Puja booking submission and payments are disabled;
              displayed pending schedules, prices and availability are not live offers.
            </p>
          </PageSection>
          <PageSection title="Operator">
            <p>
              The confirmed legal operator behind DEBI SAKTI is <strong>{OPERATOR_DESCRIPTION}</strong>.
              No registered address, company number, tax status or service-provider
              relationship is stated here because those details have not been supplied
              for publication.
            </p>
          </PageSection>
          <PageLinks />
        </div>
      </section>
    </>
  );
}

export function ContactPage() {
  const whatsapp = officialSocialAccounts.find(account => account.id === "whatsapp-business");

  return (
    <>
      <BusinessHero
        eyebrow="Contact DEBI SAKTI"
        title="Contact the team"
        description="Use the confirmed email address or the existing WhatsApp Business channel. This website does not submit or store a contact form."
      />
      <section className="section">
        <div className="wrap business-info__contact-grid">
          <section className="story-card" aria-labelledby="contact-email-title">
            <span className="eyebrow">Email</span>
            <h2 id="contact-email-title" className="serif">General enquiries</h2>
            <a
              className="btn"
              href={`mailto:${CONTACT_EMAIL}`}
              data-testid="contact-email-link"
            >
              {CONTACT_EMAIL}
            </a>
            <p className="data-note">
              This opens your email application. The website does not send or store
              the message. No response-time or support-hours commitment is published.
            </p>
          </section>
          <section className="story-card" aria-labelledby="contact-whatsapp-title">
            <span className="eyebrow">WhatsApp Business</span>
            <h2 id="contact-whatsapp-title" className="serif">Message DEBI SAKTI</h2>
            {whatsapp ? (
              <a
                className="btn"
                href={whatsapp.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open DEBI SAKTI WhatsApp Business in a new tab"
                data-testid="contact-whatsapp-link"
              >
                Open WhatsApp Business
              </a>
            ) : (
              <p>WhatsApp Business contact is not configured.</p>
            )}
            <p className="data-note">
              WhatsApp opens an external service. A message is sent only if you
              choose to send it there; this website does not send it for you.
            </p>
          </section>
          <section className="story-card business-info__contact-note">
            <h2 className="serif">Operator and privacy contact</h2>
            <p>DEBI SAKTI is operated by <strong>{OPERATOR_DESCRIPTION}</strong></p>
            <p>
              The email above is the confirmed general contact. Approval is still
              needed to designate it for privacy/legal requests or provide a
              separate address.
            </p>
            <Link className="btn-quiet" href={officialSocialAccountsPath}>
              View official social accounts
            </Link>
          </section>
          <PageLinks />
        </div>
      </section>
    </>
  );
}

export function ServicesInformationPage() {
  return (
    <>
      <BusinessHero
        eyebrow="Services and availability"
        title="Service information"
        description="Current service status is shown plainly. Preview content, sample prices and date displays do not mean a service is available to purchase."
      />
      <section className="section">
        <div className="wrap business-info__document">
          <OperatorLine />
          <div className="business-info__status" role="note" data-testid="service-status">
            <strong>Bookings and payments are disabled.</strong>
            <span>
              A saved Puja draft or review is not a booking request, confirmation,
              availability check or payment.
            </span>
          </div>
          <PageSection title="Puja information">
            <p>
              The following pages provide information before their booking
              previews. Dates and venue text shown there are informational;
              backend schedule, package rates and booking availability remain
              unconfigured.
            </p>
            <ul className="business-info__service-links">
              <li><Link href="/puja-seva/das-mahavidya">Das Mahavidya Puja information</Link></li>
              <li><Link href="/puja-seva/vishnu-sahasranam">Vishnu Sahasranam Puja information</Link></li>
              <li><Link href="/puja-seva/neel-saraswati">Neel Saraswati Puja information</Link></li>
              <li><Link href="/puja-seva/bagalamukhi">Maa Bagalamukhi Puja information</Link></li>
            </ul>
          </PageSection>
          <PageSection title="Other service previews">
            <p>
              The Puja, Sankalp &amp; Archana, and Kriya catalogue pages are
              previews. Any illustrative price, duration, setting or provider
              information is not confirmed; requests and bookings are not enabled.
            </p>
            <ul className="business-info__service-links">
              <li><Link href="/puja-seva/devi-puja">Devi Puja service preview</Link></li>
              <li><Link href="/puja-seva/sankalp-archana">Sankalp &amp; Archana preview</Link></li>
              <li><Link href="/puja-seva/havan-yagya">Kriya service preview</Link></li>
            </ul>
            <p>
              Shop products and cart actions are sample demonstrations and do not
              create a purchase or payment. No donation or corpus payment is
              collected through this service information page.
            </p>
          </PageSection>
          <PageSection title="Digital information features">
            <p>
              AI Sevak provides informational assistance only; it is not a priest
              or temple authority and does not make bookings or guarantee outcomes.
              Satsang and social links are not paid service offers on this page.
            </p>
          </PageSection>
          <PageLinks />
        </div>
      </section>
    </>
  );
}

export function PolicyPage({
  kind,
}: {
  kind: "privacy" | "terms" | "refunds";
}) {
  return <DraftPolicyPage kind={kind} />;
}
