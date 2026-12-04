import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageSquare, Send } from 'lucide-react';
import { CommunityPost } from '../types/domain';
import { api, ensureArray, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['All', 'Q&A', 'Discussion', 'Study Group', 'Arena', 'Project Showcase'] as const;

export function CommunityPage() {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [filter, setFilter] = useState<(typeof CATEGORIES)[number]>('All');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<Exclude<(typeof CATEGORIES)[number], 'All'>>('Q&A');
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const { isAuthenticated, notify } = useAuth();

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
  }, []);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      notify('Sign in first to start a discussion', 'info');
      return;
    }
    try {
      const { data } = await api.post<CommunityPost>('/community/posts', { title, body, category });
      setPosts((prev) => [data, ...prev]);
      setTitle('');
      setBody('');
      notify('Post published to community', 'success');
    } catch (err) {
      notify(extractApiError(err, 'Could not publish post'), 'error');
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
    } catch (err) {
      notify(extractApiError(err, 'Could not post reply'), 'error');
    }
  };

  const visiblePosts = filter === 'All' ? posts : posts.filter((p) => p.category === filter);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400 mb-2">Developer Community</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
          Ask questions, form study squads &amp; showcase builds
        </h1>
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
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Posts Stream */}
        <div className="lg:col-span-8 space-y-4">
          {loading ? (
            <div className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120]" />
          ) : visiblePosts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-10 text-center text-sm text-slate-600 dark:text-slate-400">
              No discussions in {filter} yet. Be the first to post!
            </div>
          ) : (
            visiblePosts.map((post) => (
              <article key={post.id} className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {post.category} · <strong className="text-slate-900 dark:text-slate-200">{post.fullName}</strong> (@{post.username})
                  </span>
                  <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                </div>

                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">{post.title}</h2>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{post.body}</p>

                <div className="flex items-center gap-5 pt-2 border-t border-slate-200 dark:border-slate-800/80 text-xs">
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

                <div className="flex gap-2 pt-1">
                  <input
                    id={`community-reply-${post.id}`}
                    name={`reply-${post.id}`}
                    aria-label={`Reply to ${post.title}`}
                    type="text"
                    value={replyDrafts[post.id] ?? ''}
                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                    placeholder={isAuthenticated ? 'Write a helpful reply...' : 'Sign in to reply'}
                    className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => handleReply(post.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Reply</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>

        {/* New Post Composer */}
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 lg:sticky lg:top-20 space-y-4">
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
                  className="w-full rounded-lg bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  Publish Discussion
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
