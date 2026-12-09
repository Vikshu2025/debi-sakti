import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import UserDashboardPage from './UserDashboardPage';

const render = () => renderToStaticMarkup(createElement(UserDashboardPage));

test("Dashboard shows the requested five sections without inventing personal records", () => {
  const dashboard = render();
  assert.match(dashboard, /data-testid="user-dashboard"/);
  assert.match(dashboard, /aria-label="My Dashboard"/);
  assert.match(dashboard, /<h1>My Dashboard<\/h1>/);
  for (const title of ['Notifications', 'Connections', 'Contents', 'Activity', 'Demography']) {
    assert.match(dashboard, new RegExp(`<h2>${title}<\\/h2>`), `Dashboard should include ${title}`);
  }
  assert.equal((dashboard.match(/data-testid="dashboard-tile"/g) ?? []).length, 5);
  const connectionsTile = dashboard.match(/<article[^>]*data-dashboard-section="connections"[\s\S]*?<\/article>/)?.[0] ?? '';
  assert.ok(connectionsTile, 'Connections content should be inside the Connections tile');
  assert.match(connectionsTile, /class="user-dashboard__tile-title-row"[\s\S]*<h2>Connections<\/h2>/);
  assert.doesNotMatch(connectionsTile, /YOUR CONNECTIONS|Your Connections/);
  assert.match(connectionsTile, /data-testid="connection-search-panel"/);
  assert.match(connectionsTile, /aria-label="Search people and connections"/);
  assert.match(connectionsTile, /id="dashboard-connection-search" type="search" placeholder="Search names" disabled/);
  assert.match(connectionsTile, /<button type="button" disabled="" aria-label="Search connections"/);
  assert.match(connectionsTile, /People and connection search isn’t available yet/);
  assert.match(connectionsTile, /Connection lists and counts are not available yet/);
  for (const label of ['More than Friends', 'Friends', 'Pending Friend Requests']) {
    assert.match(connectionsTile, new RegExp(`<h4>${label}<\\/h4>`));
  }
  assert.equal((connectionsTile.match(/count unavailable/g) ?? []).length, 3);
  const contentTile = dashboard.match(/<article[^>]*data-dashboard-section="contents"[\s\S]*?<\/article>/)?.[0] ?? '';
  assert.ok(contentTile, 'Content categories should be inside the Contents tile');
  assert.match(contentTile, /class="user-dashboard__tile-title-row"[\s\S]*<h2>Contents<\/h2>/);
  assert.doesNotMatch(contentTile, /YOUR CONTENTS|Your Contents/);
  assert.match(contentTile, /data-testid="content-search-panel"/);
  assert.match(contentTile, /aria-label="Search content"/);
  assert.match(contentTile, /id="dashboard-content-search" type="search" placeholder="Search content" disabled/);
  assert.match(contentTile, /aria-label="Search content"/);
  assert.match(contentTile, /Content search isn’t available yet/);
  for (const title of ['Published', 'Unpublished', 'Saved Contents']) {
    assert.match(contentTile, new RegExp(`<h4>${title}<\\/h4>`));
  }
  assert.equal((contentTile.match(/count unavailable/g) ?? []).length, 3);
  assert.match(dashboard, /A live notification inbox isn&#x27;t available yet/);
  assert.match(dashboard, /Connection lists and counts are not available yet/);
  assert.match(dashboard, /Published, unpublished and saved-content counts are not available yet/);
  assert.match(dashboard, /no activity is inferred or shown as a record/);
  assert.match(dashboard, /Demographic information is not collected or displayed/);
  assert.doesNotMatch(dashboard, /user-dashboard-cover-user|dashboard-profile-photo-picker|img-dashboard-profile-photo-preview|Choose a photo to preview/);

  const dashboardCss = readFileSync('artifacts/debi-sakti/src/components/user-dashboard.css', 'utf8');
  assert.match(dashboardCss, /\.user-dashboard\s*\{\s*min-height:\s*100dvh/);
  assert.match(dashboardCss, /\.user-dashboard__tiles\s*\{\s*display:\s*grid/);
  assert.match(dashboardCss, /@media \(max-width: 360px\)[\s\S]*?grid-template-columns: 1fr/);

  const infoSource = readFileSync('artifacts/debi-sakti/src/components/InformationPage.tsx', 'utf8');
  const navigationSource = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunitySectionNavigation.tsx', 'utf8');
  const appSource = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  const bottomNavigationCss = readFileSync('artifacts/debi-sakti/src/components/bottom-navigation.css', 'utf8');
  assert.match(infoSource, /path === '\/dashboard'\) return <UserDashboardPage \/>/);
  assert.match(navigationSource, /href: "\/dashboard", label: "Dashboard"/);
  assert.match(appSource, /const isDashboardPage = currentPath === '\/dashboard'/);
  assert.match(appSource, /hasSatsangHeader && <CommunityTopNavigation \/>/);
  assert.match(appSource, /isLandingPage \|\| isCommunityPage \|\| isDashboardPage \? 'Profile and account navigation'/);
  assert.match(appSource, /!isLandingPage && !isCommunityPage && !isDashboardPage && <Link className="nav-ai-sevak" href="\/ai-sevak"/);
  assert.match(appSource, /\{!isCommunityPage && \(\s*<Link\s+href="\/ai-sevak"/);
  assert.doesNotMatch(bottomNavigationCss, /\.app-shell--dashboard > \.bottom-nav\s*\{\s*display:\s*none;\s*\}/);
  assert.match(bottomNavigationCss, /\.bottom-nav\s*\{[^}]*position:\s*fixed/);
});
