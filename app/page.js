'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function ClientPortal() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [authMsg, setAuthMsg] = useState('');
  const [projects, setProjects] = useState([]);
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('In Progress');
  const [budget, setBudget] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProjects();
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProjects();
    });
    return () => subscription.unsubscribe();
  }, []);

  async function fetchProjects() {
    const { data } = await supabase.from('projects').select('*').order('id', { ascending: false });
    if (data) setProjects(data);
  }

  async function handleAuth(e) {
    e.preventDefault();
    setLoading(true);
    setAuthMsg('');
    const { error } = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthMsg(error.message);
    setLoading(false);
  }

  async function addProject(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    const { error } = await supabase.from('projects').insert([
      { title: title.trim(), status, budget: budget || '$500', user_email: user.email }
    ]);
    if (!error) {
      setTitle('');
      setBudget('');
      fetchProjects();
    }
    setLoading(false);
  }

  async function deleteProject(id) {
    await supabase.from('projects').delete().eq('id', id);
    fetchProjects();
  }

  if (!user) {
    return (
      <main style={{ maxWidth: 420, margin: '48px auto', padding: 24, background: '#fff', borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <h1 style={{ fontSize: 22, marginBottom: 6 }}>Client Portal & Project Hub</h1>
        <p style={{ color: '#64748b', fontSize: 14, marginBottom: 20 }}>
          {isSignUp ? 'Create a client account to manage projects' : 'Sign in to view your active projects'}
        </p>
        <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ padding: 12, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 15 }}
          />
          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ padding: 12, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 15 }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{ padding: 12, borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 600, fontSize: 15, cursor: 'pointer' }}
          >
            {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>
        </form>
        {authMsg && <p style={{ color: '#dc2626', fontSize: 13, marginTop: 12 }}>{authMsg}</p>}
        <button
          onClick={() => setIsSignUp(!isSignUp)}
          style={{ marginTop: 16, background: 'none', border: 'none', color: '#2563eb', fontSize: 14, cursor: 'pointer', padding: 0 }}
        >
          {isSignUp ? 'Already have an account? Sign In' : 'Need an account? Sign Up'}
        </button>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 820, margin: '24px auto', padding: '0 16px' }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, background: '#fff', padding: 20, borderRadius: 12, boxShadow: '0 2px 10px rgba(0,0,0,0.05)', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, margin: 0 }}>Client Portal Dashboard</h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>Signed in as {user.email}</p>
        </div>
        <button
          onClick={() => supabase.auth.signOut()}
          style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontWeight: 500 }}
        >
          Sign Out
        </button>
      </header>

      <section style={{ background: '#fff', padding: 20, borderRadius: 12, boxShadow: '0 2px 10px rgba(0,0,0,0.05)', marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, marginTop: 0 }}>Add New Client Project</h2>
        <form onSubmit={addProject} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <input
            type="text"
            placeholder="Project title (e.g., Shopify Store Redesign)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            style={{ flex: '1 1 220px', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
          >
            <option>In Progress</option>
            <option>Review Ready</option>
            <option>Completed</option>
          </select>
          <input
            type="text"
            placeholder="Budget (e.g., $600)"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            style={{ width: 130, padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{ padding: '10px 18px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
          >
            + Add Project
          </button>
        </form>
      </section>

      <section style={{ background: '#fff', padding: 20, borderRadius: 12, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
        <h2 style={{ fontSize: 16, marginTop: 0 }}>Active Projects ({projects.length})</h2>
        {projects.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: 14 }}>No projects yet. Add your first project above!</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {projects.map((p) => (
              <div key={p.id} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: 14, border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <div>
                  <strong style={{ display: 'block', fontSize: 15 }}>{p.title}</strong>
                  <span style={{ fontSize: 13, color: '#64748b' }}>Status: {p.status} • Budget: {p.budget}</span>
                </div>
                <button
                  onClick={() => deleteProject(p.id)}
                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', fontSize: 13 }}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
