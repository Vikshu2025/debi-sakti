import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import {
  AboutPage,
  businessInformationPaths,
  ContactPage,
  isNoIndexPage,
  LegalApprovalChecklistPage,
  PolicyPage,
  ServicesInformationPage,
} from "./BusinessInformationPages";
import GlobalFooter from "./GlobalFooter";
import { WebsitePublicationApprovalPack } from "./WebsitePublicationApprovalPack";

function render(path: string, element: ReactNode) {
  return renderToStaticMarkup(
    createElement(Router, {
      ssrPath: path,
      children: createElement("div", null, element),
    }),
  );
}

test("About page identifies the confirmed platform operator and preview status", () => {
  const html = render("/about", createElement(AboutPage));
  assert.match(html, /Vikshu Foundation, a Section 8 company/);
  assert.match(html, /This website is in preview/);
  assert.match(html, /Puja booking submission and payments are disabled/);
});

test("Contact page uses only the confirmed email and existing WhatsApp channel", () => {
  const html = render("/contact", createElement(ContactPage));
  assert.match(html, /href="mailto:debisakti\.in@gmail\.com"/);
  assert.match(html, /href="https:\/\/wa\.me\/919836533060"/);
  assert.match(html, /does not send or store the message/);
  assert.match(html, /does not send it for you/);
  assert.doesNotMatch(html, /<form|SEND DEMO MESSAGE|message was sent/);
  assert.match(html, /Vikshu Foundation, a Section 8 company/);
});

test("all public policy routes share draft, preview-status and approval language", () => {
  for (const kind of ["privacy", "terms", "refunds"] as const) {
    const html = render("/policy-preview", createElement(PolicyPage, { kind }));
    assert.match(html, /WORKING DRAFT — NOT APPROVED OR EFFECTIVE/);
    assert.match(html, /not a final policy, contract, or legal advice/);
    assert.match(html, /Vikshu Foundation, a Section 8 company/);
    assert.match(html, /Items requiring Vikshu Foundation approval/);
    assert.match(html, /Puja booking submissions and payments are disabled/);
    assert.match(html, /Public services, prices, schedules and availability shown in the preview are not live offers/);
    assert.match(html, /href="\/contact"/);
    assert.match(html, /href="\/privacy-policy"/);
    assert.match(html, /href="\/terms-and-conditions"/);
    assert.match(html, /href="\/refund-cancellation"/);
    assert.match(html, /data-testid="foundation-approval-checklist"/);
  }
});

test("privacy draft reports known collection and leaves unknown processors for approval", () => {
  const html = render("/privacy-policy", createElement(PolicyPage, { kind: "privacy" }));
  assert.match(html, /participant names/);
  assert.match(html, /Gotra choices/);
  assert.match(html, /90 days without activity/);
  assert.match(html, /provider identity and its data handling are not specified in this draft/);
  assert.match(html, /not a statement that related logs or backups are deleted on that schedule/);
});

test("consolidated checklist is clearly internal and not linked from policy cross-links", () => {
  const html = render("/legal-review-checklist", createElement(LegalApprovalChecklistPage));
  assert.match(html, /INTERNAL REVIEW CHECKLIST — NOT A PUBLIC POLICY/);
  assert.match(html, /not an effective policy, contract, legal advice or customer commitment/);
  assert.match(html, /Shared legal and business items/);
  assert.match(html, /Privacy Policy items/);
  assert.match(html, /Terms &amp; Conditions items/);
  assert.match(html, /Refund &amp; Cancellation items/);
  assert.doesNotMatch(html, /href="\/legal-review-checklist"/);
});

test("publication approval pack is internal, unapproved, noindex and not linked from the public footer", () => {
  const path = businessInformationPaths.websitePublicationPack;
  const html = render(path, createElement(WebsitePublicationApprovalPack));
  const footer = render("/", createElement(GlobalFooter));

  assert.match(html, /INTERNAL REVIEW — NOT APPROVED/);
  assert.match(html, /This page is not access-controlled/);
  assert.match(html, /Do not add confidential or sensitive information/);
  assert.match(html, /Confirmed business facts/);
  assert.match(html, /Management proposals — pending approval/);
  assert.match(html, /Information required from Vikshu Foundation/);
  assert.match(html, /Privacy Policy approval requirements/);
  assert.match(html, /Terms &amp; Conditions approval requirements/);
  assert.match(html, /Refund &amp; Cancellation approval requirements/);
  assert.match(html, /Qualified legal review checklist/);
  assert.match(html, /Cashfree merchant-review readiness checklist/);
  assert.match(html, /Approval register/);
  assert.match(html, /Launch controls/);
  assert.doesNotMatch(footer, /website-publication-approval-pack|Cashfree/);
  assert.equal(isNoIndexPage(path), true);
  assert.equal(isNoIndexPage(businessInformationPaths.privacy), false);
});

test("service page is accurate about disabled offers and links to current Puja information", () => {
  const html = render("/services", createElement(ServicesInformationPage));
  assert.match(html, /Bookings and payments are disabled/);
  assert.match(html, /not a booking request, confirmation, availability check or payment/);
  assert.match(html, /href="\/puja-seva\/das-mahavidya"/);
  assert.match(html, /href="\/puja-seva\/vishnu-sahasranam"/);
  assert.match(html, /illustrative price, duration, setting or provider information is not confirmed/);
  assert.match(html, /Vikshu Foundation, a Section 8 company/);
});
