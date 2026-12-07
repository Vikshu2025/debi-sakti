import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight, Check, CircleHelp, ExternalLink, Flag, Heart, ImagePlus, Link2, MessageCircle,
  MoreHorizontal, Plus, Share2, Shield, Sparkles, Users, X,
} from 'lucide-react';
import { ThemePanelBannerImage } from '../ThemePanelBannerImage';
import CommunityPersistentPanel from './CommunityPersistentPanel';
import CommunityPersistentFeed from './CommunityPersistentFeed';
import { usePlatformIdentity } from '../clerk-ui-context';
import './community-hub.css';

export type SocialPlatform = 'Instagram' | 'YouTube' | 'Facebook' | 'Telegram' | 'WhatsApp';
export type CommunitySocialLink = { platform: SocialPlatform; url: string };
export type CommunityComment = { id: string; author: string; initials: string; text: string; userId?: string };
export type CommunityPost = {
  id: string;
  groupId?: string;
  author: string;
  userId?: string;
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
export type CommunityVisibility = 'public' | 'unlisted';
export type CommunityJoinApproval = 'open' | 'approval';
export type CommunityJoinRequest = {
  id: string;
  requesterId: string;
  requesterName: string;
  status: 'pending' | 'approved' | 'declined';
};
export type CommunityModerator = { id: string; name: string };
export type CommunityGroup = {
  id: string;
  name: string;
  category: CommunityCategory;
  topics: string[];
  description: string;
  guidelines: string[];
  followers: number;
  followed: boolean;
  memberIds?: string[];
  visibility: CommunityVisibility;
  joinApproval: CommunityJoinApproval;
  ownerId: string;
  ownerName: string;
  moderators: CommunityModerator[];
  joinRequests: CommunityJoinRequest[];
};

type CommunityTab = 'home' | 'feed' | 'discover' | 'mine' | 'community' | 'profile' | 'member-profile';
type ComposerMode = 'text' | 'photo' | 'link';
type CommunityMemberPreview = { id: string; name: string; role: 'owner' | 'moderator' | 'member' };

const GUEST_PREVIEW_USER_ID = 'guest-preview-user';

const defaultCommunityGuidelines = [
  'Treat devotees and differing regional traditions respectfully.',
  'Keep contributions relevant to the community topic.',
  'Share only text, links, and images you have permission to post.',
  'Do not post private contact details or harass other members.',
];

const initialGroups: CommunityGroup[] = [
  { id: 'maa-kali', name: 'Maa Kali · Devotional reflections', category: 'deity', topics: ['Kali', 'Devotion', 'Traditions'], description: 'A respectful space for sharing readings, personal reflections and regional traditions connected with Maa Kali.', guidelines: defaultCommunityGuidelines, followers: 284, followed: false, visibility: 'public', joinApproval: 'approval', ownerId: 'sample:maa-kali-owner', ownerName: 'Sample community owner', moderators: [{ id: 'sample:Ananya Sen', name: 'Ananya Sen' }], joinRequests: [{ id: 'sample-request-1', requesterId: 'sample:devotee', requesterName: 'Sample devotee', status: 'pending' }] },
  { id: 'kalighat', name: 'Kalighat and Kolkata traditions', category: 'temple', topics: ['Kalighat', 'Kolkata', 'Temple history'], description: 'Stories and thoughtful notes about sacred places and living traditions around Kolkata.', guidelines: defaultCommunityGuidelines, followers: 176, followed: false, visibility: 'public', joinApproval: 'open', ownerId: 'sample:kalighat-owner', ownerName: 'Sample community owner', moderators: [], joinRequests: [] },
  { id: 'durga-puja', name: 'Durga Puja · Across Bengal', category: 'festival', topics: ['Durga Puja', 'Bengal', 'Culture'], description: 'Seasonal preparation, family memories and cultural perspectives from many regions.', guidelines: defaultCommunityGuidelines, followers: 412, followed: false, visibility: 'public', joinApproval: 'open', ownerId: 'sample:durga-owner', ownerName: 'Sample community owner', moderators: [], joinRequests: [] },
  { id: 'sanskrit-reading', name: 'Texts, songs and study', category: 'interest', topics: ['Reading', 'Songs', 'Study'], description: 'Share source-aware readings, translations and questions for shared learning.', guidelines: defaultCommunityGuidelines, followers: 93, followed: false, visibility: 'public', joinApproval: 'open', ownerId: 'sample:study-owner', ownerName: 'Sample community owner', moderators: [], joinRequests: [] },
  { id: 'tara', name: 'Maa Tara traditions', category: 'deity', topics: ['Tara', 'Devotion', 'Traditions'], description: 'A gentle gathering for learning about Maa Tara across devotional accounts and practices.', guidelines: defaultCommunityGuidelines, followers: 138, followed: false, visibility: 'public', joinApproval: 'approval', ownerId: 'sample:tara-owner', ownerName: 'Sample community owner', moderators: [], joinRequests: [] },
  { id: 'navaratri', name: 'Navaratri gatherings', category: 'festival', topics: ['Navaratri', 'Festivals', 'Gatherings'], description: 'Notes on observances, music and community gatherings during Navaratri.', guidelines: defaultCommunityGuidelines, followers: 327, followed: false, visibility: 'public', joinApproval: 'open', ownerId: 'sample:navaratri-owner', ownerName: 'Sample community owner', moderators: [], joinRequests: [] },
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
  Telegram: ['t.me', 'telegram.me', 'www.telegram.me'],
  WhatsApp: ['wa.me', 'whatsapp.com', 'www.whatsapp.com', 'api.whatsapp.com', 'chat.whatsapp.com'],
};

export function checkedExternalUrl(raw: string, platform?: SocialPlatform): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) return null;
    if (platform && !platformHosts[platform].includes(url.hostname.toLowerCase())) return null;
    if ((platform === 'Telegram' || platform === 'WhatsApp') && url.pathname === '/') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function platformIcon(platform: SocialPlatform) {
  if (platform === 'Instagram') return <span aria-hidden="true" className="community-hub__social-mark">IG</span>;
  if (platform === 'YouTube') return <span aria-hidden="true" className="community-hub__social-mark">YT</span>;
  if (platform === 'Facebook') return <span aria-hidden="true" className="community-hub__social-mark">f</span>;
  return <span aria-hidden="true" className="community-hub__social-mark">{platform === 'Telegram' ? 'TG' : 'WA'}</span>;
}

function categoryName(category: CommunityCategory) {
  return category === 'deity' ? 'Deity' : category === 'temple' ? 'Temple' : category === 'festival' ? 'Festival' : 'Interest';
}

export function filterCommunityGroups(
  groups: CommunityGroup[],
  options: {
    view: 'discover' | 'mine';
    category: 'all' | CommunityCategory;
    topic: string;
    search: string;
    userId: string;
  },
) {
  const query = options.search.trim().toLowerCase();
  return groups.filter(group => {
    const belongsToMyView = group.followed
      || group.ownerId === options.userId
      || group.joinRequests.some(request => request.requesterId === options.userId && request.status === 'pending');
    const matchesSearch = !query
      || `${group.name} ${group.description} ${categoryName(group.category)} ${group.topics.join(' ')}`.toLowerCase().includes(query);
    return (options.view === 'mine' ? belongsToMyView : group.visibility === 'public')
      && (options.category === 'all' || group.category === options.category)
      && (options.topic === 'all' || group.topics.includes(options.topic))
      && matchesSearch;
  });
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : (parts[0]?.slice(0, 2) || 'YP').toUpperCase();
}

export default function CommunityHub({ platformUserId }: { platformUserId: string | null }) {
  const { identity } = usePlatformIdentity();
  // Community data remains session-only and separate from booking records,
  // while the current actor uses the same Clerk subject as every DEBI SAKTI
  // account-backed service.
  const sessionUserId = platformUserId ?? GUEST_PREVIEW_USER_ID;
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
  const [topicFilter, setTopicFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [activeDiscussion, setActiveDiscussion] = useState<string | null>(null);
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<CommunityMemberPreview | null>(null);
  const [memberReturnTab, setMemberReturnTab] = useState<Exclude<CommunityTab, 'member-profile'>>('community');
  const [profileName, setProfileName] = useState('Your session profile');
  const [profileBio, setProfileBio] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [editingCommunity, setEditingCommunity] = useState(false);
  const [communityDescriptionDraft, setCommunityDescriptionDraft] = useState('');
  const [communityGuidelinesDraft, setCommunityGuidelinesDraft] = useState('');
  const [creatingCommunity, setCreatingCommunity] = useState(false);
  const [newCommunityName, setNewCommunityName] = useState('');
  const [newCommunityDescription, setNewCommunityDescription] = useState('');
  const [newCommunityCategory, setNewCommunityCategory] = useState<CommunityCategory>('deity');
  const [newCommunityTopics, setNewCommunityTopics] = useState('');
  const [newCommunityGuidelines, setNewCommunityGuidelines] = useState(defaultCommunityGuidelines.join('\n'));
  const [newCommunityVisibility, setNewCommunityVisibility] = useState<CommunityVisibility>('public');
  const [newCommunityJoinApproval, setNewCommunityJoinApproval] = useState<CommunityJoinApproval>('open');
  const [createCommunityError, setCreateCommunityError] = useState('');
  const [blockedAuthors, setBlockedAuthors] = useState<string[]>([]);
  const [reports, setReports] = useState<string[]>([]);
  const [reviewedPosts, setReviewedPosts] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profilePhotoInputRef = useRef<HTMLInputElement>(null);

  const selectedCommunity = groups.find(group => group.id === selectedCommunityId);
  const communityMembers: CommunityMemberPreview[] = selectedCommunity
    ? (() => {
      const people = [
        { id: selectedCommunity.ownerId, name: selectedCommunity.ownerId === sessionUserId ? profileName : selectedCommunity.ownerName },
        ...(selectedCommunity.followed ? [{ id: sessionUserId, name: profileName }] : []),
        ...(selectedCommunity.memberIds ?? []).map(memberId => ({
          id: memberId,
          name: memberId === sessionUserId
            ? profileName
            : selectedCommunity.joinRequests.find(request => request.requesterId === memberId)?.requesterName ?? 'Community member',
        })),
        ...selectedCommunity.moderators,
        ...posts
          .filter(post => post.groupId === selectedCommunity.id)
          .flatMap(post => [
            { id: post.userId ?? `sample:${post.id}`, name: post.author },
            ...post.comments.map(comment => ({
              id: comment.userId ?? `sample:${comment.id}`,
              name: comment.author,
            })),
          ]),
        ...selectedCommunity.joinRequests
          .filter(request => request.status === 'approved')
          .map(request => ({ id: request.requesterId, name: request.requesterName })),
      ];
      const uniquePeople = Array.from(new Map(people.map(person => [person.id, person])).values())
        .filter(person => !blockedAuthors.includes(person.name));
      return uniquePeople.map(person => ({
        ...person,
        role: person.id === selectedCommunity.ownerId
          ? 'owner' as const
          : selectedCommunity.moderators.some(moderator => moderator.id === person.id)
            ? 'moderator' as const
            : 'member' as const,
      }));
    })()
    : [];
  const communityReports = selectedCommunity
    ? posts.filter(post => post.groupId === selectedCommunity.id && reports.includes(post.id))
    : [];
  const currentJoinRequest = selectedCommunity?.joinRequests.find(request => request.requesterId === sessionUserId && request.status === 'pending');
  const canModerateSelectedCommunity = !!selectedCommunity && (
    selectedCommunity.ownerId === sessionUserId
    || selectedCommunity.moderators.some(moderator => moderator.id === sessionUserId)
  );
  const availableTopics = Array.from(new Set(groups
    .filter(group => group.visibility === 'public' || group.ownerId === sessionUserId)
    .flatMap(group => group.topics))).sort((a, b) => a.localeCompare(b));

  const visiblePosts = useMemo(
    () => posts.filter(post => !blockedAuthors.includes(post.author)
      && (!activeDiscussion || post.groupId === activeDiscussion)),
    [posts, blockedAuthors, activeDiscussion],
  );
  const visibleGroups = useMemo(() => filterCommunityGroups(groups, {
    view: tab === 'mine' ? 'mine' : 'discover',
    category: categoryFilter,
    topic: topicFilter,
    search,
    userId: sessionUserId,
  }), [groups, tab, categoryFilter, topicFilter, search, sessionUserId]);
  const selectedMemberIsSessionUser = selectedMember?.id === sessionUserId;
  const selectedMemberPhoto = selectedMemberIsSessionUser
    ? profilePhoto
    : posts.find(post => post.author === selectedMember?.name && post.authorPhoto)?.authorPhoto;
  const selectedMemberPosts = selectedMember
    ? posts.filter(post => post.author === selectedMember.name)
    : [];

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
    if (!canModerateSelectedCommunity) {
      setNotice('This local preview does not grant a moderator role. No change was made.');
      return;
    }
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
      userId: sessionUserId,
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
       ? { ...post, comments: [...post.comments, { id: `comment-${Date.now()}`, userId: sessionUserId, author: profileName.trim() || 'Your session profile', initials: initialsFor(profileName), text }] }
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

  const memberForName = (name: string): CommunityMemberPreview => {
    const existing = communityMembers.find(member => member.name === name);
    return existing || {
      id: name === profileName ? sessionUserId : `sample:${name}`,
      name,
      role: 'member',
    };
  };

  const openMemberProfile = (member: CommunityMemberPreview) => {
    setSelectedMember(member);
    setMemberReturnTab(tab === 'community' || tab === 'feed' ? tab : 'home');
    setTab('member-profile');
  };

  const returnFromMemberProfile = () => {
    setTab(memberReturnTab);
  };

  const beginCommunityEdit = () => {
    if (!selectedCommunity || !canModerateSelectedCommunity) {
      setNotice('No local owner/moderator preview role is available for this community.');
      return;
    }
    setCommunityDescriptionDraft(selectedCommunity.description);
    setCommunityGuidelinesDraft(selectedCommunity.guidelines.join('\n'));
    setEditingCommunity(true);
  };

  const openSelectedCommunityFeed = () => {
    if (selectedCommunity) openDiscussion(selectedCommunity);
  };

  const updateProfileName = (name: string) => {
    const previousName = profileName;
    setProfileName(name);
    setGroups(current => current.map(group => ({
      ...group,
      ...(group.ownerId === sessionUserId ? { ownerName: name } : {}),
      moderators: group.moderators.map(moderator => moderator.id === sessionUserId ? { ...moderator, name } : moderator),
      joinRequests: group.joinRequests.map(request => request.requesterId === sessionUserId ? { ...request, requesterName: name } : request),
    })));
    if (!name.trim() && previousName.trim()) setNotice('A display name is optional in this local profile preview.');
  };

  const beginCreateCommunity = () => {
    setCreatingCommunity(true);
    setCreateCommunityError('');
    setNewCommunityName('');
    setNewCommunityDescription('');
    setNewCommunityCategory('deity');
    setNewCommunityTopics('');
    setNewCommunityGuidelines(defaultCommunityGuidelines.join('\n'));
    setNewCommunityVisibility('public');
    setNewCommunityJoinApproval('open');
  };

  const createCommunity = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newCommunityName.trim();
    const description = newCommunityDescription.trim();
    const guidelines = newCommunityGuidelines.split('\n').map(item => item.trim()).filter(Boolean).slice(0, 8);
    const topics = Array.from(new Set(newCommunityTopics.split(',').map(item => item.trim()).filter(Boolean))).slice(0, 8);
    if (!name || !description || !guidelines.length) {
      setCreateCommunityError('Add a community name, description, and at least one guideline.');
      return;
    }
    const id = `community-${Date.now()}-${groups.length}`;
    const group: CommunityGroup = {
      id,
      name,
      description,
      category: newCommunityCategory,
      topics,
      guidelines,
      followers: 1,
      followed: true,
      memberIds: [sessionUserId],
      visibility: newCommunityVisibility,
      joinApproval: newCommunityJoinApproval,
      ownerId: sessionUserId,
      ownerName: profileName.trim() || 'Your session profile',
      moderators: [],
      joinRequests: [],
    };
    setGroups(current => [group, ...current]);
    setSelectedCommunityId(id);
    setActiveDiscussion(null);
    setCreatingCommunity(false);
    setTab('community');
    setNotice('Community created in this browser session only. It is not shared, published, or backed by an account.');
  };

  const handleJoinRequest = (groupId: string, requestId: string, decision: 'approved' | 'declined') => {
    const group = groups.find(item => item.id === groupId);
    const isModerator = !!group && (group.ownerId === sessionUserId || group.moderators.some(moderator => moderator.id === sessionUserId));
    if (!isModerator) {
      setNotice('No local owner/moderator preview role is available for this community.');
      return;
    }
    const request = group?.joinRequests.find(item => item.id === requestId);
    if (!request || request.status !== 'pending') {
      setNotice('Only pending requests can be reviewed in this local preview.');
      return;
    }
    setGroups(current => current.map(item => item.id !== groupId ? item : {
      ...item,
      followers: decision === 'approved' ? item.followers + 1 : item.followers,
      followed: item.joinRequests.some(request => request.id === requestId && request.requesterId === sessionUserId && decision === 'approved')
        ? true
        : item.followed,
      memberIds: decision === 'approved' && request
        ? Array.from(new Set([...(item.memberIds ?? []), request.requesterId]))
        : item.memberIds,
      joinRequests: item.joinRequests.map(request => request.id === requestId ? { ...request, status: decision } : request),
    }));
    setNotice(`Join request ${decision} in this local preview only. No member was notified.`);
  };

  const setCommunityModerator = (member: CommunityMemberPreview, promote: boolean) => {
    if (!selectedCommunity || selectedCommunity.ownerId !== sessionUserId || member.role === 'owner') return;
    setGroups(current => current.map(group => {
      if (group.id !== selectedCommunity.id) return group;
      const exists = group.moderators.some(moderator => moderator.id === member.id);
      const moderators = promote
        ? (exists ? group.moderators : [...group.moderators, { id: member.id, name: member.name }])
        : group.moderators.filter(moderator => moderator.id !== member.id);
      return { ...group, moderators };
    }));
    setNotice(`${member.name} role updated in this local preview only. No account permissions changed.`);
  };

  const toggleFollow = (id: string) => {
    const target = groups.find(group => group.id === id);
    if (!target) return;
    if (target.ownerId === sessionUserId) {
      setNotice('The owner cannot leave this preview community. Transfer ownership is not available.');
      return;
    }
    if (target.followed) {
      setGroups(current => current.map(group => group.id === id
        ? {
            ...group,
            followed: false,
            memberIds: (group.memberIds ?? []).filter(memberId => memberId !== sessionUserId),
            followers: Math.max(0, group.followers - 1),
          }
        : group));
      setNotice('Left the community in this session preview only.');
      return;
    }
    if (target.joinApproval === 'approval') {
      const pending = target.joinRequests.some(request => request.requesterId === sessionUserId && request.status === 'pending');
      const approved = target.joinRequests.some(request => request.requesterId === sessionUserId && request.status === 'approved');
      if (approved) {
        setGroups(current => current.map(group => group.id === id ? {
          ...group,
          followed: true,
          memberIds: Array.from(new Set([...(group.memberIds ?? []), sessionUserId])),
        } : group));
        setNotice('Joined this community in the session preview.');
      } else if (pending) {
        setNotice('Your join request is pending in this session preview.');
      } else {
        setGroups(current => current.map(group => group.id === id ? {
          ...group,
          joinRequests: [...group.joinRequests, { id: `request-${Date.now()}`, requesterId: sessionUserId, requesterName: profileName.trim() || 'Your session profile', status: 'pending' }],
        } : group));
        setNotice('Join request added to this session preview only. No owner was notified.');
      }
      return;
    }
    setGroups(current => current.map(group => group.id === id
      ? {
          ...group,
          followed: true,
          memberIds: Array.from(new Set([...(group.memberIds ?? []), sessionUserId])),
          followers: group.followers + 1,
        }
      : group));
    setNotice('Joined the community in this session preview only.');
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
        <ThemePanelBannerImage
          src="/visuals/community-banner-user.jpg"
          overlaySrc="/visuals/community-banner-title-panel-theme-overlay.webp"
          alt="User-supplied Community banner artwork."
          width={2096}
          height={1184}
          fetchPriority="high"
        />
      </header>
      <div className="community-hub__wrap">
        <header className="community-hub__intro community-hub__intro--notice-only">
          <aside className="community-hub__prototype" aria-label="Prototype data notice">
            <strong>Some sections remain prototypes</strong>
            The approved-community directory, account profile and Community Feed use persistent server records. Older sample discussions, role previews and local photo demos are session-only and are not shared.
          </aside>
        </header>

        <CommunityPersistentPanel signedIn={Boolean(platformUserId)} />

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
                <span><strong>Community Feed</strong><small>Read published posts from approved communities you can access.</small></span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </button>
            </div>
          </section>
        ) : tab === 'member-profile' ? (
          <section className="community-hub__profile-page community-hub__panel" aria-labelledby="community-member-profile-title">
            <div className="community-hub__profile-page-head">
              <button type="button" className="community-hub__button community-hub__button--small" onClick={returnFromMemberProfile}>← Back to previous view</button>
              <span className="community-hub__eyebrow">Member profile · illustrative preview</span>
              <h2 id="community-member-profile-title">{selectedMember?.name || 'Member profile unavailable'}</h2>
              <p className="community-hub__muted">Profile details and roles shown here are session previews, not verified accounts or shared member records.</p>
            </div>
            {selectedMember ? <>
              <div className="community-hub__member-profile-summary">
                <div className="community-hub__avatar community-hub__avatar--profile" role="img" aria-label={selectedMemberPhoto ? `${selectedMember.name} profile photo preview` : `Profile initials ${initialsFor(selectedMember.name)}`}>
                  {selectedMemberPhoto ? <img src={selectedMemberPhoto} alt="" /> : initialsFor(selectedMember.name)}
                </div>
                <dl className="community-hub__member-profile-fields">
                  <div><dt>Display name</dt><dd>{selectedMember.name}</dd></div>
                  <div><dt>Community role</dt><dd>{selectedMember.role === 'owner' ? 'Owner · preview' : selectedMember.role === 'moderator' ? 'Moderator · preview' : 'Member · preview'}</dd></div>
                  <div><dt>Short bio</dt><dd>{selectedMemberIsSessionUser ? profileBio || 'No short bio has been added to this session profile.' : 'No bio was provided for this illustrative sample member.'}</dd></div>
                </dl>
              </div>
              <section className="community-hub__detail-section">
                <div className="community-hub__panel-head"><h3>Optional external links</h3><span className="community-hub__sample">Plain links only</span></div>
                {selectedMemberIsSessionUser && socialLinks.length ? (
                  <div className="community-hub__social-list">
                    {socialLinks.map(link => <a className="community-hub__social-link" href={link.url} target="_blank" rel="noopener noreferrer" key={link.platform}>{platformIcon(link.platform)} {link.platform} <ArrowUpRight size={14} aria-hidden="true" /></a>)}
                  </div>
                ) : <p className="community-hub__muted">No public links are available for this profile preview. External accounts are not connected or imported.</p>}
              </section>
              <section className="community-hub__detail-section">
                <div className="community-hub__panel-head"><h3>Community activity</h3><span className="community-hub__sample">Session preview</span></div>
                {selectedMemberPosts.length ? <div className="community-hub__member-activity">
                  {selectedMemberPosts.map(post => <article className="community-hub__reported-post" key={post.id}>
                    <span className="community-hub__sample">{post.sample ? 'Illustrative sample' : 'Session-only post'}</span>
                    {post.text && <p>{post.text}</p>}
                    {post.imagePreview && <img className="community-hub__member-activity-image" src={post.imagePreview} alt="Photo preview in a session-only community post" />}
                    {post.externalUrl && <a href={post.externalUrl} target="_blank" rel="noopener noreferrer">{post.externalUrl}</a>}
                  </article>)}
                </div> : <div className="community-hub__empty"><p className="community-hub__muted">No sample posts are available for this member yet.</p></div>}
              </section>
              <div className="community-hub__profile-page-actions">
                <button type="button" className="community-hub__button" onClick={returnFromMemberProfile}>Back to previous view</button>
                {selectedMemberIsSessionUser && <button type="button" className="community-hub__button community-hub__button--primary" onClick={() => setTab('profile')}>Edit My Profile</button>}
              </div>
            </> : <div className="community-hub__empty"><p className="community-hub__muted">Choose a member from a community or post to view their profile preview.</p><button type="button" className="community-hub__button" onClick={returnToHub}>Community hub</button></div>}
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
                <input id="community-profile-name" className="community-hub__field" value={profileName} onChange={event => updateProfileName(event.target.value.slice(0, 60))} maxLength={60} />
                <label className="community-hub__field-label" htmlFor="community-profile-bio">Short bio</label>
                <textarea id="community-profile-bio" className="community-hub__field community-hub__bio-field" value={profileBio} onChange={event => setProfileBio(event.target.value.slice(0, 240))} maxLength={240} placeholder="A short introduction (optional)" />
                <span className="community-hub__muted">{profileBio.length}/240 characters · session only</span>
              </div>
            </div>
            <div className="community-hub__profile-social">
              <div>
                <span className="community-hub__eyebrow">Optional external links</span>
                <h3>Social pages</h3>
                <p className="community-hub__muted">These are plain external links only. No account connection, contact syncing, messages, or cross-posting.</p>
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
                  <option>Instagram</option><option>YouTube</option><option>Facebook</option><option>Telegram</option><option>WhatsApp</option>
                </select>
                <label htmlFor="community-social-url">Public page URL</label>
                <div className="community-hub__link-edit-row">
                  <input id="community-social-url" className="community-hub__field" type="url" value={socialUrl} onChange={event => { setSocialUrl(event.target.value); setSocialError(''); }} placeholder="https://…" />
                  <button type="button" className="community-hub__button community-hub__button--small" aria-label={`Add ${socialPlatform} link`} onClick={addSocialLink}><Plus size={15} /></button>
                </div>
                {socialError && <p className="community-hub__inline-error" role="alert">{socialError}</p>}
                <p className="community-hub__muted">HTTPS links to the selected service only. Links open externally; DEBI SAKTI does not import contacts, connect accounts, or send messages.</p>
              </div>
            </div>
            <div className="community-hub__profile-page-actions">
              <button type="button" className="community-hub__button" onClick={returnToHub}>Community hub</button>
              <button type="button" className="community-hub__button community-hub__button--primary" onClick={() => { setTab('feed'); setNotice('Profile changes remain in this session preview only.'); }}>Done</button>
            </div>
          </section>
        ) : tab === 'feed' && !activeDiscussion ? (
          <CommunityPersistentFeed signedIn={Boolean(platformUserId)} />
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
                    <div className="community-hub__chips community-hub__community-settings">
                      <span className="community-hub__chip">{selectedCommunity.visibility === 'public' ? 'Public discovery' : 'Unlisted'}</span>
                      <span className="community-hub__chip">{selectedCommunity.joinApproval === 'open' ? 'Open joining' : 'Approval required'}</span>
                      {selectedCommunity.topics.map(topic => <span className="community-hub__chip" key={topic}>{topic}</span>)}
                    </div>
                    <p className="community-hub__muted">{selectedCommunity.description}</p>
                    <div className="community-hub__detail-actions">
                      <button type="button" className={`community-hub__button ${selectedCommunity.followed ? '' : 'community-hub__button--primary'}`} aria-pressed={selectedCommunity.followed} disabled={selectedCommunity.ownerId === sessionUserId || !!currentJoinRequest} onClick={() => toggleFollow(selectedCommunity.id)}>
                        {selectedCommunity.ownerId === sessionUserId ? 'Owner' : selectedCommunity.followed ? 'Leave community' : currentJoinRequest ? 'Request pending' : selectedCommunity.joinApproval === 'approval' ? 'Request to join' : 'Join community'}
                      </button>
                      <button type="button" className="community-hub__button community-hub__button--primary" onClick={openSelectedCommunityFeed}><MessageCircle size={15} /> Open community feed</button>
                    </div>
                    {currentJoinRequest && <p className="community-hub__preview-warning" role="status">Your join request is pending in this session preview. No owner was notified.</p>}
                    <div className="community-hub__detail-section">
                      <h3>Community guidelines</h3>
                      <ol className="community-hub__guidelines">{selectedCommunity.guidelines.map((guideline, index) => <li key={`${index}-${guideline}`}>{guideline}</li>)}</ol>
                    </div>
                    <div className="community-hub__detail-section">
                      <div className="community-hub__panel-head"><h3>Members and roles</h3><span className="community-hub__sample">Illustrative list</span></div>
                      <p className="community-hub__muted">Owner and moderator labels are local previews only; they do not grant actual account permissions.</p>
                      <div className="community-hub__member-list">
                        {communityMembers.map(member => <div className="community-hub__member" key={member.id}>
                          <span className="community-hub__avatar community-hub__avatar--small" aria-hidden="true">{initialsFor(member.name)}</span>
                          <button type="button" className="community-hub__member-name community-hub__member-link" aria-label={`View profile for ${member.name}`} onClick={() => openMemberProfile(member)}>{member.name}</button>
                          <span className="community-hub__role-badge">{member.role === 'owner' ? 'Owner' : member.role === 'moderator' ? 'Moderator' : 'Member'}</span>
                          {selectedCommunity.ownerId === sessionUserId && member.role !== 'owner' && <button type="button" className="community-hub__quiet-button" onClick={() => setCommunityModerator(member, member.role !== 'moderator')}>{member.role === 'moderator' ? 'Remove moderator' : 'Make moderator'}</button>}
                          {member.name !== profileName && <button type="button" className="community-hub__quiet-button" onClick={() => blockAuthor(member.name)}>Hide in this session</button>}
                        </div>)}
                        {!communityMembers.length && <p className="community-hub__muted">No illustrative member names are available for this community yet.</p>}
                      </div>
                    </div>
                  </section>
                </main>
                <aside className="community-hub__detail-side">
                  <section className="community-hub__panel community-hub__moderator community-hub__side-card" aria-labelledby="community-moderator-title">
                    <div className="community-hub__panel-head"><div><span className="community-hub__eyebrow">Community roles</span><h3 id="community-moderator-title">Owner &amp; moderators</h3></div><span className="community-hub__sample">Preview only</span></div>
                    <p className="community-hub__muted"><strong>Owner:</strong> {selectedCommunity.ownerId === sessionUserId ? profileName : selectedCommunity.ownerName}</p>
                    <p className="community-hub__muted"><strong>Moderators:</strong> {selectedCommunity.moderators.length ? selectedCommunity.moderators.map(moderator => moderator.id === sessionUserId ? profileName : moderator.name).join(', ') : 'None listed'}</p>
                    <p className="community-hub__muted">Roles and approvals are not authenticated or shared. These controls are local demonstrations, not real access control.</p>
                    {canModerateSelectedCommunity ? <>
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
                      <div className="community-hub__panel-head"><h3>Join requests</h3><span className="community-hub__sample">Session only</span></div>
                      {selectedCommunity.joinRequests.filter(request => request.status === 'pending').map(request => <article className="community-hub__reported-post" key={request.id}>
                        <strong>{request.requesterName}</strong><p>Pending request · illustrative</p>
                        <div className="community-hub__moderator-actions">
                          <button type="button" className="community-hub__button community-hub__button--small" onClick={() => handleJoinRequest(selectedCommunity.id, request.id, 'approved')}>Approve preview</button>
                          <button type="button" className="community-hub__button community-hub__button--small" onClick={() => handleJoinRequest(selectedCommunity.id, request.id, 'declined')}>Decline preview</button>
                        </div>
                      </article>)}
                      {!selectedCommunity.joinRequests.some(request => request.status === 'pending') && <p className="community-hub__muted">No pending requests in this community preview.</p>}
                    </div>
                    <div className="community-hub__detail-section">
                      <div className="community-hub__panel-head"><h3>Reported posts</h3><span className="community-hub__sample">Session only</span></div>
                      {communityReports.map(post => <article className="community-hub__reported-post" key={post.id}>
                       <button type="button" className="community-hub__profile-link" onClick={() => openMemberProfile(memberForName(post.author))} aria-label={`View profile for ${post.author}`}>{post.author}</button>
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
                    </> : <p className="community-hub__preview-warning">Only the local preview owner/moderator sees management controls. Real role-based authorization is not available.</p>}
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
                      <p><button type="button" className="community-hub__profile-link" onClick={() => openMemberProfile(memberForName(comment.author))} aria-label={`View profile for ${comment.author}`}>{comment.author}</button>{comment.text}</p>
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
                <div className="community-hub__feed-head-actions">
                  <span className="community-hub__sample"><Users size={13} /> Sample communities</span>
                  {tab === 'discover' && <button type="button" className="community-hub__button community-hub__button--primary" onClick={beginCreateCommunity}><Plus size={15} /> Create community</button>}
                </div>
              </div>
              <p className="community-hub__muted">{tab === 'mine' ? 'Your memberships and pending requests are local demonstrations and are not saved or visible to others.' : 'Search or filter illustrative communities by category and topic. Community creation and membership settings are session previews only.'}</p>
              {creatingCommunity && tab === 'discover' && <form className="community-hub__panel community-hub__create-form" aria-label="Create a community preview" onSubmit={createCommunity}>
                <div className="community-hub__panel-head">
                  <div><span className="community-hub__eyebrow">Session preview</span><h3>Create a community</h3></div>
                  <button type="button" className="community-hub__quiet-button" onClick={() => { setCreatingCommunity(false); setCreateCommunityError(''); }}>Cancel</button>
                </div>
                <div className="community-hub__create-grid">
                  <div>
                    <label className="community-hub__field-label" htmlFor="new-community-name">Community name</label>
                    <input id="new-community-name" className="community-hub__field" value={newCommunityName} onChange={event => setNewCommunityName(event.target.value.slice(0, 80))} maxLength={80} required />
                  </div>
                  <div>
                    <label className="community-hub__field-label" htmlFor="new-community-category">Category</label>
                    <select id="new-community-category" className="community-hub__field" value={newCommunityCategory} onChange={event => setNewCommunityCategory(event.target.value as CommunityCategory)}>
                      <option value="deity">Deity</option><option value="temple">Temple</option><option value="festival">Festival</option><option value="interest">Interest</option>
                    </select>
                  </div>
                  <div className="community-hub__create-full">
                    <label className="community-hub__field-label" htmlFor="new-community-description">Description</label>
                    <textarea id="new-community-description" className="community-hub__field community-hub__bio-field" value={newCommunityDescription} onChange={event => setNewCommunityDescription(event.target.value.slice(0, 600))} maxLength={600} required />
                  </div>
                  <div className="community-hub__create-full">
                    <label className="community-hub__field-label" htmlFor="new-community-topics">Topics</label>
                    <input id="new-community-topics" className="community-hub__field" value={newCommunityTopics} onChange={event => setNewCommunityTopics(event.target.value.slice(0, 240))} placeholder="Comma-separated topics (optional)" maxLength={240} />
                  </div>
                  <div className="community-hub__create-full">
                    <label className="community-hub__field-label" htmlFor="new-community-guidelines">Community guidelines</label>
                    <textarea id="new-community-guidelines" className="community-hub__field community-hub__bio-field" value={newCommunityGuidelines} onChange={event => setNewCommunityGuidelines(event.target.value.slice(0, 1200))} maxLength={1200} required />
                    <span className="community-hub__muted">Enter one guideline per line. Up to 8 are shown.</span>
                  </div>
                  <fieldset className="community-hub__setting-group">
                    <legend>Visibility</legend>
                    <label><input type="radio" name="community-visibility" checked={newCommunityVisibility === 'public'} onChange={() => setNewCommunityVisibility('public')} /> Public in discovery</label>
                    <label><input type="radio" name="community-visibility" checked={newCommunityVisibility === 'unlisted'} onChange={() => setNewCommunityVisibility('unlisted')} /> Unlisted from discovery</label>
                  </fieldset>
                  <fieldset className="community-hub__setting-group">
                    <legend>Joining</legend>
                    <label><input type="radio" name="community-join-approval" checked={newCommunityJoinApproval === 'open'} onChange={() => setNewCommunityJoinApproval('open')} /> Join without approval</label>
                    <label><input type="radio" name="community-join-approval" checked={newCommunityJoinApproval === 'approval'} onChange={() => setNewCommunityJoinApproval('approval')} /> Request owner/moderator approval</label>
                  </fieldset>
                </div>
                <p className="community-hub__preview-warning">Visibility, approval settings, ownership, and moderator roles are demonstrations only. They are not enforced for other users.</p>
                {createCommunityError && <p className="community-hub__inline-error" role="alert">{createCommunityError}</p>}
                <div className="community-hub__create-actions">
                  <button type="submit" className="community-hub__button community-hub__button--primary">Create community · session only</button>
                </div>
              </form>}
              <div className="community-hub__discovery-tools">
                <label className="community-hub__field-label" htmlFor="community-search" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>Search communities</label>
                <input id="community-search" className="community-hub__field" style={{ maxWidth: 340 }} value={search} onChange={event => setSearch(event.target.value)} placeholder="Search names, descriptions, categories, or topics" />
                <div className="community-hub__chips" role="group" aria-label="Filter communities by category">
                  {(['all', 'deity', 'temple', 'festival', 'interest'] as const).map(filter => <button key={filter} type="button" className="community-hub__chip" aria-pressed={categoryFilter === filter} onClick={() => setCategoryFilter(filter)}>{filter === 'all' ? 'All communities' : categoryName(filter)}</button>)}
                </div>
                <div className="community-hub__chips community-hub__topic-chips" role="group" aria-label="Filter communities by topic">
                  <button type="button" className="community-hub__chip" aria-pressed={topicFilter === 'all'} onClick={() => setTopicFilter('all')}>All topics</button>
                  {availableTopics.map(topic => <button key={topic} type="button" className="community-hub__chip" aria-pressed={topicFilter === topic} onClick={() => setTopicFilter(topic)}>{topic}</button>)}
                </div>
              </div>
              {visibleGroups.length ? <div className="community-hub__discovery">
                {visibleGroups.map(group => <article className="community-hub__panel community-hub__community-card" key={group.id}>
                  <div className="community-hub__community-card-top">
                    <div>
                      <span className="community-hub__sample">{categoryName(group.category)} · {group.visibility === 'public' ? 'Public' : 'Unlisted'}</span>
                      <h3>{group.name}</h3>
                    </div>
                    {(() => {
                      const isOwner = group.ownerId === sessionUserId;
                      const hasPendingRequest = group.joinRequests.some(request => request.requesterId === sessionUserId && request.status === 'pending');
                      const label = isOwner ? 'Owner' : group.followed ? 'Leave' : hasPendingRequest ? 'Request pending' : group.joinApproval === 'approval' ? 'Request to join' : 'Join';
                      return <button type="button" className={`community-hub__button ${group.followed ? '' : 'community-hub__button--primary'}`} aria-pressed={group.followed} disabled={isOwner || hasPendingRequest} onClick={() => toggleFollow(group.id)}>{isOwner ? label : group.followed ? <><Check size={14} /> {label}</> : hasPendingRequest ? label : <><Plus size={14} /> {label}</>}</button>;
                    })()}
                  </div>
                  <p className="community-hub__muted">{group.description}</p>
                  <div className="community-hub__topic-tags">{group.topics.map(topic => <span className="community-hub__topic-tag" key={topic}>{topic}</span>)}</div>
                  <div className="community-hub__community-meta"><Users size={14} /> {group.followers} illustrative members <span aria-hidden="true">·</span> {group.joinApproval === 'approval' ? 'approval required' : 'open joining'} · not live</div>
                  <button type="button" className="community-hub__button community-hub__button--small" style={{ marginTop: 12 }} onClick={() => openCommunity(group)}>Open community</button>
                </article>)}
              </div> : <div className="community-hub__panel community-hub__empty"><h3>{tab === 'mine' ? 'No joined communities match' : 'No sample communities match'}</h3><p className="community-hub__muted">Try a different category, topic, or search term.</p><button type="button" className="community-hub__button" onClick={() => { setSearch(''); setCategoryFilter('all'); setTopicFilter('all'); }}>Clear filters</button></div>}
            </section>}
          </main>

          <aside className="community-hub__side" aria-label="Community profile and guidance">
            <section className="community-hub__panel community-hub__side-card" aria-labelledby="community-profile-title">
              <div className="community-hub__profile-top">
                <div className="community-hub__avatar" aria-hidden="true">{profilePhoto ? <img src={profilePhoto} alt="" /> : initialsFor(profileName)}</div>
                <div><span className="community-hub__eyebrow">Session profile</span><div className="community-hub__profile-name" id="community-profile-title">{profileName}</div></div>
              </div>
              <p className="community-hub__muted" data-testid="community-platform-user-id">
                {platformUserId ? <>
                  DEBI SAKTI ID: {identity?.dsId ?? 'Not available yet'}
                  {identity?.profileName ? <> · Profile Name: {identity.profileName}</> : null}
                </> : 'Guest preview · no account identity'}
              </p>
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
                  {group.ownerId === sessionUserId ? <span className="community-hub__role-badge">Owner</span> : <button type="button" className="community-hub__quiet-button" aria-label={`Leave ${group.name}`} onClick={() => toggleFollow(group.id)}><Check size={15} /></button>}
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
