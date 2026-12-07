import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PujaAddressPrivacyNoticePreviewPage } from "./PujaAddressPrivacyNoticePreview";

const componentSource = readFileSync(
  new URL("./PujaAddressPrivacyNoticePreview.tsx", import.meta.url),
  "utf8",
);

test("privacy notice preview shows the complete provisional notice and placeholders", () => {
  const html = renderToStaticMarkup(createElement(PujaAddressPrivacyNoticePreviewPage));
  for (const text of [
    "Preview / Draft only",
    "Internal Draft — Pending CA/Legal Review and Final Owner Approval",
    "When we collect your delivery address",
    "Why we use your address",
    "Saved addresses and your choice",
    "Transaction-specific address record",
    "Retention and deletion",
    "30 days after confirmed successful delivery",
    "This period is proposed and not yet approved or active.",
    "Access and security",
    "Your choices and requests",
    "Responsible entity and support",
    "[To be confirmed]",
    "[Approved support email or contact to be inserted]",
    "Privacy policy URL",
  ]) {
    assert.ok(html.includes(text), `Preview should display: ${text}`);
  }
});

test("transaction confirmation and optional Profile save render separate and unchecked", () => {
  const html = renderToStaticMarkup(createElement(PujaAddressPrivacyNoticePreviewPage));
  const checkboxes = [...html.matchAll(/<input\b[^>]*type="checkbox"[^>]*>/g)].map(match => match[0]);
  assert.equal(checkboxes.length, 2);
  assert.equal((html.match(/type="checkbox"/g) ?? []).length, 2);
  assert.match(html, /data-testid="checkbox-transaction-address-confirmation"/);
  assert.match(html, /data-testid="checkbox-optional-profile-saving"/);
  for (const checkbox of checkboxes) {
    assert.match(checkbox, /\bdisabled\b/);
    assert.doesNotMatch(checkbox, /\bchecked\b/);
  }
  assert.match(html, /Both controls are shown unchecked for review only/);
});

test("preview has no address inputs, submission handlers, storage, or API calls", () => {
  assert.doesNotMatch(componentSource, /<input(?![\s\S]{0,100}type="checkbox")/);
  assert.doesNotMatch(componentSource, /<form\b|onSubmit=|onChange=|onClick=|fetch\s*\(|useMutation|useQuery|localStorage|sessionStorage|api-client/i);
});

test("privacy notice preview route is available only in development", () => {
  const appSource = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
  assert.match(appSource, /import\.meta\.env\.DEV && path === '\/_dev\/puja-address-privacy-preview'/);
  assert.match(appSource, /import\.meta\.env\.DEV\?\[[\s\S]*?\/_dev\/puja-address-privacy-preview/);
});

test("narrow mobile preview keeps notice clear of fixed navigation with safe bottom spacing", () => {
  const css = readFileSync(new URL("./puja-address-privacy-preview.css", import.meta.url), "utf8");
  assert.match(css, /@media\s*\(max-width:\s*520px\)[\s\S]*?\.app-shell:has\(\.puja-address-privacy-preview\)\s*\{\s*padding-bottom:\s*0;/);
  assert.match(css, /\.app-shell:has\(\.puja-address-privacy-preview\)\s+\.bottom-nav\s*\{[^}]*position:\s*static/);
  assert.match(css, /padding-bottom:\s*calc\(32px\s*\+\s*env\(safe-area-inset-bottom,\s*0px\)\)/);
  assert.match(css, /scroll-margin-bottom:\s*calc\(var\(--bottom-nav-total,\s*6\.125rem\)\s*\+\s*16px\)/);
});
