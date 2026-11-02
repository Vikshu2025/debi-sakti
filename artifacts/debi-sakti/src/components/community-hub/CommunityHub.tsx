import { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight, Check, CircleHelp, ExternalLink, Flag, Heart, ImagePlus, Link2, MessageCircle,
  MoreHorizontal, Plus, Share2, Shield, Sparkles, Users, X,
} from 'lucide-react';
import './community-hub.css';

export type SocialPlatform = 'Instagram' | 'YouTube' | 'Facebook';
export type CommunitySocialLink = { platform: SocialPlatform; url: string };
export type CommunityComment = { id: string; author: string; initials: string; text: string };
export type CommunityPost = {
  id: string;
  groupId?: string;
  author: string;
  initials: string;
  authorPhoto?: string;
  time: string;
  text?: string;
  imagePreview?: string;
  externalUrl?: string;
  comments: CommunityComment[];
  likeCount: number;
  liked: boolean;
  sample: boolean;
};
export type CommunityCategory = 'deity' | 'temple' | 'festival' | 'interest';
export type CommunityGroup = {
  id: string;
  name: string;
  category: CommunityCategory;
  description: string;
  guidelines: string[];
  followers: number;
  followed: boolean;
};

type CommunityTab = 'home' | 'feed' | 'discover' | 'mine' | 'community' | 'profile';
type ComposerMode = 'text' | 'photo' | 'link';

const defaultCommunityGuidelines = [
  'Treat devotees and differing regional traditions respectfully.',
  'Keep contributions relevant to the community topic.',
  'Share only text, links, and images you have permission to post.',
  'Do not post private contact details or harass other members.',
];

const initialGroups: CommunityGroup[] = [
  { id: 'maa-kali', name: 'Maa Kali · Devotional reflections', category: 'deity', description: 'A respectful space for sharing readings, personal reflections and regional traditions connected with Maa Kali.', guidelines: defaultCommunityGuidelines, followers: 284, followed: true },
  { id: 'kalighat', name: 'Kalighat and Kolkata traditions', category: 'temple', description: 'Stories and thoughtful notes about sacred places and living traditions around Kolkata.', guidelines: defaultCommunityGuidelines, followers: 176, followed: false },
  { id: 'durga-puja', name: 'Durga Puja · Across Bengal', category: 'festival', description: 'Seasonal preparation, family memories and cultural perspectives from many regions.', guidelines: defaultCommunityGuidelines, followers: 412, followed: true },
  { id: 'sanskrit-reading', name: 'Texts, songs and study', category: 'interest', description: 'Share source-aware readings, translations and questions for shared learning.', guidelines: defaultCommunityGuidelines, followers: 93, followed: false },
  { id: 'tara', name: 'Maa Tara traditions', category: 'deity', description: 'A gentle gathering for learning about Maa Tara across devotional accounts and practices.', guidelines: defaultCommunityGuidelines, followers: 138, followed: false },
  { id: 'navaratri', name: 'Navaratri gatherings', category: 'festival', description: 'Notes on observances, music and community gatherings during Navaratri.', guidelines: defaultCommunityGuidelines, followers: 327, followed: false },
];

const seedPosts: CommunityPost[] = [
  {
    id: 'sample-1', groupId: 'maa-kali', author: 'Ananya Sen', initials: 'AS', time: 'A sample post · 2 hours ago',
    text: 'A quiet moment before the evening lamp. I have been reading different regional accounts of Maa Kali this week, and it is striking how devotion can hold many voices with care.',
    comments: [
      { id: 'c1', author: 'Ritwik Dey', initials: 'RD', text: 'Thank you for sharing this reflection. The regional accounts are meaningful to read side by side.' },
      { id: 'c2', author: 'Madhuri Pal', initials: 'MP', text: 'A beautiful reminder to make room for different experiences.' },
    ],
    likeCount: 18, liked: false, sample: true,
  },
  {
    id: 'sample-2', groupId: 'durga-puja', author: 'Sourav Mukherjee', initials: 'SM', time: 'A sample post · yesterday',
    text: 'Our family is collecting songs remembered by elders for the coming festival season. If you know a source or a local variation, a reading suggestion would be welcome.',
    externalUrl: 'https://www.example.org/illustrative-reading',
    comments: [{ id: 'c3', author: 'Ishita Roy', initials: 'IR', text: 'I have been exploring oral history collections at the local library.' }],
    likeCount: 9, liked: false, sample: true,
  },
  {
    id: 'sample-3', groupId: 'sanskrit-reading', author: 'Ishita Roy', initials: 'IR', time: 'A sample post · 3 days ago',
    text: 'Sharing a thought from this week’s reading circle: asking where a story comes from can deepen our appreciation without diminishing anyone’s devotion.',
    comments: [], likeCount: 24, liked: false, sample: true,
  },
];

const platformHosts: Record<SocialPlatform, string[]> = {
  Instagram: ['instagram.com', 'www.instagram.com'],
  YouTube: ['youtube.com', 'www.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'],
  Facebook: ['facebook.com', 'www.facebook.com', 'm.facebook.com'],
};

export function checkedExternalUrl(raw: string, platform?: SocialPlatform): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) return null;
    if (platform && !platformHosts[platform].includes(url.hostname.toLowerCase())) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function platformIcon(platform: SocialPlatform) {
  if (platform === 'Instagram') return <span aria-hidden="true" className="community-hub__social-mark">IG</span>;
  if (platform === 'YouTube') return <span aria-hidden="true" className="community-hub__social-mark">YT</span>;
  return <span aria-hidden="true" className="community-hub__social-mark">f</span>;
}

function categoryName(category: CommunityCategory) {
  return category === 'deity' ? 'Deity' : category === 'temple' ? 'Temple' : category === 'festival' ? 'Festival' : 'Interest';
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : (parts[0]?.slice(0, 2) || 'YP').toUpperCase();
}

export default function CommunityHub() {
  const [tab, setTab] = useState<CommunityTab>('home');
  const [posts, setPosts] = useState<CommunityPost[]>(seedPosts);
  const [groups, setGroups] = useState<CommunityGroup[]>(initialGroups);
  const [socialLinks, setSocialLinks] = useState<CommunitySocialLink[]>([]);
  const [socialPlatform, setSocialPlatform] = useState<SocialPlatform>('Instagram');
  const [socialUrl, setSocialUrl] = useState('');
  const [socialError, setSocialError] = useState('');
  const [notice, setNotice] = useState('');
  const [composerMode, setComposerMode] = useState<ComposerMode>('text');
  const [postText, setPostText] = useState('');
  const [postUrl, setPostUrl] = useState('');
  const [postUrlError, setPostUrlError] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openComments, setOpenComments] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | CommunityCategory>('all');
  const [search, setSearch] = useState('');
  const [activeDiscussion, setActiveDiscussion] = useState<string | null>(null);
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null);
  const [profileName, setProfileName] = useState('Your session profile');
  const [profileBio, setProfileBio] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [editingCommunity, setEditingCommunity] = useState(false);
  const [communityDescriptionDraft, setCommunityDescriptionDraft] = useState('');
  const [communityGuidelinesDraft, setCommunityGuidelinesDraft] = useState('');
  const [blockedAuthors, setBlockedAuthors] = useState<string[]>([]);
  const [reports, setReports] = useState<string[]>([]);
  const [reviewedPosts, setReviewedPosts] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profilePhotoInputRef = useRef<HTMLInputElement>(null);

  const selectedCommunity = groups.find(group => group.id === selectedCommunityId);
  const communityMembers = selectedCommunity
    ? [...new Set(posts
      .filter(post => post.groupId === selectedCommunity.id)
      .flatMap(post => [post.author, ...post.comments.map(comment => comment.author)])
      .filter(author => !blockedAuthors.includes(author)))]
    : [];
  const communityReports = selectedCommunity
    ? posts.filter(post => post.groupId === selectedCommunity.id && reports.includes(post.id))
    : [];

  const visiblePosts = useMemo(
    () => posts.filter(post => !blockedAuthors.includes(post.author)
      && (!activeDiscussion || post.groupId === activeDiscussion)),
    [posts, blockedAuthors, activeDiscussion],
  );
  const visibleGroups = useMemo(() => groups.filter(group =>
    (tab !== 'mine' || group.followed)
    && (categoryFilter === 'all' || group.category === categoryFilter)
    && `${group.name} ${group.description}`.toLowerCase().includes(search.trim().toLowerCase()),
  ), [groups, tab, categoryFilter, search]);

  const addSocialLink = () => {
    const url = checkedExternalUrl(socialUrl, socialPlatform);
    if (!url) {
      setSocialError(`Enter a valid HTTPS ${socialPlatform} page URL. This adds a plain link only; it does not connect an account.`);
      return;
    }
    setSocialLinks(current => [...current.filter(link => link.platform !== socialPlatform), { platform: socialPlatform, url }]);
    setSocialUrl('');
    setSocialError('');
    setNotice(`${socialPlatform} link added to this session profile. No account was connected.`);
  };

  const removeSocialLink = (platform: SocialPlatform) => {
    setSocialLinks(current => current.filter(link => link.platform !== platform));
    setNotice(`${platform} link removed from this session profile.`);
  };

  const selectPhoto = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      setNotice(file.size > 5 * 1024 * 1024
        ? 'Choose an image smaller than 5 MB for this local preview.'
        : 'Choose an image file to preview locally.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImagePreview(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => setNotice('This image could not be previewed in the current session.');
    reader.readAsDataURL(file);
  };

  const selectProfilePhoto = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      setNotice(file.size > 5 * 1024 * 1024
        ? 'Choose a profile image smaller than 5 MB for this local preview.'
        : 'Choose an image file to preview locally.');
      if (profilePhotoInputRef.current) profilePhotoInputRef.current.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setProfilePhoto(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => setNotice('This profile image could not be previewed in the current session.');
    reader.readAsDataURL(file);
  };

  const saveCommunityDetails = () => {
    if (!selectedCommunity) return;
    if (!communityDescriptionDraft.trim()) {
      setNotice('Add a short description before saving this session preview.');
      return;
    }
    const guidelines = communityGuidelinesDraft
      .split('\n')
      .map(item => item.trim())
      .filter(Boolean)
      .slice(0, 8);
    setGroups(current => current.map(group => group.id === selectedCommunity.id
      ? { ...group, description: communityDescriptionDraft.trim(), guidelines }
      : group));
    setEditingCommunity(false);
    setNotice('Community details changed in this session preview only. No moderator authorization or shared update exists.');
  };

  const publishPost = () => {
    const text = postText.trim();
    let externalUrl: string | undefined;
    if (composerMode === 'link') {
      const validUrl = checkedExternalUrl(postUrl);
      if (!validUrl) {
        setPostUrlError('Enter a complete HTTPS link. Only a plain link is added; nothing is imported or cross-posted.');
        return;
      }
      externalUrl = validUrl;
    }
    if (!text && !imagePreview && !externalUrl) {
      setNotice('Add a reflection, local photo preview or link before creating a session-only sample post.');
      return;
    }
    const newPost: CommunityPost = {
      id: `session-${Date.now()}`,
      ...(activeDiscussion ? { groupId: activeDiscussion } : {}),
      author: profileName.trim() || 'Your session profile',
      initials: initialsFor(profileName),
      ...(profilePhoto ? { authorPhoto: profilePhoto } : {}),
      time: 'Just now · session-only demo',
      ...(text ? { text } : {}),
      ...(imagePreview ? { imagePreview } : {}),
      ...(externalUrl ? { externalUrl } : {}),
      comments: [],
      likeCount: 0,
      liked: false,
      sample: false,
    };
    setPosts(current => [newPost, ...current]);
    setPostText('');
    setPostUrl('');
    setPostUrlError('');
    setImagePreview('');
    setComposerMode('text');
    setTab('feed');
    setNotice('Your post is visible only in this session. It has not been uploaded or shared.');
  };

  const toggleLike = (postId: string) => setPosts(current => current.map(post => post.id === postId
    ? { ...post, liked: !post.liked, likeCount: post.likeCount + (post.liked ? -1 : 1) }
    : post));

  const addComment = (postId: string) => {
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;
    setPosts(current => current.map(post => post.id === postId
       ? { ...post, comments: [...post.comments, { id: `comment-${Date.now()}`, author: profileName.trim() || 'Your session profile', initials: initialsFor(profileName), text }] }
      : post));
    setCommentDrafts(current => ({ ...current, [postId]: '' }));
    setOpenComments(current => current.includes(postId) ? current : [...current, postId]);
    setNotice('Comment added to this session-only demo.');
  };

  const sharePost = async (post: CommunityPost) => {
    const text = post.text || post.externalUrl || 'A devotional community reflection';
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Community reflection · DEBI SAKTI',
          text,
          url: post.externalUrl || window.location.href,
        });
        setNotice('Share sheet opened by your choice. This page does not auto-post or cross-post.');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setNotice('Sample post text copied on this device. It was not published elsewhere.');
      } else {
        setNotice('Sharing is unavailable in this browser. No post was sent or published.');
      }
    } catch {
      setNotice('Sharing was cancelled or unavailable. No post was sent or published.');
    }
  };

  const openCommunity = (group: CommunityGroup) => {
    setSelectedCommunityId(group.id);
    setActiveDiscussion(null);
    setEditingCommunity(false);
    setTab('community');
  };

  const openDiscussion = (group: CommunityGroup) => {
    setSelectedCommunityId(group.id);
    setActiveDiscussion(group.id);
    setTab('feed');
  };

  const returnToHub = () => {
    setActiveDiscussion(null);
    setSelectedCommunityId(null);
    setEditingCommunity(false);
    setTab('home');
  };

  const beginCommunityEdit = () => {
    if (!selectedCommunity) return;
    setCommunityDescriptionDraft(selectedCommunity.description);
    setCommunityGuidelinesDraft(selectedCommunity.guidelines.join('\n'));
    setEditingCommunity(true);
  };

  const openSelectedCommunityFeed = () => {
    if (selectedCommunity) openDiscussion(selectedCommunity);
  };

  const toggleFollow = (id: string) => {
    setGroups(current => current.map(group => group.id === id ? { ...group, followed: !group.followed } : group));
    const target = groups.find(group => group.id === id);
    setNotice(`${target?.followed ? 'Left' : 'Joined'} the community in this session preview only.`);
  };

  const reportPost = (post: CommunityPost) => {
    setReports(current => current.includes(post.id) ? current : [...current, post.id]);
    setNotice(`Demo-only report recorded for “${post.author}”. No moderator has been contacted; this is not a live reporting system.`);
  };

  const blockAuthor = (author: string) => {
    setBlockedAuthors(current => current.includes(author) ? current : [...current, author]);
    setNotice(`${author} is hidden in this session demo only. No account block has been applied.`);
  };

  const markReviewed = (post: CommunityPost) => {
    setReviewedPosts(current => current.includes(post.id) ? current : [...current, post.id]);
    setNotice(`Demo-only review marker shown for “${post.author}”. This does not indicate moderator authorization or a real moderation action.`);
  };

  const clearDemoReport = (postId: string) => {
    setReports(current => current.filter(id => id !== postId));
    setNotice('Demo report removed from this session preview only.');
  };

  return (
    <section className="community-hub" aria-labelledby="community-hub-title">
      <header className="community-hub__banner" aria-label="Community banner">
        <h1 id="community-hub-title" className="community-hub__banner-heading">Community</h1>
        <img
          src="/visuals/community-banner-user.jpg"
          alt="User-supplied Community banner artwork."
          width={2096}
          height={1184}
          fetchPriority="high"
        />
      </header>
      <div className="community-hub__wrap">
        <header className="community-hub__intro community-hub__intro--notice-only">
          <aside className="community-hub__prototype" aria-label="Prototype data notice">
            <strong>Interactive prototype</strong>
            All profiles, posts, groups and counts are illustrative. Changes stay in this browser session and reset on refresh or navigation.
          </aside>
        </header>

        <nav className="community-hub__nav" aria-label="Community sections">
          <button type="button" aria-pressed={tab === 'discover'} className="community-hub__tab" onClick={() => { setActiveDiscussion(null); setSelectedCommunityId(null); setTab('discover'); }}>Discover Communities</button>
          <button type="button" aria-pressed={tab === 'mine'} className="community-hub__tab" onClick={() => { setActiveDiscussion(null); setSelectedCommunityId(null); setTab('mine'); }}>My Communities</button>
          <button type="button" aria-pressed={tab === 'feed' && !activeDiscussion} className="community-hub__tab" onClick={() => { setActiveDiscussion(null); setSelectedCommunityId(null); setTab('feed'); }}>Community Feed</button>
          <button type="button" aria-pressed={tab === 'profile'} className="community-hub__tab" onClick={() => setTab('profile')}>My Profile</button>
        </nav>

        {notice && <div className="community-hub__notice" role="status" aria-live="polite">
          <span>{notice}</span>
          <button type="button" className="community-hub__quiet-button" aria-label="Dismiss notice" onClick={() => setNotice('')}><X size={15} /></button>
        </div>}

        {tab === 'home' ? (
          <section className="community-hub__landing" aria-labelledby="community-landing-title">
            <div className="community-hub__landing-heading">
              <span className="community-hub__eyebrow">Community</span>
              <h2 id="community-landing-title">Find your place to connect</h2>
              <p className="community-hub__muted">Explore devotional communities, revisit communities you follow, or read the community feed.</p>
            </div>
            <div className="community-hub__landing-grid">
              <button type="button" className="community-hub__landing-card" onClick={() => setTab('discover')}>
                <span className="community-hub__landing-icon"><Users size={20} /></span>
                <span><strong>Discover Communities</strong><small>Explore illustrative communities by deity, temple, festival, or interest.</small></span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </button>
              <button type="button" className="community-hub__landing-card" onClick={() => setTab('mine')}>
                <span className="community-hub__landing-icon"><Check size={20} /></span>
                <span><strong>My Communities</strong><small>Review communities followed in this browser session.</small></span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </button>
              <button type="button" className="community-hub__landing-card" onClick={() => { setActiveDiscussion(null); setTab('feed'); }}>
                <span className="community-hub__landing-icon"><MessageCircle size={20} /></span>
                <span><strong>Community Feed</strong><small>Read the illustrative sample stream and its session-only controls.</small></span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </button>
            </div>
          </section>
        ) : tab === 'profile' ? (
          <section className="community-hub__profile-page community-hub__panel" aria-labelledby="community-profile-page-title">
            <div className="community-hub__profile-page-head">
              <span className="community-hub__eyebrow">Member identity · session preview</span>
              <h2 id="community-profile-page-title">My Community Profile</h2>
              <p className="community-hub__muted">This profile is local to this browser session. It is not authenticated, saved to an account, or visible to other people.</p>
            </div>
            <div className="community-hub__profile-editor">
              <div className="community-hub__profile-photo-block">
                  <div className="community-hub__avatar community-hub__avatar--profile" role="img" aria-label={profilePhoto ? `${profileName} profile photo preview` : `Profile initials ${initialsFor(profileName)}`}>
                  {profilePhoto ? <img src={profilePhoto} alt="" /> : initialsFor(profileName)}
                </div>
                <input ref={profilePhotoInputRef} type="file" accept="image/*" aria-label="Choose profile photo for local preview" hidden onChange={event => selectProfilePhoto(event.target.files?.[0])} />
                <button type="button" className="community-hub__button community-hub__button--small" onClick={() => profilePhotoInputRef.current?.click()}>Choose photo</button>
                {profilePhoto && <button type="button" className="community-hub__quiet-button" onClick={() => { setProfilePhoto(''); if (profilePhotoInputRef.current) profilePhotoInputRef.current.value = ''; }}>Remove photo</button>}
                <span className="community-hub__muted">Image preview only · max 5 MB</span>
              </div>
              <div className="community-hub__profile-fields">
                <label className="community-hub__field-label" htmlFor="community-profile-name">Display name</label>
                <input id="community-profile-name" className="community-hub__field" value={profileName} onChange={event => setProfileName(event.target.value.slice(0, 60))} maxLength={60} />
                <label className="community-hub__field-label" htmlFor="community-profile-bio">Short bio</label>
                <textarea id="community-profile-bio" className="community-hub__field community-hub__bio-field" value={profileBio} onChange={event => setProfileBio(event.target.value.slice(0, 240))} maxLength={240} placeholder="A short introduction (optional)" />
                <span className="community-hub__muted">{profileBio.length}/240 characters · session only</span>
              </div>
            </div>
            <div className="community-hub__profile-social">
              <div>
                <span className="community-hub__eyebrow">Optional external links</span>
                <h3>Social pages</h3>
                <p className="community-hub__muted">These are plain links only. No account connection, import, or cross-posting.</p>
              </div>
              <div className="community-hub__social-list" aria-label="Profile social links">
                {socialLinks.map(link => <div className="community-hub__social-link" key={link.platform}>
                  <a href={link.url} target="_blank" rel="noopener noreferrer"><span>{platformIcon(link.platform)} {link.platform}</span><ArrowUpRight size={14} aria-hidden="true" /></a>
                  <button type="button" className="community-hub__quiet-button" aria-label={`Remove ${link.platform} link`} onClick={() => removeSocialLink(link.platform)}><X size={14} /></button>
                </div>)}
                {!socialLinks.length && <p className="community-hub__muted">No external links added in this session.</p>}
              </div>
              <div className="community-hub__social-editor">
                <label htmlFor="community-social-platform">Platform</label>
                <select id="community-social-platform" className="community-hub__field" value={socialPlatform} onChange={event => setSocialPlatform(event.target.value as SocialPlatform)}>
                  <option>Instagram</option><option>YouTube</option><option>Facebook</option>
                </select>
                <label htmlFor="community-social-url">Public page URL</label>
                <div className="community-hub__link-edit-row">
                  <input id="community-social-url" className="community-hub__field" type="url" value={socialUrl} onChange={event => { setSocialUrl(event.target.value); setSocialError(''); }} placeholder="https://…" />
                  <button type="button" className="community-hub__button community-hub__button--small" aria-label={`Add ${socialPlatform} link`} onClick={addSocialLink}><Plus size={15} /></button>
                </div>
                {socialError && <p className="community-hub__inline-error" role="alert">{socialError}</p>}
                <p className="community-hub__muted">HTTPS links only. No import, login, or account connection.</p>
              </div>
            </div>
            <div className="community-hub__profile-page-actions">
              <button type="button" className="community-hub__button" onClick={returnToHub}>Community hub</button>
              <button type="button" className="community-hub__button community-hub__button--primary" onClick={() => { setTab('feed'); setNotice('Profile changes remain in this session preview only.'); }}>Done</button>
            </div>
          </section>
        ) : tab === 'community' ? (
          <section className="community-hub__detail-page" aria-labelledby="community-detail-title">
            <div className="community-hub__community-return">
              <button type="button" className="community-hub__button community-hub__button--small" onClick={returnToHub}>← Community hub</button>
              {selectedCommunity && <span className="community-hub__sample">{categoryName(selectedCommunity.category)} · Illustrative</span>}
            </div>
            {selectedCommunity ? <>
              <div className="community-hub__detail-layout">
                <main className="community-hub__detail-main">
                  <section className="community-hub__panel community-hub__detail-card">
                    <div className="community-hub__detail-heading">
                      <div><span className="community-hub__eyebrow">{categoryName(selectedCommunity.category)} community</span><h2 id="community-detail-title">{selectedCommunity.name}</h2></div>
                      <span className="community-hub__sample">Sample community</span>
                    </div>
                    <p className="community-hub__muted">{selectedCommunity.description}</p>
                    <div className="community-hub__detail-actions">
                      <button type="button" className={`community-hub__button ${selectedCommunity.followed ? '' : 'community-hub__button--primary'}`} aria-pressed={selectedCommunity.followed} onClick={() => toggleFollow(selectedCommunity.id)}>{selectedCommunity.followed ? 'Leave community' : 'Join community'}</button>
                      <button type="button" className="community-hub__button community-hub__button--primary" onClick={openSelectedCommunityFeed}><MessageCircle size={15} /> Open community feed</button>
                    </div>
                    <div className="community-hub__detail-section">
                      <h3>Community guidelines</h3>
                      <ol className="community-hub__guidelines">{selectedCommunity.guidelines.map((guideline, index) => <li key={`${index}-${guideline}`}>{guideline}</li>)}</ol>
                    </div>
                    <div className="community-hub__detail-section">
                      <div className="community-hub__panel-head"><h3>Members</h3><span className="community-hub__sample">Illustrative list</span></div>
                      <p className="community-hub__muted">Names below come from sample discussions, not registered member accounts.</p>
                      <div className="community-hub__member-list">
                        {communityMembers.map(member => <div className="community-hub__member" key={member}>
                          <span className="community-hub__avatar community-hub__avatar--small" aria-hidden="true">{initialsFor(member)}</span>
                          <span className="community-hub__member-name">{member}</span>
                          {member !== profileName && <button type="button" className="community-hub__quiet-button" onClick={() => blockAuthor(member)}>Hide in this session</button>}
                        </div>)}
                        {!communityMembers.length && <p className="community-hub__muted">No illustrative member names are available for this community yet.</p>}
                      </div>
                    </div>
                  </section>
                </main>
                <aside className="community-hub__detail-side">
                  <section className="community-hub__panel community-hub__moderator community-hub__side-card" aria-labelledby="community-moderator-title">
                    <div className="community-hub__panel-head"><div><span className="community-hub__eyebrow">Community setup</span><h3 id="community-moderator-title">Moderator preview</h3></div><span className="community-hub__sample">Not authorized</span></div>
                    <p className="community-hub__muted">Role-based moderator authorization is not available. These edits are a local preview only and do not change shared community data.</p>
                    {!editingCommunity ? <button type="button" className="community-hub__button community-hub__button--small" onClick={beginCommunityEdit}>Edit description &amp; guidelines</button> : <div className="community-hub__moderator-editor">
                      <label className="community-hub__field-label" htmlFor="community-description-draft">Description</label>
                      <textarea id="community-description-draft" className="community-hub__field community-hub__bio-field" value={communityDescriptionDraft} onChange={event => setCommunityDescriptionDraft(event.target.value.slice(0, 600))} maxLength={600} />
                      <label className="community-hub__field-label" htmlFor="community-guidelines-draft">Guidelines · one per line</label>
                      <textarea id="community-guidelines-draft" className="community-hub__field community-hub__bio-field" value={communityGuidelinesDraft} onChange={event => setCommunityGuidelinesDraft(event.target.value.slice(0, 1200))} maxLength={1200} />
                      <div className="community-hub__moderator-actions">
                        <button type="button" className="community-hub__button community-hub__button--small" onClick={() => setEditingCommunity(false)}>Cancel</button>
                        <button type="button" className="community-hub__button community-hub__button--small community-hub__button--primary" onClick={saveCommunityDetails}>Save preview</button>
                      </div>
                    </div>}
                    <div className="community-hub__detail-section">
                      <div className="community-hub__panel-head"><h3>Reported posts</h3><span className="community-hub__sample">Session only</span></div>
                      {communityReports.map(post => <article className="community-hub__reported-post" key={post.id}>
                        <strong>{post.author}</strong>
                        <p>{post.text || post.externalUrl || 'Photo-only post'}</p>
                        {reviewedPosts.includes(post.id) && <span className="community-hub__sample">Marked reviewed in demo</span>}
                        <div className="community-hub__moderator-actions">
                          <button type="button" className="community-hub__button community-hub__button--small" onClick={() => markReviewed(post)}>Mark reviewed</button>
                          <button type="button" className="community-hub__button community-hub__button--small" onClick={() => blockAuthor(post.author)}>Hide member</button>
                          <button type="button" className="community-hub__quiet-button" onClick={() => clearDemoReport(post.id)}>Clear demo report</button>
                        </div>
                      </article>)}
                      {!communityReports.length && <p className="community-hub__muted">No reports have been created in this community preview.</p>}
                    </div>
                  </section>
                </aside>
              </div>
            </> : <div className="community-hub__panel community-hub__empty"><h2 id="community-detail-title">Community not selected</h2><button type="button" className="community-hub__button" onClick={() => setTab('discover')}>Discover Communities</button></div>}
          </section>
        ) : <div className="community-hub__layout">
          <main className="community-hub__main">
            {tab === 'feed' ? <>
              {activeDiscussion && <div className="community-hub__community-return">
                <button type="button" className="community-hub__button community-hub__button--small" onClick={returnToHub}>← Community hub</button>
                <span className="community-hub__sample">Community discussion · illustrative</span>
                {selectedCommunity && <button type="button" className="community-hub__button community-hub__button--small" onClick={() => setTab('community')}>Community details</button>}
              </div>}
              <section className="community-hub__panel community-hub__composer" aria-labelledby="community-composer-title">
                <div className="community-hub__composer-top">
                  <div className="community-hub__avatar" aria-hidden="true">YP</div>
                  <div><span className="community-hub__eyebrow">Your session profile</span><h2 id="community-composer-title">Share a reflection</h2></div>
                </div>
                <label className="community-hub__field-label" htmlFor="community-post-text">Your words</label>
                <textarea id="community-post-text" value={postText} onChange={event => setPostText(event.target.value)} placeholder="A reading, a memory, a question held with care…" maxLength={1200} />
                <div className="community-hub__composer-tools">
                  <div className="community-hub__tool-row" role="group" aria-label="Add to your post">
                    <button type="button" className="community-hub__button" aria-pressed={composerMode === 'photo'} onClick={() => { setComposerMode(composerMode === 'photo' ? 'text' : 'photo'); fileInputRef.current?.click(); }}><ImagePlus size={15} /> Photo</button>
                    <button type="button" className="community-hub__button" aria-pressed={composerMode === 'link'} onClick={() => { setComposerMode(composerMode === 'link' ? 'text' : 'link'); setPostUrlError(''); }}><Link2 size={15} /> Link</button>
                    <input ref={fileInputRef} type="file" accept="image/*" aria-label="Choose a photo for local preview" hidden onChange={event => selectPhoto(event.target.files?.[0])} />
                  </div>
                  <button type="button" className="community-hub__button community-hub__button--primary" onClick={publishPost}><Plus size={15} /> Create post</button>
                </div>
                {composerMode === 'link' && <div className="community-hub__composer-fields">
                  <label className="community-hub__field-label" htmlFor="community-post-link">External HTTPS link</label>
                  <input id="community-post-link" className="community-hub__field" type="url" value={postUrl} onChange={event => { setPostUrl(event.target.value); setPostUrlError(''); }} placeholder="https://…" />
                  {postUrlError && <p className="community-hub__inline-error" role="alert">{postUrlError}</p>}
                  <p className="community-hub__muted">Links are displayed plainly. Nothing is imported or cross-posted.</p>
                </div>}
                {imagePreview && <div className="community-hub__preview">
                  <img src={imagePreview} alt="Selected photo preview held locally for this session" />
                  <button type="button" className="community-hub__button community-hub__button--small" onClick={() => { setImagePreview(''); if (fileInputRef.current) fileInputRef.current.value = ''; }}>Remove photo</button>
                </div>}
                   <p className="community-hub__muted">Text, selected photos (up to 5 MB) and links remain local to this session. Nothing is uploaded or posted to a shared feed.</p>
              </section>

              <div className="community-hub__feed-head">
                <div>
                  <span className="community-hub__eyebrow">{activeDiscussion ? 'Community discussion · illustrative' : 'A respectful sample stream'}</span>
                  <h2>{activeDiscussion ? groups.find(group => group.id === activeDiscussion)?.name || 'Community discussion' : 'Recent reflections'}</h2>
                </div>
                <div className="community-hub__feed-head-actions">
                  {activeDiscussion && <button type="button" className="community-hub__button community-hub__button--small" onClick={() => { setActiveDiscussion(null); setTab('feed'); }}>All community feed</button>}
                  <span className="community-hub__sample"><Sparkles size={12} /> Illustrative feed</span>
                </div>
              </div>
              <div className="community-hub__feed">
                  {visiblePosts.map(post => <article className="community-hub__panel community-hub__post" key={post.id}>
                  <div className="community-hub__post-head">
                    <div className="community-hub__avatar" aria-hidden="true">{post.authorPhoto ? <img src={post.authorPhoto} alt="" /> : post.initials}</div>
                    <div className="community-hub__post-identity">
                      <strong>{post.author}</strong>
                      <div className="community-hub__post-meta"><span>{post.time}</span>{post.sample && <span className="community-hub__sample">Illustrative sample</span>}</div>
                    </div>
                    <details className="community-hub__post-menu">
                      <summary className="community-hub__quiet-button" aria-label={`More actions for ${post.author}'s post`}><MoreHorizontal size={19} /></summary>
                      <div className="community-hub__menu">
                        <button type="button" onClick={() => reportPost(post)}><Flag size={13} /> Report in demo</button>
                        <button type="button" onClick={() => blockAuthor(post.author)}><Shield size={13} /> Block / hide author in demo</button>
                      </div>
                    </details>
                  </div>
                  {post.text && <p className="community-hub__post-copy">{post.text}</p>}
                  {post.imagePreview && <img className="community-hub__post-image" src={post.imagePreview} alt="Photo added to a session-only post" />}
                  {post.externalUrl && <a className="community-hub__external-card" href={post.externalUrl} target="_blank" rel="noopener noreferrer"><Link2 size={17} /><span>{post.externalUrl}</span><ExternalLink size={14} /></a>}
                  <div className="community-hub__post-stats"><span>{post.likeCount} illustrative appreciations</span><button className="community-hub__quiet-button" type="button" onClick={() => setOpenComments(current => current.includes(post.id) ? current.filter(id => id !== post.id) : [...current, post.id])}>{post.comments.length} comments</button></div>
                  <div className="community-hub__post-actions">
                    <button type="button" aria-pressed={post.liked} className="community-hub__quiet-button" onClick={() => toggleLike(post.id)}><Heart size={15} fill={post.liked ? 'currentColor' : 'none'} /> {post.liked ? 'Appreciated' : 'Appreciate'}</button>
                    <button type="button" aria-expanded={openComments.includes(post.id)} className="community-hub__quiet-button" onClick={() => setOpenComments(current => current.includes(post.id) ? current.filter(id => id !== post.id) : [...current, post.id])}><MessageCircle size={15} /> Comment</button>
                    <button type="button" className="community-hub__quiet-button" onClick={() => void sharePost(post)}><Share2 size={15} /> Share</button>
                  </div>
                  {openComments.includes(post.id) && <div className="community-hub__comments" aria-label="Comments">
                    {post.comments.map(comment => <div className="community-hub__comment" key={comment.id}>
                      <div className="community-hub__avatar community-hub__avatar--small" aria-hidden="true">{comment.initials}</div>
                      <p><strong>{comment.author}</strong>{comment.text}</p>
                    </div>)}
                    {!post.comments.length && <p className="community-hub__muted">No comments in this sample yet. Start a considerate conversation.</p>}
                    <form className="community-hub__comment-form" onSubmit={event => { event.preventDefault(); addComment(post.id); }}>
                      <label className="community-hub__field-label" htmlFor={`comment-${post.id}`} style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>Write a comment</label>
                      <input id={`comment-${post.id}`} className="community-hub__field" value={commentDrafts[post.id] || ''} onChange={event => setCommentDrafts(current => ({ ...current, [post.id]: event.target.value }))} placeholder="Add a thoughtful comment…" maxLength={500} />
                      <button className="community-hub__button community-hub__button--small" type="submit">Comment</button>
                    </form>
                  </div>}
                  <section className="community-hub__notice community-hub__moderator" aria-label="Illustrative moderator tools">
                    <div className="community-hub__panel-head"><strong><Shield size={14} /> Demo moderator tools</strong><span className="community-hub__sample">Not authorized</span></div>
                    <p>These session-only controls do not represent moderator access or send a report to anyone.</p>
                    <div className="community-hub__moderator-actions">
                      <button type="button" className="community-hub__button community-hub__button--small" onClick={() => markReviewed(post)}>{reviewedPosts.includes(post.id) ? <><Check size={13} /> Marked in demo</> : 'Mark for review'}</button>
                      <button type="button" className="community-hub__button community-hub__button--small" onClick={() => reportPost(post)}>{reports.includes(post.id) ? 'Reported in demo' : 'Report post'}</button>
                    </div>
                  </section>
                </article>)}
                {!visiblePosts.length && <div className="community-hub__panel community-hub__empty"><h3>{activeDiscussion ? 'No sample discussions in this community yet' : 'No posts in this session view'}</h3><p className="community-hub__muted">This is an illustrative discussion view, not a live community feed.</p>{blockedAuthors.length > 0 && <button type="button" className="community-hub__button" onClick={() => setBlockedAuthors([])}>Show sample posts</button>}</div>}
              </div>
            </> : <section aria-labelledby="community-discovery-title">
              <div className="community-hub__feed-head">
                <div><span className="community-hub__eyebrow">{tab === 'mine' ? 'Your session-only selection' : 'Find a community that feels right'}</span><h2 id="community-discovery-title">{tab === 'mine' ? 'My Communities' : 'Discover Communities'}</h2></div>
                <span className="community-hub__sample"><Users size={13} /> Sample communities</span>
              </div>
              <p className="community-hub__muted">{tab === 'mine' ? 'Your follows are a local demonstration and are not saved or visible to others.' : 'Explore illustrative groups by devotional tradition, place, festival or shared interest.'}</p>
              <div className="community-hub__discovery-tools">
                <label className="community-hub__field-label" htmlFor="community-search" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>Search sample communities</label>
                <input id="community-search" className="community-hub__field" style={{ maxWidth: 310 }} value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name or topic" />
                <div className="community-hub__chips" role="group" aria-label="Filter communities by category">
                  {(['all', 'deity', 'temple', 'festival', 'interest'] as const).map(filter => <button key={filter} type="button" className="community-hub__chip" aria-pressed={categoryFilter === filter} onClick={() => setCategoryFilter(filter)}>{filter === 'all' ? 'All communities' : categoryName(filter)}</button>)}
                </div>
              </div>
              {visibleGroups.length ? <div className="community-hub__discovery">
                {visibleGroups.map(group => <article className="community-hub__panel community-hub__community-card" key={group.id}>
                  <div className="community-hub__community-card-top">
                    <div>
                      <span className="community-hub__sample">{categoryName(group.category)} · Illustrative</span>
                      <h3>{group.name}</h3>
                    </div>
                    <button type="button" className={`community-hub__button ${group.followed ? '' : 'community-hub__button--primary'}`} aria-pressed={group.followed} onClick={() => toggleFollow(group.id)}>{group.followed ? <><Check size={14} /> Leave</> : <><Plus size={14} /> Join</>}</button>
                  </div>
                  <p className="community-hub__muted">{group.description}</p>
                  <div className="community-hub__community-meta"><Users size={14} /> {group.followers} illustrative members <span aria-hidden="true">·</span> counts are not live</div>
                  <button type="button" className="community-hub__button community-hub__button--small" style={{ marginTop: 12 }} onClick={() => openCommunity(group)}>Open community</button>
                </article>)}
              </div> : <div className="community-hub__panel community-hub__empty"><h3>{tab === 'mine' ? 'No joined communities match' : 'No sample communities match'}</h3><p className="community-hub__muted">Try a different category or search term.</p><button type="button" className="community-hub__button" onClick={() => { setSearch(''); setCategoryFilter('all'); }}>Clear filters</button></div>}
            </section>}
          </main>

          <aside className="community-hub__side" aria-label="Community profile and guidance">
            <section className="community-hub__panel community-hub__side-card" aria-labelledby="community-profile-title">
              <div className="community-hub__profile-top">
                <div className="community-hub__avatar" aria-hidden="true">{profilePhoto ? <img src={profilePhoto} alt="" /> : initialsFor(profileName)}</div>
                <div><span className="community-hub__eyebrow">Session profile</span><div className="community-hub__profile-name" id="community-profile-title">{profileName}</div></div>
              </div>
              <p className="community-hub__profile-bio">{profileBio || 'Add a short bio in My Profile. This profile is a local preview, not an account.'}</p>
              <div className="community-hub__social-list" aria-label="Profile social links">
                {socialLinks.map(link => <a className="community-hub__social-link community-hub__social-link--read-only" href={link.url} target="_blank" rel="noopener noreferrer" key={link.platform}><span>{platformIcon(link.platform)} {link.platform}</span><ArrowUpRight size={14} aria-hidden="true" /></a>)}
                {!socialLinks.length && <p className="community-hub__muted">No optional public links added.</p>}
              </div>
              <button type="button" className="community-hub__button community-hub__button--small" style={{ marginTop: 12 }} onClick={() => setTab('profile')}>Edit My Profile</button>
            </section>

            <section className="community-hub__panel community-hub__side-card">
              <span className="community-hub__eyebrow">Your communities</span>
              <h3>Communities you follow</h3>
              <div className="community-hub__bullet-list">
                {groups.filter(group => group.followed).map(group => <div className="community-hub__community-mini" key={group.id}>
                  <div><strong>{group.name}</strong><span>{categoryName(group.category)} · sample</span></div>
              <button type="button" className="community-hub__quiet-button" aria-label={`Leave ${group.name}`} onClick={() => toggleFollow(group.id)}><Check size={15} /></button>
                </div>)}
                {!groups.some(group => group.followed) && <p className="community-hub__muted">No communities joined in this session.</p>}
              </div>
              <button type="button" className="community-hub__button community-hub__button--small" style={{ marginTop: 14 }} onClick={() => { setActiveDiscussion(null); setSelectedCommunityId(null); setTab('mine'); }}>View My Communities</button>
            </section>

            <section className="community-hub__panel community-hub__side-card">
              <span className="community-hub__eyebrow">Shared care</span>
              <h3>Keep the space thoughtful</h3>
              <div className="community-hub__bullet-list">
                <div className="community-hub__guide">Discuss traditions with respect; people may hold different regional accounts.</div>
                <div className="community-hub__guide">Share only information and images you have permission to post.</div>
                <div className="community-hub__guide">Report and hide controls below are demonstrations only, not live safety tools.</div>
              </div>
              <p className="community-hub__muted"><CircleHelp size={13} /> No private messaging, fundraising, commerce or account integrations are part of this page.</p>
            </section>
          </aside>
        </div>}
      </div>
    </section>
  );
}
