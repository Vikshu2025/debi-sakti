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
  followers: number;
  followed: boolean;
};

type CommunityTab = 'home' | 'feed' | 'discover' | 'mine';
type ComposerMode = 'text' | 'photo' | 'link';

const initialGroups: CommunityGroup[] = [
  { id: 'maa-kali', name: 'Maa Kali · Devotional reflections', category: 'deity', description: 'A respectful space for sharing readings, personal reflections and regional traditions connected with Maa Kali.', followers: 284, followed: true },
  { id: 'kalighat', name: 'Kalighat and Kolkata traditions', category: 'temple', description: 'Stories and thoughtful notes about sacred places and living traditions around Kolkata.', followers: 176, followed: false },
  { id: 'durga-puja', name: 'Durga Puja · Across Bengal', category: 'festival', description: 'Seasonal preparation, family memories and cultural perspectives from many regions.', followers: 412, followed: true },
  { id: 'sanskrit-reading', name: 'Texts, songs and study', category: 'interest', description: 'Share source-aware readings, translations and questions for shared learning.', followers: 93, followed: false },
  { id: 'tara', name: 'Maa Tara traditions', category: 'deity', description: 'A gentle gathering for learning about Maa Tara across devotional accounts and practices.', followers: 138, followed: false },
  { id: 'navaratri', name: 'Navaratri gatherings', category: 'festival', description: 'Notes on observances, music and community gatherings during Navaratri.', followers: 327, followed: false },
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
  const [blockedAuthors, setBlockedAuthors] = useState<string[]>([]);
  const [reports, setReports] = useState<string[]>([]);
  const [reviewedPosts, setReviewedPosts] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      author: 'Your session profile',
      initials: 'YP',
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
      ? { ...post, comments: [...post.comments, { id: `comment-${Date.now()}`, author: 'Your session profile', initials: 'YP', text }] }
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

  const openDiscussion = (group: CommunityGroup) => {
    setActiveDiscussion(group.id);
    setTab('feed');
  };

  const returnToHub = () => {
    setActiveDiscussion(null);
    setTab('home');
  };

  const toggleFollow = (id: string) => {
    setGroups(current => current.map(group => group.id === id ? { ...group, followed: !group.followed } : group));
    const target = groups.find(group => group.id === id);
    setNotice(`${target?.followed ? 'Removed from' : 'Added to'} My Communities for this session only.`);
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
          <button type="button" aria-pressed={tab === 'discover'} className="community-hub__tab" onClick={() => { setActiveDiscussion(null); setTab('discover'); }}>Discover Communities</button>
          <button type="button" aria-pressed={tab === 'mine'} className="community-hub__tab" onClick={() => { setActiveDiscussion(null); setTab('mine'); }}>My Communities</button>
          <button type="button" aria-pressed={tab === 'feed' && !activeDiscussion} className="community-hub__tab" onClick={() => { setActiveDiscussion(null); setTab('feed'); }}>Community Feed</button>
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
              <p className="community-hub__muted">Explore devotional circles, revisit communities you follow, or read the community feed.</p>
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
        ) : <div className="community-hub__layout">
          <main className="community-hub__main">
            {tab === 'feed' ? <>
              {activeDiscussion && <div className="community-hub__community-return">
                <button type="button" className="community-hub__button community-hub__button--small" onClick={returnToHub}>← Community hub</button>
                <span className="community-hub__sample">Community discussion · illustrative</span>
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
                    <div className="community-hub__avatar" aria-hidden="true">{post.initials}</div>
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
                <div><span className="community-hub__eyebrow">{tab === 'mine' ? 'Your session-only selection' : 'Find a circle that feels right'}</span><h2 id="community-discovery-title">{tab === 'mine' ? 'My communities' : 'Discover communities'}</h2></div>
                <span className="community-hub__sample"><Users size={13} /> Sample groups</span>
              </div>
              <p className="community-hub__muted">{tab === 'mine' ? 'Your follows are a local demonstration and are not saved or visible to others.' : 'Explore illustrative groups by devotional tradition, place, festival or shared interest.'}</p>
              <div className="community-hub__discovery-tools">
                <label className="community-hub__field-label" htmlFor="community-search" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>Search sample communities</label>
                <input id="community-search" className="community-hub__field" style={{ maxWidth: 310 }} value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name or topic" />
                <div className="community-hub__chips" role="group" aria-label="Filter communities by category">
                  {(['all', 'deity', 'temple', 'festival', 'interest'] as const).map(filter => <button key={filter} type="button" className="community-hub__chip" aria-pressed={categoryFilter === filter} onClick={() => setCategoryFilter(filter)}>{filter === 'all' ? 'All circles' : categoryName(filter)}</button>)}
                </div>
              </div>
              {visibleGroups.length ? <div className="community-hub__discovery">
                {visibleGroups.map(group => <article className="community-hub__panel community-hub__community-card" key={group.id}>
                  <div className="community-hub__community-card-top">
                    <div>
                      <span className="community-hub__sample">{categoryName(group.category)} · Illustrative</span>
                      <h3>{group.name}</h3>
                    </div>
                    <button type="button" className={`community-hub__button ${group.followed ? '' : 'community-hub__button--primary'}`} aria-pressed={group.followed} onClick={() => toggleFollow(group.id)}>{group.followed ? <><Check size={14} /> Following</> : <><Plus size={14} /> Follow</>}</button>
                  </div>
                  <p className="community-hub__muted">{group.description}</p>
                  <div className="community-hub__community-meta"><Users size={14} /> {group.followers} illustrative members <span aria-hidden="true">·</span> counts are not live</div>
                  <button type="button" className="community-hub__button community-hub__button--small" style={{ marginTop: 12 }} onClick={() => openDiscussion(group)}>Open sample discussions</button>
                </article>)}
              </div> : <div className="community-hub__panel community-hub__empty"><h3>{tab === 'mine' ? 'No followed circles match' : 'No sample circles match'}</h3><p className="community-hub__muted">Try a different category or search term.</p><button type="button" className="community-hub__button" onClick={() => { setSearch(''); setCategoryFilter('all'); }}>Clear filters</button></div>}
            </section>}
          </main>

          <aside className="community-hub__side" aria-label="Community profile and guidance">
            <section className="community-hub__panel community-hub__side-card" aria-labelledby="community-profile-title">
              <div className="community-hub__profile-top">
                <div className="community-hub__avatar" aria-hidden="true">YP</div>
                <div><span className="community-hub__eyebrow">Session profile</span><div className="community-hub__profile-name" id="community-profile-title">Your profile</div></div>
              </div>
              <p className="community-hub__profile-bio">Add links to public pages you already use. This prototype does not connect accounts or verify ownership.</p>
              <div className="community-hub__social-list" aria-label="Added social links">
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
                <p className="community-hub__muted">HTTPS links only. No import, login or account connection.</p>
              </div>
            </section>

            <section className="community-hub__panel community-hub__side-card">
              <span className="community-hub__eyebrow">Your circles</span>
              <h3>Communities you follow</h3>
              <div className="community-hub__bullet-list">
                {groups.filter(group => group.followed).map(group => <div className="community-hub__community-mini" key={group.id}>
                  <div><strong>{group.name}</strong><span>{categoryName(group.category)} · sample</span></div>
                  <button type="button" className="community-hub__quiet-button" aria-label={`Unfollow ${group.name}`} onClick={() => toggleFollow(group.id)}><Check size={15} /></button>
                </div>)}
                {!groups.some(group => group.followed) && <p className="community-hub__muted">No circles followed in this session.</p>}
              </div>
              <button type="button" className="community-hub__button community-hub__button--small" style={{ marginTop: 14 }} onClick={() => setTab('mine')}>View My Communities</button>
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
