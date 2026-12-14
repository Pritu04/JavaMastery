import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageSquare, PlusCircle, Search, Send, Trash2 } from 'lucide-react';
import { CommunityPost } from '../types/domain';
import { api, ensureArray, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { MobileSheetModal } from '../components/MobileSheetModal';

const CATEGORIES = ['All', 'Q&A', 'Discussion', 'Study Group', 'Arena', 'Project Showcase'] as const;

export function CommunityPage() {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [filter, setFilter] = useState<(typeof CATEGORIES)[number]>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<Exclude<(typeof CATEGORIES)[number], 'All'>>('Q&A');
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<number | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mobileComposerOpen, setMobileComposerOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, isSuperAdmin, notify } = useAuth();

  const loadPosts = async () => {
    try {
      const { data } = await api.get<CommunityPost[]>('/community/posts');
      setPosts(ensureArray<CommunityPost>(data));
    } catch (err) {
      notify(extractApiError(err, 'Unable to load community posts'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, [user?.id]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      notify('Sign in first to start a discussion', 'info');
      return;
    }
    setPublishing(true);
    try {
      const { data } = await api.post<CommunityPost>('/community/posts', { title, body, category });
      setPosts((prev) => [data, ...prev]);
      setTitle('');
      setBody('');
      setMobileComposerOpen(false);
      notify('Post published to community', 'success');
    } catch (err) {
      notify(extractApiError(err, 'Could not publish post'), 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleLike = async (postId: number) => {
    if (!isAuthenticated) {
      notify('Sign in to like discussions', 'info');
      return;
    }
    try {
      const { data } = await api.post(`/community/posts/${postId}/like`);
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, likesCount: data.likesCount, likedByMe: data.likedByMe } : p))
      );
    } catch (err) {
      notify(extractApiError(err, 'Action failed'), 'error');
    }
  };

  const handleReply = async (postId: number) => {
    const text = (replyDrafts[postId] ?? '').trim();
    if (!text) return;
    if (!isAuthenticated) {
      notify('Sign in to reply', 'info');
      return;
    }
    try {
      const { data } = await api.post(`/community/posts/${postId}/comments`, { body: text });
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, data] } : p))
      );
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
      notify('Reply posted', 'success');
    } catch (err) {
      notify(extractApiError(err, 'Could not post reply'), 'error');
    }
  };

  const handleDeletePost = async (postId: number) => {
    try {
      await api.delete(`/community/posts/${postId}`);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setConfirmDeletePostId(null);
      notify('Discussion deleted', 'success');
    } catch (err) {
      notify(extractApiError(err, 'Could not delete discussion'), 'error');
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: posts.length };
    for (const cat of CATEGORIES) {
      if (cat !== 'All') counts[cat] = 0;
    }
    for (const p of posts) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [posts]);

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      if (filter !== 'All' && p.category !== filter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q)
      );
    });
  }, [posts, filter, searchQuery]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400 mb-1.5">Developer Community</p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Ask questions, form study squads &amp; showcase builds
          </h1>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search community discussions"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search posts or authors..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-[#0B1120] dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setMobileComposerOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>New Post</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === cat
                ? 'bg-blue-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-600'
            }`}
          >
            {cat} ({categoryCounts[cat] ?? 0})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Posts Stream */}
        <div className="lg:col-span-8 space-y-4">
          {loading ? (
            <div className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120]" />
          ) : visiblePosts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-8 sm:p-10 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No discussions match your current filter{searchQuery ? ` for "${searchQuery}"` : ''}.
              </p>
              {(filter !== 'All' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilter('All');
                    setSearchQuery('');
                  }}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            visiblePosts.map((post) => {
              const canDelete = Boolean(user && (post.userId === user.id || isAdmin || isSuperAdmin));
              return (
                <article
                  key={post.id}
                  className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="min-w-0">
                      <span className="font-semibold text-cyan-700 dark:text-cyan-400">{post.category}</span> ·{' '}
                      <strong className="text-slate-900 dark:text-slate-200">{post.fullName}</strong> (@{post.username})
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                      {canDelete && (
                        confirmDeletePostId === post.id ? (
                          <span className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeletePost(post.id)}
                              className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-500 cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePostId(null)}
                              className="rounded border border-slate-300 px-2 py-0.5 text-[11px] text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePostId(post.id)}
                            aria-label={`Delete discussion ${post.title}`}
                            className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">{post.title}</h2>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">{post.body}</p>

                  <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-slate-200 dark:border-slate-800/80 text-xs">
                    <button
                      type="button"
                      onClick={() => handleLike(post.id)}
                      className={`inline-flex items-center gap-1.5 font-medium transition-colors cursor-pointer ${
                        post.likedByMe
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${post.likedByMe ? 'fill-rose-600 dark:fill-rose-400' : ''}`} />
                      <span className="font-mono tabular-nums">{post.likesCount}</span>
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <MessageSquare className="h-4 w-4" />
                      {post.comments.length} Replies
                    </span>
                  </div>

                  {/* Comments */}
                  {post.comments.length > 0 && (
                    <div className="space-y-2.5 pt-2">
                      {post.comments.map((c) => (
                        <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800/80 dark:bg-[#060913] p-3 text-xs">
                          <span className="font-semibold text-cyan-700 dark:text-cyan-300">@{c.username}</span>{' '}
                          <span className="text-slate-500 dark:text-slate-400">· {new Date(c.createdAt).toLocaleTimeString()}</span>
                          <p className="mt-1 text-slate-700 dark:text-slate-200 leading-relaxed">{c.body}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleReply(post.id);
                    }}
                    className="flex flex-col sm:flex-row gap-2 pt-1"
                  >
                    <input
                      id={`community-reply-${post.id}`}
                      name={`reply-${post.id}`}
                      aria-label={`Reply to ${post.title}`}
                      type="text"
                      value={replyDrafts[post.id] ?? ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                      placeholder={isAuthenticated ? 'Write a helpful reply...' : 'Sign in to reply'}
                      className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Reply</span>
                    </button>
                  </form>
                </article>
              );
            })
          )}
        </div>

        {/* New Post Composer (Desktop Sticky Rail) */}
        <aside className="hidden lg:block lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-5 sm:p-6 lg:sticky lg:top-20 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Start a Discussion</h2>
            {!isAuthenticated ? (
              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-3">
                <p>Sign in with your student account to publish questions, study groups, or project demos.</p>
                <Link to="/auth" className="inline-block rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white">
                  Login / Register
                </Link>
              </div>
            ) : (
              <form onSubmit={handleCreatePost} className="space-y-3">
                <div>
                  <label htmlFor="community-post-board" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Board</label>
                  <select
                    id="community-post-board"
                    name="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="community-post-title" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Title</label>
                  <input
                    id="community-post-title"
                    name="title"
                    type="text"
                    required
                    minLength={4}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., How to tune HikariCP pool size?"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500"
                  />
                </div>
                <div>
                  <label htmlFor="community-post-details" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Details</label>
                  <textarea
                    id="community-post-details"
                    name="body"
                    rows={4}
                    required
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Share context, stack trace, or project link..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={publishing}
                  className="w-full rounded-lg bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                >
                  {publishing ? 'Publishing...' : 'Publish Discussion'}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>

      <MobileSheetModal
        open={mobileComposerOpen}
        onClose={() => setMobileComposerOpen(false)}
        badge="Developer Community"
        title="Start a Discussion"
        subtitle="Ask a Java/Spring Boot question or share a DevSpace project milestone."
      >
        {!isAuthenticated ? (
          <div className="text-xs text-slate-600 dark:text-slate-300 space-y-3">
            <p>Sign in with your student account to publish questions, study groups, or project demos.</p>
            <Link
              to="/auth"
              onClick={() => setMobileComposerOpen(false)}
              className="inline-block rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white"
            >
              Login / Register
            </Link>
          </div>
        ) : (
          <form onSubmit={handleCreatePost} className="space-y-3">
            <div>
              <label htmlFor="mobile-community-post-board" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Board</label>
              <select
                id="mobile-community-post-board"
                name="category"
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mobile-community-post-title" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Title</label>
              <input
                id="mobile-community-post-title"
                name="title"
                type="text"
                required
                minLength={4}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., How to tune HikariCP pool size?"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500"
              />
            </div>
            <div>
              <label htmlFor="mobile-community-post-details" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Details</label>
              <textarea
                id="mobile-community-post-details"
                name="body"
                rows={4}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Share context, stack trace, or project link..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500"
              />
            </div>
            <button
              type="submit"
              disabled={publishing}
              className="w-full rounded-lg bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
            >
              {publishing ? 'Publishing...' : 'Publish Discussion'}
            </button>
          </form>
        )}
      </MobileSheetModal>
    </div>
  );
}
