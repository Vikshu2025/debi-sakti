import './user-dashboard.css';
import { Activity, BarChart3, Bell, Files, Search, UsersRound } from 'lucide-react';

const connectionSections = [
  {
    title: 'More than Friends',
    description: 'This relationship category is not available yet.',
  },
  {
    title: 'Friends',
    description: 'Friend connections are not available yet.',
  },
  {
    title: 'Pending Friend Requests',
    description: 'Friend requests are not available yet.',
  },
];

const contentSections = [
  {
    title: 'Published',
    description: 'Published content counts are not available yet.',
  },
  {
    title: 'Unpublished',
    description: 'Unpublished content is not tracked by the current Satsang features.',
  },
  {
    title: 'Saved Contents',
    description: 'A saved-content collection is not available yet.',
  },
];

type DashboardSearchPanelConfig = {
  id: string;
  label: string;
  placeholder: string;
  status: string;
  testId: string;
  buttonLabel: string;
};

const dashboardTiles = [
  {
    title: 'Notifications',
    Icon: Bell,
    description: "A live notification inbox isn't available yet.",
  },
  {
    title: 'Connections',
    Icon: UsersRound,
    description: 'Connection lists and counts are not available yet.',
    searchPanel: {
      id: 'dashboard-connection-search',
      label: 'Search people and connections',
      placeholder: 'Search names',
      status: 'People and connection search isn’t available yet.',
      testId: 'connection-search-panel',
      buttonLabel: 'Search connections',
    },
    sections: connectionSections,
  },
  {
    title: 'Contents',
    Icon: Files,
    description: 'Published, unpublished and saved-content counts are not available yet.',
    searchPanel: {
      id: 'dashboard-content-search',
      label: 'Search content',
      placeholder: 'Search content',
      status: 'Content search isn’t available yet.',
      testId: 'content-search-panel',
      buttonLabel: 'Search content',
    },
    sections: contentSections,
  },
  {
    title: 'Activity',
    Icon: Activity,
    description: 'Activity history is not available yet; no activity is inferred or shown as a record.',
  },
  {
    title: 'Demography',
    Icon: BarChart3,
    description: 'Demographic information is not collected or displayed on this page.',
  },
];

function DashboardTileDetails({
  description,
  sections,
}: {
  description: string;
  sections: typeof connectionSections;
}) {
  return (
    <div className="user-dashboard__tile-details">
      <p className="user-dashboard__tile-details-description">{description}</p>
      <div className="user-dashboard__tile-detail-list">
        {sections.map(section => (
          <section className="user-dashboard__tile-detail" key={section.title}>
            <div>
              <h4>{section.title}</h4>
              <p>{section.description}</p>
            </div>
            <span aria-label={`${section.title} count unavailable`}>—</span>
          </section>
        ))}
      </div>
    </div>
  );
}

function DashboardSearchPanel({ config }: { config: DashboardSearchPanelConfig }) {
  return (
    <section className="user-dashboard__tile-search" aria-label={config.label} data-testid={config.testId}>
      <label htmlFor={config.id}>{config.label}</label>
      <div className="user-dashboard__tile-search-control">
        <input
          id={config.id}
          type="search"
          placeholder={config.placeholder}
          disabled
          aria-describedby={`${config.id}-status`}
        />
        <button type="button" disabled aria-label={config.buttonLabel}>
          <Search size={17} aria-hidden="true" />
        </button>
      </div>
      <p id={`${config.id}-status`}>{config.status}</p>
    </section>
  );
}

export default function UserDashboardPage() {
  return (
    <main className="user-dashboard" aria-label="My Dashboard" data-testid="user-dashboard">
      <div className="user-dashboard__content">
        <header className="user-dashboard__header">
          <p className="user-dashboard__eyebrow">YOUR SPACE</p>
          <h1>My Dashboard</h1>
        </header>
        <section className="user-dashboard__tiles" aria-label="Dashboard sections">
          {dashboardTiles.map(({ title, Icon, description, sections, searchPanel }) => (
            <article
              className="user-dashboard__tile"
              key={title}
              data-testid="dashboard-tile"
              data-dashboard-section={title.toLowerCase()}
            >
              <div className={sections ? 'user-dashboard__tile-title-row' : undefined}>
                <span className="user-dashboard__tile-icon" aria-hidden="true">
                  <Icon size={21} strokeWidth={1.8} />
                </span>
                <h2>{title}</h2>
              </div>
              {searchPanel && <DashboardSearchPanel config={searchPanel} />}
              {sections ? (
                <DashboardTileDetails
                  description={description}
                  sections={sections}
                />
              ) : (
                <p>{description}</p>
              )}
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
