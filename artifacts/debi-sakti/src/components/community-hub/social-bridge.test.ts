import assert from "node:assert/strict";
import test from "node:test";
import { buildSocialShareUrls, communityPostPermalink } from "./social-bridge";

test("supported platform share URLs preserve the caption and use the real Satsang permalink", () => {
  const caption = "A devotional note & invite";
  const permalink = communityPostPermalink("https://debisakti.example", "6cccd420-8181-48e5-a4b2-5771046a05a4");
  const urls = buildSocialShareUrls(caption, permalink);
  const whatsapp = new URL(urls.whatsapp);
  const telegram = new URL(urls.telegram);
  const facebook = new URL(urls.facebook!);

  assert.equal(whatsapp.origin, "https://wa.me");
  assert.match(whatsapp.searchParams.get("text") ?? "", /A devotional note & invite/);
  assert.match(whatsapp.searchParams.get("text") ?? "", /\/community\/posts\/6cccd420-8181-48e5-a4b2-5771046a05a4/);
  assert.equal(telegram.origin, "https://t.me");
  assert.equal(telegram.pathname, "/share/url");
  assert.equal(telegram.searchParams.get("url"), permalink);
  assert.equal(telegram.searchParams.get("text"), caption);
  assert.equal(facebook.origin, "https://www.facebook.com");
  assert.equal(facebook.pathname, "/sharer/sharer.php");
  assert.equal(facebook.searchParams.get("u"), permalink);
  assert.equal(facebook.searchParams.get("quote"), caption);
});

test("draft shares contain no false permalink and post links are route scoped", () => {
  const urls = buildSocialShareUrls("Draft caption", null);
  assert.equal(urls.facebook, null);
  assert.equal(new URL(urls.telegram).searchParams.get("url"), null);
  assert.equal(new URL(urls.telegram).searchParams.get("text"), "Draft caption");
  assert.equal(communityPostPermalink("https://debisakti.example", "post id"),
    "https://debisakti.example/community/posts/post%20id");
});
