import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Router } from "wouter";
import CommunityExperience from "./CommunityExperience";
import CommunitySectionNavigation from "./CommunitySectionNavigation";
import CommunityTopNavigation from "./CommunityTopNavigation";
import SatsangSocialStrip from "./SatsangSocialStrip";

function renderCommunity(path: string, platformUserId: string | null = null, visualOnlyPreview = false) {
  return renderToStaticMarkup(
    <Router ssrPath={path}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <CommunityExperience path={path} platformUserId={platformUserId} visualOnlyPreview={visualOnlyPreview} />
      </QueryClientProvider>
    </Router>,
  );
}

test("Community keeps three feed destinations and exposes five official social icons in its header strip", () => {
  const html = renderToStaticMarkup(
    <Router ssrPath="/community">
      <CommunitySectionNavigation />
    </Router>,
  );
  const topbarHtml = renderToStaticMarkup(
    <Router ssrPath="/community">
      <CommunitySectionNavigation variant="topbar" />
    </Router>,
  );
  const socialStripHtml = renderToStaticMarkup(<SatsangSocialStrip />);
  const expectedPaths = [
    "/community",
    "/community/discover",
    "/community/communities",
  ];
  const routeSource = readFileSync("artifacts/debi-sakti/src/components/InformationPage.tsx", "utf8");
  const launchMenuSource = readFileSync("artifacts/debi-sakti/src/launch-menu.ts", "utf8");
  const bottomNavigationSource = readFileSync("artifacts/debi-sakti/src/components/BottomNavigation.tsx", "utf8");
  const homeSource = readFileSync("artifacts/debi-sakti/src/components/DevotionalHome.tsx", "utf8");
  const experienceStyles = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-experience.css", "utf8");

  for (const path of ["/community", "/community/discover", "/community/communities", "/community/profile"]) {
    assert.ok(routeSource.includes(`'${path}'`), `route missing ${path}`);
  }
  for (const path of expectedPaths) assert.ok(html.includes(`href="${path}"`), `missing navigation link ${path}`);
  assert.match(html, />Home</);
  assert.match(html, />Discover</);
  assert.match(html, /Satsangs/);
  assert.doesNotMatch(html, />Profile</);
  assert.doesNotMatch(html, /href="\/community\/profile"/);
  assert.doesNotMatch(html, /Notifications|community\/notifications/);
  assert.doesNotMatch(topbarHtml, /community-social-connect/);
  const feedHtml = renderCommunity("/community");
  assert.doesNotMatch(feedHtml, /community-feed-live__social-bridge|>Share \/ Connect</);
  assert.equal((socialStripHtml.match(/data-testid="link-satsang-official-/g) ?? []).length, 4);
  assert.match(socialStripHtml, /data-testid="satsang-official-youtube-unavailable"/);
  assert.match(socialStripHtml, /href="https:\/\/wa\.me\/919836533060"/);
  assert.match(socialStripHtml, /href="https:\/\/t\.me\/DebiSaktiOfficial"/);
  assert.match(socialStripHtml, /href="https:\/\/www\.facebook\.com\/share\/1QwGnED9HV\/"/);
  assert.match(socialStripHtml, /href="https:\/\/www\.instagram\.com\/debisaktiofficial\/"/);
  assert.doesNotMatch(socialStripHtml, /<a[^>]*>[^<]*[A-Za-z][^<]*<\/a>/);
  assert.ok(
    socialStripHtml.indexOf("link-satsang-official-whatsapp")
      < socialStripHtml.indexOf("link-satsang-official-telegram")
      && socialStripHtml.indexOf("link-satsang-official-telegram")
      < socialStripHtml.indexOf("link-satsang-official-facebook")
      && socialStripHtml.indexOf("link-satsang-official-facebook")
      < socialStripHtml.indexOf("link-satsang-official-instagram")
      && socialStripHtml.indexOf("link-satsang-official-instagram")
      < socialStripHtml.indexOf("satsang-official-youtube-unavailable"),
    "official social links and unavailable item retain their approved order",
  );
  assert.match(experienceStyles, /\.app-shell--community\.app-shell--satsang-header \.satsang-social-strip\s*\{[^}]*justify-content:\s*space-evenly/s);
  assert.match(experienceStyles, /\.app-shell--community\.app-shell--satsang-header \.satsang-social-strip > a,[\s\S]*?flex:\s*1 1 44px/);
  assert.match(experienceStyles, /\.app-shell--community\.app-shell--satsang-header \.satsang-social-strip\s*\{[^}]*width:\s*min\(320px,\s*calc\(100% - 24px\)\)[^}]*flex-wrap:\s*wrap/s);
  assert.match(experienceStyles, /\.app-shell--community\.app-shell--satsang-header \.satsang-social-strip\s*\{[^}]*env\(safe-area-inset-left[^}]*env\(safe-area-inset-right/s);
  assert.match(experienceStyles, /\.app-shell--community\.app-shell--satsang-header \.satsang-social-strip > a,[\s\S]*?min-width:\s*44px/);
  assert.match(experienceStyles, /\.app-shell--community\.app-shell--satsang-header \.satsang-social-strip > a:focus-visible\s*\{/);
  assert.match(experienceStyles, /\.app-shell--compact\.app-shell--community\.app-shell--satsang-header \{ padding-top:\s*0; \}/);
  assert.match(experienceStyles, /\.app-shell--compact\.app-shell--community\.app-shell--satsang-header \.header\s*\{[^}]*position:\s*sticky[^}]*height:\s*auto/s);
  assert.match(routeSource, /href: '\/profile',\s*label: 'My Profile'/);
  assert.doesNotMatch(routeSource, /label: 'Satsang Profile'/);
  assert.match(launchMenuSource, /label: 'Satsang', href: '\/community', key: 'community'/);
  assert.match(bottomNavigationSource, /id: 'community', label: 'Satsang', href: '\/community'/);
  assert.match(homeSource, /href="\/community" data-testid="link-home-community">About Satsang/);
  assert.match(routeSource, /'\/community\/communities'/);
  const experienceSource = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityExperience.tsx", "utf8");
  assert.doesNotMatch(experienceSource, /link-community-profile-shortcut|>My profile</);
  assert.match(routeSource, /path === '\/community\/profile'\) return <UnifiedProfilePage \/>/);
  assert.equal((html.match(/data-testid="link-community-(home|discover|communities)"/g) ?? []).length, 3);
});

test("Community top navigation joins the app shell without adding another brand mark", () => {
  const html = renderToStaticMarkup(
    <Router ssrPath="/community">
      <CommunityTopNavigation />
    </Router>,
  );
  const dashboardHtml = renderToStaticMarkup(
    <Router ssrPath="/dashboard">
      <CommunityTopNavigation />
    </Router>,
  );
  const appSource = readFileSync("artifacts/debi-sakti/src/App.tsx", "utf8");
  const topNavigationSource = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityTopNavigation.tsx", "utf8");

  assert.match(appSource, /currentPath\.startsWith\('\/community'\)/);
  assert.match(appSource, /hasSatsangHeader && <CommunityTopNavigation \/>/);
  assert.match(appSource, /className=\{hasSatsangHeader \? "community-app-brand" : undefined\}[\s\S]*hasSatsangHeader && <span className="community-app-brand__label">Satsang<\/span>/);
  assert.ok(appSource.indexOf('data-testid="link-home-logo"') < appSource.indexOf("hasSatsangHeader && <CommunityTopNavigation />"));
  assert.ok(appSource.indexOf("hasSatsangHeader && <CommunityTopNavigation />") < appSource.indexOf('<div className="nav-rail">'));
  assert.match(html, /aria-label="Satsang top navigation"/);
  assert.doesNotMatch(html, /role="search"|Search Satsangs/);
  assert.match(html, /aria-current="page"/);
  for (const label of ["Feed", "Dashboard"]) assert.match(html, new RegExp(`>${label}<`));
  assert.doesNotMatch(html, />Discover<|>Notifications</);
  assert.doesNotMatch(html, /link-community-discover|button-community-notifications/);
  const feedLink = html.match(/<a[^>]*data-testid="link-community-home"[^>]*>[\s\S]*?<\/a>/)?.[0] ?? "";
  assert.match(feedLink, />Feed</);
  assert.doesNotMatch(feedLink, /<svg/);
  assert.match(html, /href="\/dashboard"[^>]*data-testid="link-community-dashboard"|data-testid="link-community-dashboard"[^>]*href="\/dashboard"/);
  assert.doesNotMatch(html, /button-community-share-whatsapp|button-community-share-facebook|Share Satsang on WhatsApp|Share Satsang on Facebook/);
  assert.doesNotMatch(html, /aria-controls="community-feed-composer"/);
  assert.match(topNavigationSource, /aria-controls=\{composerOpen \? "community-feed-composer" : undefined\}/);
  assert.match(topNavigationSource, /const isDashboard = path === "\/dashboard"/);
  assert.match(topNavigationSource, /if \(isDashboard\) \{[\s\S]*navigate\("\/community"\)/);
  assert.match(topNavigationSource, /openComposerAfterNavigation\.current = true/);
  assert.match(topNavigationSource, /requestAnimationFrame\(\(\) => requestCommunityPostComposer\(true\)\)/);
  assert.match(html, /data-testid="button-community-create-post"/);
  assert.match(html, /aria-label="Create a post"/);
  assert.match(dashboardHtml, /data-testid="button-community-create-post"/);
  assert.match(dashboardHtml, /aria-label="Create a post"/);
  assert.match(dashboardHtml, /href="\/dashboard"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/dashboard"/);
  assert.doesNotMatch(html, />Profile</);
  assert.doesNotMatch(html, /href="\/community\/profile"/);
  assert.doesNotMatch(html, /<img|DEBI SAKTI|Vikshu Foundation/);
  const css = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-experience.css", "utf8");
  assert.match(css, /\.community-section-nav--topbar .community-section-nav__link\[aria-current="page"\]/);
  assert.match(css, /\.community-section-nav--topbar \.community-section-nav__link\[aria-current="page"\]\s*\{\s*border-color:\s*#791f4b;\s*background:\s*#791f4b;\s*color:\s*#fffaf2;\s*box-shadow:\s*none/);
  assert.match(css, /\.identity-controls \.profile-menu__trigger\[data-active="true"\],[\s\S]*?background:\s*#791f4b/);
  assert.match(css, /\.app-shell--satsang-header \.community-app-brand\s*\{[\s\S]*?flex-direction:\s*column;[\s\S]*?align-items:\s*center;[\s\S]*?gap:\s*0/);
  assert.match(css, /\.app-shell--compact\.app-shell--satsang-header \.header \.navrow\s*\{[\s\S]*?grid-template-columns:\s*48px\s+repeat\(4,\s*minmax\(0,\s*1fr\)\);[\s\S]*?grid-template-rows:\s*58px;[\s\S]*?width:\s*100%;[\s\S]*?max-width:\s*none/);
  assert.match(css, /\.app-shell--compact\.app-shell--satsang-header \.community-shell-nav\s*\{[\s\S]*?grid-column:\s*2\s*\/\s*span\s*2;[\s\S]*?grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /\.app-shell--compact\.app-shell--satsang-header \.navrow:has\(\.community-shell-nav__create\)\s*\{\s*grid-template-columns:\s*48px\s+repeat\(5,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /\.community-section-nav--topbar\s*\{[\s\S]*?grid-column:\s*1\s*\/\s*span\s*2;[\s\S]*?grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /\.community-shell-nav__create\s*\{[\s\S]*?grid-column:\s*3/);
  assert.match(css, /\.app-shell--compact\.app-shell--satsang-header \.identity-controls\s*\{[\s\S]*?grid-column:\s*4/);
  assert.match(css, /\.app-shell--compact\.app-shell--satsang-header \.nav-utility\s*\{[\s\S]*?grid-column:\s*5/);
  assert.match(css, /\.navrow:has\(\.community-shell-nav__create\) \.identity-controls\s*\{\s*grid-column:\s*5/);
  assert.match(css, /\.navrow:has\(\.community-shell-nav__create\) \.nav-utility\s*\{\s*grid-column:\s*6/);
});

test("Home renders the persistent server-backed feed rather than sample discussions", () => {
  const source = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityExperience.tsx", "utf8");
  assert.match(source, /"\/community": "feed"/);
  assert.match(source, /<CommunityPersistentFeed[\s\S]*?signedIn=\{signedIn\}[\s\S]*?visualOnlyPreview=\{visualOnlyPreview\}/);
  assert.doesNotMatch(source, /CommunityHomePresentation/);
  assert.doesNotMatch(source, /Illustrative sample|Demo moderator tools|Open community feed/);
  const oldRouteSource = readFileSync("artifacts/debi-sakti/src/components/InformationPage.tsx", "utf8");
  assert.match(oldRouteSource, /CommunityExperience/);
  assert.match(oldRouteSource, /visualOnlyPreview=\{import\.meta\.env\.DEV\}/);
  assert.doesNotMatch(oldRouteSource, /import CommunityHub from/);
});

test("Satsang Home omits the redundant intro tile and retains the persistent feed without inventing data", () => {
  const html = renderCommunity("/community");
  const topNavigation = renderToStaticMarkup(
    <Router ssrPath="/community">
      <CommunityTopNavigation />
    </Router>,
  );
  assert.doesNotMatch(html, /community-home-presentation|Share updates, join conversations, and discover Satsangs around devotion, culture, wellness and service\.|Posts and comments are saved to the Satsang feed/);
  assert.doesNotMatch(html, /See published posts from public Satsangs|What’s on your mind\?|Posts are visible only to people permitted|Join an approved Satsang before posting/);
  assert.doesNotMatch(html, /id="community-feed-composer"/);
  assert.doesNotMatch(html, />Home<\/span>\s*<h1>Satsang<\/h1>/);
  assert.match(html, /href="\/community\/discover"/);
  assert.doesNotMatch(html, /99\.9%|47\.2%|sample post|sample discussion/i);
  assert.doesNotMatch(topNavigation, /community-header-search|Search Satsangs/);
  assert.match(html, /data-testid="community-approved-context"/);
  assert.match(html, /Public Satsangs/);
  assert.match(html, /No approved public Satsangs are available yet|Loading approved public Satsangs/);
});

test("Satsang visual-preview items show two images and the article with inactive vertical action stacks", () => {
  const html = renderCommunity("/community", null, true);
  const previewCard = html.match(/<article[^>]*data-testid="community-attached-image-preview"[\s\S]*?<\/article>/)?.[0] ?? "";
  const articleCard = html.match(/<article[^>]*data-testid="community-article-visual-preview"[\s\S]*?<\/article>/)?.[0] ?? "";
  const thirdImageCard = html.match(/<article[^>]*data-testid="community-third-image-preview"[\s\S]*?<\/article>/)?.[0] ?? "";
  const feedSource = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityPersistentFeed.tsx", "utf8");
  const styles = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-hub.css", "utf8");
  const experienceStyles = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-experience.css", "utf8");
  const suppliedArticle = readFileSync("attached_assets/Pasted---1794758257192_1794758257194.txt", "utf8");
  const renderedArticleText = articleCard
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

  assert.match(feedSource, /import\.meta\.env\.DEV &&/);
  assert.match(feedSource, /src="\/@fs\/home\/runner\/workspace\/attached_assets\/1794754545812_1794754577659\.png"/);
  assert.match(feedSource, /src="\/@fs\/home\/runner\/workspace\/attached_assets\/Screenshot_2026-11-15-22-13-35-217_com\.google\.android\.apps\.pho_1794761138471\.jpg"/);
  assert.ok(previewCard, "the development Preview should render the supplied image tile");
  assert.match(previewCard, /data-testid="image-community-feed-preview"/);
  assert.match(previewCard, /tabindex="0"/);
  assert.match(previewCard, /aria-haspopup="dialog"/);
  assert.match(previewCard, /press Enter or Space to open full-screen/);
  assert.match(previewCard, /community-feed-live__preview-content--limited/);
  assert.doesNotMatch(previewCard, /<h[1-6]|<figcaption|Visual preview|Feed image preview|Attached image/);
  assert.ok(articleCard, "the second development Preview tile should render the supplied article");
  assert.ok(thirdImageCard, "the third development Preview tile should render the newly supplied image");
  assert.match(thirdImageCard, /data-testid="image-community-third-preview"/);
  assert.match(thirdImageCard, /width="720" height="588" loading="eager"/);
  assert.match(thirdImageCard, /alt="A decorated shrine display with two adorned deity figures and floral offerings\."/);
  assert.match(thirdImageCard, /tabindex="0"/);
  assert.match(thirdImageCard, /aria-haspopup="dialog"/);
  assert.match(thirdImageCard, /A decorated shrine display with two adorned deity figures and floral offerings/);
  assert.ok(html.indexOf('data-testid="community-attached-image-preview"') < html.indexOf('data-testid="community-article-visual-preview"'));
  assert.ok(html.indexOf('data-testid="community-article-visual-preview"') < html.indexOf('data-testid="community-third-image-preview"'));
  assert.match(articleCard, /Article preview · not published/);
  assert.match(articleCard, /tabindex="0"/);
  assert.match(articleCard, /aria-haspopup="dialog"/);
  assert.match(articleCard, /community-feed-live__preview-content--limited/);
  assert.doesNotMatch(previewCard + articleCard + thirdImageCard, /Open to view the full post|Open this post to continue reading/);
  assert.doesNotMatch(articleCard, /reactionCount|commentCount/);
  const previewAuthorCards = [previewCard, articleCard, thirdImageCard];
  const expectedPreviewNames = ["Ananya Sen", "Ritwik Das", "Madhuri Roy"];
  for (const [index, card] of previewAuthorCards.entries()) {
    assert.match(card, /data-testid="community-preview-author"/);
    assert.match(card, /community-feed-author__avatar/);
    assert.match(card, /Illustrative profile · not saved/);
    assert.ok(card.includes(expectedPreviewNames[index]), "each visual post should show its illustrative profile name");
    assert.doesNotMatch(card, /Teacher|Community volunteer|Writer|occupation|profession/i);
  }
  assert.equal((html.match(/data-testid="community-preview-actions"/g) ?? []).length, 3);
  for (const card of [previewCard, articleCard, thirdImageCard]) {
    assert.match(card, /aria-label="Actions for unpublished preview"/);
    assert.equal((card.match(/<button[^>]*disabled=""/g) ?? []).length, 5);
    for (const label of ["Download", "Like", "Share", "Comment", "Copy Link"]) {
      assert.ok(card.includes(`${label} unavailable for unpublished preview`), `${label} must be accessibly labelled and inactive`);
    }
    assert.ok(
      card.indexOf("Download unavailable") < card.indexOf("Like unavailable")
      && card.indexOf("Like unavailable") < card.indexOf("Share unavailable")
      && card.indexOf("Share unavailable") < card.indexOf("Comment unavailable")
      && card.indexOf("Comment unavailable") < card.indexOf("Copy Link unavailable"),
      "preview action stack order should match the requested sequence",
    );
  }
  for (const line of suppliedArticle.split(/\r?\n/).filter(Boolean)) {
    assert.ok(renderedArticleText.includes(line), `the article preview is missing supplied text: ${line}`);
  }
  assert.doesNotMatch(html, /Filter by Satsang|All Satsangs I can read|button-community-feed-scope-|No published posts are available/);
  assert.match(renderCommunity("/community"), /Filter by Satsang/);
  assert.match(styles, /\.community-feed-live__visual-preview-figure img\s*\{[\s\S]*?width:\s*100%;[\s\S]*?height:\s*auto;[\s\S]*?object-fit:\s*contain/);
  assert.match(styles, /\.community-feed-live__article-preview \{[\s\S]*?display:\s*grid/);
  assert.match(experienceStyles, /\.community-feed-live__action-stack\s*\{[\s\S]*?display:\s*grid;[\s\S]*?gap:\s*2px/);
  assert.match(experienceStyles, /\.community-feed-live__action-stack button \{[\s\S]*?width:\s*34px;[\s\S]*?height:\s*34px/);
  assert.match(experienceStyles, /\.community-feed-live__post-head-actions\s*\{[\s\S]*?position:\s*absolute;[\s\S]*?top:\s*12px;[\s\S]*?right:\s*10px/);
  assert.match(styles, /\.community-feed-author__preview-label\s*\{/);
});

test("feed posts show only Satsang profile identity available from the server", () => {
  const feedSource = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityPersistentFeed.tsx", "utf8");
  const styles = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-hub.css", "utf8");
  const postSchema = readFileSync("lib/api-client-react/src/generated/api.schemas.ts", "utf8")
    .match(/export interface CommunityPost \{[\s\S]*?\n\}/)?.[0] ?? "";
  const profileSchema = readFileSync("lib/api-client-react/src/generated/api.schemas.ts", "utf8")
    .match(/export interface CommunityProfile \{[\s\S]*?\n\}/)?.[0] ?? "";
  const unifiedProfileSource = readFileSync("artifacts/debi-sakti/src/components/UnifiedProfilePage.tsx", "utf8");

  assert.match(feedSource, /<FeedAuthorHeader name=\{post\.authorDisplayName\} \/>/);
  assert.match(feedSource, /aria-label=\{`\$\{name\} profile image`\}/);
  assert.match(feedSource, /function profileInitials\(name: string\)/);
  assert.match(feedSource, /<strong className="community-feed-author__name">\{name\}<\/strong>/);
  assert.doesNotMatch(feedSource, /Profession not shared|Preview profile/);
  assert.match(styles, /\.community-feed-author__avatar\s*\{[\s\S]*?border-radius:\s*50%/);
  assert.match(styles, /\.community-feed-author__details\s*\{/);
  assert.match(postSchema, /authorDisplayName: string/);
  assert.match(profileSchema, /displayName: string/);
  assert.match(profileSchema, /bio: string/);
  assert.doesNotMatch(profileSchema, /profession|avatar|profileImage/);
  assert.doesNotMatch(unifiedProfileSource, /YOUR PROFILE|My Profile|Manage your DEBI SAKTI identity and the profile information shown in Satsang\./);
});

test("feed cards open one accessible full-screen post view without stealing control clicks", () => {
  const feedSource = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityPersistentFeed.tsx", "utf8");
  const styles = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-hub.css", "utf8");

  assert.match(feedSource, /<Dialog[\s\S]*open=\{focusedItem !== null\}/);
  assert.match(feedSource, /data-testid="dialog-community-post-focus"/);
  assert.match(feedSource, /Only the selected post is shown/);
  assert.match(feedSource, /event\.key !== "Enter" && event\.key !== " "/);
  assert.match(feedSource, /function handlePreviewCardClick\(/);
  assert.match(feedSource, /function handlePreviewCardKeyDown\(/);
  assert.match(feedSource, /onClick=\{onOpen \? event => handlePreviewCardClick\(event, onOpen\) : undefined\}/);
  assert.match(feedSource, /target\.closest\("button, a, input, textarea, select, form, \[role='button'\]"\)/);
  assert.match(feedSource, /onOpenFocus=\{trigger => \{[\s\S]*setFocusedItem\(\{ type: "post", post \}\)/);
  assert.match(feedSource, /focusedItem\?\.type === "post" && \(\s*<CommunityPostCard/);
  assert.match(feedSource, /<CommunityPostCard[\s\S]*?focusView/);
  assert.match(feedSource, /onClick=\{onOpenFocus \? handlePostClick : undefined\}/);
  assert.match(feedSource, /onKeyDown=\{onOpenFocus \? handlePostKeyDown : undefined\}/);
  assert.match(feedSource, /onCloseAutoFocus=\{event => \{/);
  assert.match(feedSource, /trigger\?\.isConnected \? trigger : feedRootRef\.current/);
  assert.match(styles, /\.community-feed-focus-dialog \{[\s\S]*?inset:\s*0 !important;[\s\S]*?width:\s*auto !important;[\s\S]*?height:\s*100dvh !important;[\s\S]*?translate:\s*none !important/);
  assert.match(styles, /\.community-feed-focus-dialog,[\s\S]*?box-sizing:\s*border-box;[\s\S]*?max-width:\s*100%/);
  assert.match(styles, /\.community-feed-focus-scroll \{[\s\S]*?overflow-y:\s*auto;[\s\S]*?overflow-x:\s*hidden/);
  assert.match(styles, /\.community-feed-focus-scroll > \.community-live__card \{[\s\S]*?box-sizing:\s*border-box;[\s\S]*?width:\s*100%/);
});

test("long feed content is capped in the scrolling feed and remains available in the focused view", () => {
  const feedSource = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityPersistentFeed.tsx", "utf8");
  const styles = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-hub.css", "utf8");
  const experienceStyles = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-experience.css", "utf8");

  assert.match(feedSource, /hasLongPreview = !focusView/);
  assert.match(feedSource, /community-feed-live__post-copy--limited/);
  assert.doesNotMatch(feedSource, /Open to view the full post|Open this post to continue reading/);
  assert.match(styles, /\.community-feed-live__preview-content--limited \{[\s\S]*?max-height:\s*440px;[\s\S]*?overflow:\s*hidden/);
  assert.match(styles, /\.community-feed-live__visual-preview-figure \{[\s\S]*?grid-template-columns:\s*minmax\(0, 1fr\);[\s\S]*?justify-items:\s*stretch;[\s\S]*?width:\s*100%/);
  assert.match(styles, /\.community-feed-live__preview-content--limited \.community-feed-live__visual-preview-figure img \{[\s\S]*?max-height:\s*380px/);
  assert.match(styles, /\.community-feed-live__post-copy--limited \{[\s\S]*?max-height:\s*190px;[\s\S]*?overflow:\s*hidden/);
  assert.match(styles, /\.community-feed-live__comments \{[\s\S]*?max-height:\s*260px;[\s\S]*?overflow-y:\s*auto/);
  assert.doesNotMatch(experienceStyles, /#main-content[^}]*height:\s*calc\([^}]*bottom-nav-total/);
  assert.doesNotMatch(experienceStyles, /\.community-feed-live__list\s*\{[^}]*overflow-y:\s*auto/);
});

test("feed actions overlay full-width cards without reserving a right-side column", () => {
  const experienceStyles = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-experience.css", "utf8");
  const postActionLayout = [...experienceStyles.matchAll(/\.community-experience \.community-feed-live__post \{[^}]*\}/g)]
    .map(match => match[0])
    .join("\n");

  assert.match(postActionLayout, /position:\s*relative/);
  assert.doesNotMatch(postActionLayout, /padding-right/);
  assert.doesNotMatch(experienceStyles, /padding-right:\s*5[48]px/);
  assert.match(experienceStyles, /\.community-feed-live__post-head-actions\s*\{[\s\S]*?position:\s*absolute;[\s\S]*?top:\s*12px;[\s\S]*?right:\s*10px/);
  assert.match(experienceStyles, /\.community-experience\[data-testid="community-page-feed"\] \.community-feed-live \{[\s\S]*?width:\s*100%;[\s\S]*?height:\s*100%/);
});

test("Community presents a focused social feed, non-interactive themes and shared values", () => {
  const html = renderCommunity("/community", "synthetic-clerk-subject");
  for (const phrase of [
    "Satsang",
    "Explore topics",
    "Satsang guidelines",
    "Devotion &amp; Spirituality",
    "Wisdom &amp; Learning",
    "Festivals &amp; Culture",
    "Wellness",
    "Service &amp; Seva \/ Charity",
    "Satsangs",
    "Respect every tradition",
    "Hate, harassment, communal hostility, abuse, scams, exploitation and deliberate provocation are not welcome",
    "kindness",
    "wisdom",
    "compassion",
    "service",
  ]) assert.ok(html.includes(phrase), `missing Community presentation copy: ${phrase}`);
  assert.doesNotMatch(html, /Share updates, join conversations, and discover Satsangs around devotion, culture, wellness and service\.|Posts and comments are saved to the Satsang feed/);
  const cueMarkup = html.match(/<section class="community-experience__themes"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.ok(cueMarkup, "theme cues should render as their own section");
  assert.doesNotMatch(cueMarkup, /<button|<a\b|aria-pressed/);
  assert.match(html, /data-testid="community-theme-cues"/);
  assert.doesNotMatch(html, /<img[^>]*(?:logo|monogram)|Vikshu Foundation/i);

  const css = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-experience.css", "utf8");
  assert.match(css, /\.community-experience__themes \{[\s\S]*?grid-template-columns/);
  assert.match(css, /@media \(max-width: 720px\)[\s\S]*?\.community-experience__themes \{[\s\S]*?grid-template-columns: 1fr/);
  assert.match(css, /\.community-experience__side-card/);
  assert.match(css, /\.community-topbar__brand \{/);
  assert.match(css, /\.community-experience__layout \{[\s\S]*?grid-template-columns: minmax\(160px, 180px\) minmax\(0, 1fr\) minmax\(200px, 230px\);[\s\S]*?gap: 14px/);
  assert.match(css, /\.community-experience__wrap \{ width: min\(1680px, calc\(100% - 32px\)\); \}/);
});

test("Share / Connect offers safe sharing and keeps personal links separate from official accounts", () => {
  const html = renderCommunity("/community/social-connect");
  assert.match(html, /Share Satsang\. Stay connected\./);
  assert.match(html, /DEBI SAKTI does not publish directly to your accounts/);
  assert.match(html, /DEBI SAKTI&#x27;s official accounts|DEBI SAKTI's official accounts/);
  assert.match(html, /WhatsApp|Instagram|Facebook|Telegram/);
  assert.match(html, /data-testid="community-social-separation"/);
});

test("Discover restores historical public search and keeps Preview loading explicit", () => {
  const discover = renderCommunity("/community/discover", null, true);
  const communities = renderCommunity("/community/communities", "synthetic-clerk-subject");
  const oldCommunityExperienceProfile = renderCommunity("/community/profile", "synthetic-clerk-subject");

  assert.match(discover, /Discover Satsangs/);
  assert.match(discover, /Search approved public Satsangs/);
  assert.match(discover, /Search when you choose to load approved public Satsangs/);
  assert.match(discover, /Demography/);
  assert.match(discover, /Activity History/);
  assert.match(discover, /Private and unlisted spaces are not searched/);
  assert.doesNotMatch(discover, /Loading approved Satsangs/);
  const css = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-experience.css", "utf8");
  assert.doesNotMatch(css, /community-page-discover.*footer\s*\{\s*display:\s*none/);
  assert.match(communities, /Your Satsangs/);
  assert.match(communities, /Checking application availability/);
  assert.match(communities, /Join or request access using a Satsang ID/);
  assert.doesNotMatch(communities, /Submit for approval/);
  assert.doesNotMatch(communities, /Display name/);
  assert.doesNotMatch(oldCommunityExperienceProfile, /My Satsang profile|My Community Profile/);
  const informationPage = readFileSync("artifacts/debi-sakti/src/components/InformationPage.tsx", "utf8");
  assert.match(informationPage, /if \(path === '\/profile' \|\| path === '\/community\/profile'\) return <UnifiedProfilePage \/>/);
  assert.doesNotMatch(communities + oldCommunityExperienceProfile, /synthetic-clerk-subject/);
});

test("development Community feed disables automatic API queries and shows local preview context", () => {
  const html = renderCommunity("/community", "synthetic-clerk-subject", true);
  const feed = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityPersistentFeed.tsx", "utf8");
  assert.match(html, /Preview-safe mode does not load Satsang data automatically/);
  assert.match(feed, /getListCommunityPostsQueryKey\(postParams\), enabled: !visualOnlyPreview/);
  assert.match(feed, /getListPublicCommunitiesQueryKey\(\), enabled: !visualOnlyPreview/);
  assert.match(feed, /enabled: signedIn && !visualOnlyPreview/);
  assert.match(feed, /reportsQuery = useListCommunityReports/);
});

test("Home feed filters are tied to persisted community follows and memberships", () => {
  const html = renderCommunity("/community", "synthetic-clerk-subject");
  assert.match(html, /data-testid="button-community-feed-scope-all"/);
  assert.match(html, /data-testid="button-community-feed-scope-following"/);
  assert.match(html, /data-testid="button-community-feed-scope-communities"/);
  assert.match(html, /Following/);
  assert.match(html, /My Satsangs/);
  const source = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityPersistentFeed.tsx", "utf8");
  assert.match(source, /myCommunitiesQuery\.data\?\.followed/);
  assert.match(source, /myCommunitiesQuery\.data\?\.memberships/);
  assert.match(source, /myCommunitiesQuery\.data\?\.owned/);
  assert.doesNotMatch(source, /For You/);
});

test("My Social Connections persists owner-scoped links without claiming OAuth access", () => {
  const html = renderCommunity("/community/social-connect", "synthetic-clerk-subject");
  for (const platform of ["WhatsApp", "Facebook", "Instagram", "LinkedIn", "YouTube", "X", "Telegram", "Other"]) {
    assert.match(html, new RegExp(platform.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.match(html, /My Social Connections/);
  assert.match(html, /Personal profile links and your sharing preference—not OAuth connections or direct-publishing permissions/);
  assert.match(html, /data-testid="community-social-connect"/);
  assert.doesNotMatch(html, /Notifications/);
  const source = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunitySocialConnect.tsx", "utf8");
  assert.match(source, /target="_blank" rel="noopener noreferrer"/);
  assert.match(source, /useSaveMyCommunitySocialConnection/);
  assert.match(source, /useUpdateMyCommunitySocialConnection/);
  assert.match(source, /useDeleteMyCommunitySocialConnection/);
  assert.doesNotMatch(html, /Connect your account|Synchronize|automatic cross-post/i);
  assert.doesNotMatch(html, /synthetic-clerk-subject/);
});

test("guest Share / Connect offers public share actions and sign-in for personal links", () => {
  const html = renderCommunity("/community/social-connect");
  assert.match(html, /Sign in with a verified account to save and manage your personal social links/);
  assert.match(html, /href="\/sign-in"/);
  assert.match(html, /data-testid="button-social-more"/);
});

test("Share / Connect uses the authenticated API and avoids external account integrations", () => {
  const source = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunitySocialConnect.tsx", "utf8");
  assert.match(source, /api-client-react/);
  assert.match(source, /useListMyCommunitySocialConnections/);
  assert.doesNotMatch(source, /localStorage|sessionStorage|document\.cookie|oauthToken|accessToken/i);
  const css = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-social-connect.css", "utf8");
  assert.match(css, /\.community-social__layout \{[\s\S]*?grid-template-columns: minmax\(0, 1fr\);/);
  assert.match(css, /@media \(min-width: 901px\)[\s\S]*?grid-template-columns: minmax\(0, 1fr\) minmax\(230px, \.78fr\) minmax\(0, 1fr\)/);
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*?\.community-section-nav \{[\s\S]*?display: grid;[\s\S]*?grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  const routeSource = readFileSync("artifacts/debi-sakti/src/components/InformationPage.tsx", "utf8");
  assert.match(routeSource, /\/community\/social-connect/);
  const experienceCss = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-experience.css", "utf8");
  assert.match(experienceCss, /\.community-experience__layout \{[\s\S]*?flex-direction: column;/);
  assert.match(experienceCss, /@media \(min-width: 961px\)[\s\S]*?grid-template-columns: minmax\(190px, \.72fr\) minmax\(0, 2fr\) minmax\(210px, \.78fr\)/);
});

test("mobile Community keeps the global bottom navigation fixed and reserves safe-area space", () => {
  const css = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-experience.css", "utf8");
  assert.match(css, /@media \(max-width: 720px\)[\s\S]*?\.app-shell--compact:has\(\.community-experience\) > #main-content\s*\{[^}]*order:\s*1/);
  assert.doesNotMatch(css, /\.app-shell--compact:has\(\.community-experience\) > \.bottom-nav\s*\{[^}]*position:\s*static/);
  assert.match(css, /\.app-shell--compact:has\(\.community-experience\)\s*\{[^}]*padding-bottom:\s*var\(--bottom-nav-total\)/);
  assert.match(css, /\.app-shell--compact:has\(\.community-experience\) > \.footer\s*\{[^}]*order:\s*2/);
  assert.match(css, /\.community-experience\s*\{[^}]*padding-bottom:\s*calc\(24px \+ env\(safe-area-inset-bottom\)\)/);
});

test("mobile Community navigation stays readable and tappable with three primary destinations", () => {
  const css = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-experience.css", "utf8");
  assert.match(css, /@media \(max-width: 720px\)[\s\S]*?\.community-section-nav\s*\{[\s\S]*?position:\s*static;[\s\S]*?grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /\.community-section-nav__link\s*\{[\s\S]*?min-height:\s*48px/);
  assert.doesNotMatch(css, /\.community-section-nav\s*\{[^}]*position:\s*fixed/);
  const profileCss = readFileSync("artifacts/debi-sakti/src/components/community-hub/community-profile-preview.css", "utf8");
  assert.match(profileCss, /@media \(max-width: 520px\)[\s\S]*?\.community-profile-preview__sections\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(profileCss, /@media \(max-width: 420px\)[\s\S]*?\.community-profile-preview__social-list\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/);
});

test("Discover keeps its public search and post actions use the existing safe share mechanisms", () => {
  const topNavigation = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityTopNavigation.tsx", "utf8");
  assert.doesNotMatch(topNavigation, /community-header-search|Search public Satsangs|setLocation\(.*discover/);
  const panel = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityPersistentPanel.tsx", "utf8");
  assert.match(panel, /data-testid="input-community-public-search"/);
  assert.match(panel, /data-testid="button-community-public-search"/);
  assert.match(panel, /readCommunitySearchFromUrl\(locationSearch\)/);
  const feed = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityPersistentFeed.tsx", "utf8");
  const shareActions = readFileSync("artifacts/debi-sakti/src/components/community-hub/SocialBridgeActions.tsx", "utf8");
  assert.match(feed, /communityPostPermalink\(window\.location\.origin, post\.id\)/);
  assert.match(feed, /button-copy-link-community-post-/);
  assert.match(feed, /button-download-community-post-/);
  assert.match(feed, /compactChooser/);
  assert.equal((feed.match(/data-testid=\{`button-react-community-post-/g) ?? []).length, 1);
  assert.equal((feed.match(/data-testid=\{`button-comments-community-post-/g) ?? []).length, 1);
  assert.equal((feed.match(/data-testid=\{`button-share-community-post-/g) ?? []).length, 1);
  assert.match(shareActions, /navigator\.share/);
  assert.match(shareActions, /buildSocialShareUrls/);
  assert.match(feed, /commentsOpen \? "Hide comments" : "Open comments"/);
  assert.doesNotMatch(shareActions, /fetch\s*\(|api-client-react.*share/i);
});

test("Satsang post actions are ordered, omit Save, and watermark exported media", () => {
  const feed = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityPersistentFeed.tsx", "utf8");
  const actionStack = feed.match(/<div className="community-feed-live__action-stack"[\s\S]*?<\/div>/)?.[0] ?? "";
  const actionIds = [
    "button-download-community-post-",
    "button-react-community-post-",
    "button-share-community-post-",
    "button-comments-community-post-",
    "button-copy-link-community-post-",
  ];

  assert.ok(actionStack, "live posts should render the icon-only action group");
  const positions = actionIds.map(id => actionStack.indexOf(id));
  assert.ok(positions.every(position => position >= 0), "all five agreed post actions should be present");
  assert.deepEqual(positions, [...positions].sort((left, right) => left - right), "actions should keep the agreed order");
  assert.doesNotMatch(actionStack, /Bookmark|Save post/i);
  assert.match(feed, /getDownloadableCommunityMedia\(post\.externalUrl\)/);
  assert.match(feed, /disabled=\{!downloadableMedia\}/);
  assert.match(feed, /downloadableMedia \? \(\) => void downloadPostMedia\(\) : undefined/);
  assert.match(feed, /fetchAndWatermarkCommunityMedia\(downloadableMedia\.url, downloadableMedia\.filename\)/);
  assert.match(feed, /DOWNLOADABLE_COMMUNITY_MEDIA_EXTENSIONS = new Set\(\["jpg", "jpeg", "png", "webp", "gif", "avif", "mp4", "webm", "mov", "m4v"\]\)/);
  assert.match(feed, /mediaUrl=\{downloadableMedia\?\.url\}/);
  const watermark = readFileSync("artifacts/debi-sakti/src/components/community-hub/satsang-media-watermark.ts", "utf8");
  assert.match(watermark, /fetch\(url,\s*\{\s*mode: "cors",\s*credentials: "same-origin",\s*referrerPolicy: "no-referrer"/);
  assert.match(watermark, /brand\/debi-sakti-monogram\.png/);
  assert.match(watermark, /createImageBitmap\(source\)/);
  assert.match(watermark, /canvas\.captureStream\(30\)/);
  assert.match(watermark, /videoStream\.addTrack\(audioTrack\)/);
  assert.match(watermark, /brandedFilename\(filename, "webm"\)/);
  assert.match(watermark, /Animated GIF export is not supported/);
  const socialActions = readFileSync("artifacts/debi-sakti/src/components/community-hub/SocialBridgeActions.tsx", "utf8");
  assert.match(socialActions, /createWatermarkedCommunityMedia\(mediaFile, mediaFile\.name\)/);
  assert.match(socialActions, /files: \[brandedMediaFile\]/);
  assert.match(socialActions, /disabled=\{!brandedMediaFile\}/);
});

test("Community markup omits internal branding and Foundation copy while keeping familiar social labels honest", () => {
  for (const path of ["/community", "/community/discover", "/community/communities", "/community/profile", "/community/social-connect"]) {
    const guestMarkup = renderCommunity(path);
    const signedInMarkup = renderCommunity(path, "synthetic-clerk-subject");
    for (const html of [guestMarkup, signedInMarkup]) {
      assert.doesNotMatch(html, /Vikshu Foundation|<img[^>]*(?:logo|monogram)|debi-sakti-community-official/i);
    }
  }
  const guest = renderCommunity("/community");
  const topNavigation = renderToStaticMarkup(
    <Router ssrPath="/community">
      <CommunityTopNavigation />
    </Router>,
  );
  assert.doesNotMatch(topNavigation, /placeholder="Search Satsangs"|community-header-search/);
  assert.match(topNavigation, /data-testid="button-community-create-post"/);
  assert.doesNotMatch(guest, /href="\/sign-in"|Sign in to post/);
  assert.doesNotMatch(guest, /id="community-feed-composer"/);
  assert.doesNotMatch(guest, /What’s on your mind\?|Sign in and join an approved Satsang to write a post|Posts are visible only to people permitted|Following a Satsang does not grant member posting access/);
  assert.doesNotMatch(guest, /input-community-post-body/);
  const signedIn = renderCommunity("/community", "synthetic-clerk-subject");
  assert.doesNotMatch(signedIn, /What’s on your mind\?|Posts are visible only to people permitted|Join an approved Satsang before posting/);
  assert.doesNotMatch(signedIn, /id="community-feed-composer"/);
  const feedSource = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityPersistentFeed.tsx", "utf8");
  const topNavigationSource = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityTopNavigation.tsx", "utf8");
  assert.match(topNavigationSource, /requestCommunityPostComposer\(open\)/);
  assert.match(feedSource, /addEventListener\(COMMUNITY_POST_COMPOSER_EVENT/);
  assert.match(feedSource, /focusTarget\?\.focus/);
  assert.match(feedSource, /<Dialog\s+open=\{composerOpen\}/);
  assert.match(feedSource, /community-feed-composer-dialog/);
  assert.match(feedSource, /onOpenChange=\{open =>/);
  assert.match(feedSource, /onCloseAutoFocus=\{event =>/);
  assert.match(feedSource, /Sign in to post/);
  assert.match(feedSource, /Choose from photos or files/);
  assert.match(feedSource, /Local preview only — selected photos are not sent to the API or included in published posts/);
  assert.match(feedSource, /accept="image\/\*"/);
  assert.match(feedSource, /createPost\.mutate\(\{\s*communityId:\s*values\.communityId,\s*data:\s*\{\s*body:\s*text,\s*externalUrl\s*\}/);
  assert.match(feedSource, /\? "Liked" : "Like"/);
  assert.match(feedSource, />\s*Share/);
  assert.match(feedSource, /commentsOpen \? "Hide comments" : "Comment"/);
  assert.match(feedSource, /Photo upload is not part of this stage|Local preview only/);
  const unifiedProfile = readFileSync("artifacts/debi-sakti/src/components/UnifiedProfilePage.tsx", "utf8");
  assert.match(unifiedProfile, /Share \/ Connect/);
  assert.match(unifiedProfile, /links are not saved or connected/);
});
