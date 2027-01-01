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

  // AI Assistant states
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  // Stripe Checkout states
  const [payingId, setPayingId] = useState(null);
  const [paymentBanner, setPaymentBanner] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('payment');
    const paidProject = params.get('project');
    if (paymentStatus === 'success') {
      setPaymentBanner(`Stripe Test Payment Successful for "${paidProject || 'Client Project'}"!`);
      window.history.replaceState({}, '', '/');
    } else if (paymentStatus === 'cancelled') {
      setPaymentBanner('Stripe Test Checkout was cancelled. No test charge was made.');
      window.history.replaceState({}, '', '/');
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProjects();
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProjects();
      else setProjects([]);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function fetchProjects() {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('id', { ascending: false });
    if (!error && data) setProjects(data);
  }

  async function handleAuth(e) {
    e.preventDefault();
    setLoading(true);
    setAuthMsg('');
    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setAuthMsg(error.message);
      else setAuthMsg('Account created! You can now sign in.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setAuthMsg(error.message);
    }
    setLoading(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  async function handleAddProject(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    const { error } = await supabase.from('projects').insert([
      {
        title: title.trim(),
        status,
        budget: Number(budget) || 0,
        user_email: user.email,
      },
    ]);
    if (!error) {
      setTitle('');
      setBudget('');
      setStatus('In Progress');
      fetchProjects();
    }
    setLoading(false);
  }

  async function handleDeleteProject(id) {
    await supabase.from('projects').delete().eq('id', id);
    fetchProjects();
  }

  async function handlePayInvoice(proj) {
    setPayingId(proj.id);
    setPaymentBanner('');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: proj.title, budget: proj.budget }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setPaymentBanner(data.error || 'Could not start Stripe checkout.');
        setPayingId(null);
      }
    } catch (err) {
      setPaymentBanner('Network error while connecting to Stripe.');
      setPayingId(null);
    }
  }

  async function handleGenerateProposal(e) {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiError('');
    setAiReply('');

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Failed to generate AI proposal.');
      } else {
        setAiReply(data.reply);
      }
    } catch (err) {
      setAiError('Network error while contacting AI service.');
    } finally {
      setAiLoading(false);
    }
  }

  if (!user) {
    return (
      <main style={styles.container}>
        <div style={styles.authCard}>
          <h1 style={styles.heading}>Client Portal & AI Workspace</h1>
          <p style={styles.subtext}>
            Sign in to manage projects, generate AI scopes, and pay milestone invoices.
          </p>
          <form onSubmit={handleAuth} style={styles.form}>
            <input
              type="email"
              placeholder="Email (e.g. demo@clientportal.com)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={styles.input}
            />
            <input
              type="password"
              placeholder="Password (e.g. Demo1234)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={styles.input}
            />
            <button type="submit" disabled={loading} style={styles.primaryBtn}>
              {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
            </button>
          </form>
          {authMsg && <p style={styles.notice}>{authMsg}</p>}
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setAuthMsg('');
            }}
            style={styles.linkBtn}
          >
            {isSignUp ? 'Already have an account? Sign In' : 'Need an account? Sign Up'}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main style={styles.container}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.heading}>Client Project Portal</h1>
          <p style={styles.subtext}>Signed in as {user.email}</p>
        </div>
        <button onClick={handleSignOut} style={styles.secondaryBtn}>
          Sign Out
        </button>
      </header>

      {paymentBanner && (
        <div style={styles.bannerBox}>
          <span>{paymentBanner}</span>
          <button
            type="button"
            onClick={() => setPaymentBanner('')}
            style={styles.bannerClose}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* AI Project Scope & Proposal Assistant */}
      <section style={styles.aiCard}>
        <div style={styles.aiHeader}>
          <span style={styles.badge}>LIVE AI INTEGRATION</span>
          <h2 style={styles.cardTitle}>AI Project Scope & Proposal Assistant</h2>
        </div>
        <p style={styles.subtext}>
          Describe any website, Shopify store, or AI feature idea below to generate an instant
          client scope, timeline, and budget estimate.
        </p>
        <form onSubmit={handleGenerateProposal} style={styles.form}>
          <textarea
            rows={3}
            placeholder="Example: Build a custom Shopify store with 50 products, size variants, and an AI customer support FAQ widget..."
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            required
            style={styles.textarea}
          />
          <button type="submit" disabled={aiLoading} style={styles.aiBtn}>
            {aiLoading ? 'Generating Proposal with Gemini AI...' : 'Generate Scope & Estimate'}
          </button>
        </form>

        {aiError && <p style={styles.errorBox}>{aiError}</p>}

        {aiReply && (
          <div style={styles.aiOutputBox}>
            <div style={styles.aiOutputHeader}>
              <strong>Generated Proposal Outline</strong>
              <button
                type="button"
                onClick={() => {
                  setTitle(aiPrompt.slice(0, 60));
                  setBudget('650');
                }}
                style={styles.useBtn}
              >
                + Copy to New Project Form
              </button>
            </div>
            <pre style={styles.preText}>{aiReply}</pre>
          </div>
        )}
      </section>

      {/* Add New Project Card */}
      <section style={styles.card}>
        <h2 style={styles.cardTitle}>Add New Project</h2>
        <form onSubmit={handleAddProject} style={styles.rowForm}>
          <input
            type="text"
            placeholder="Project Title (e.g. Shopify Store Redesign)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            style={styles.input}
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={styles.input}
          >
            <option value="In Progress">In Progress</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Completed">Completed</option>
          </select>
          <input
            type="number"
            placeholder="Budget ($ USD)"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            style={styles.input}
          />
          <button type="submit" disabled={loading} style={styles.primaryBtn}>
            {loading ? 'Saving...' : 'Save Project'}
          </button>
        </form>
      </section>

      {/* Active Projects List */}
      <section style={styles.card}>
        <div style={styles.aiHeader}>
          <span style={styles.stripeBadge}>STRIPE TEST MODE</span>
          <h2 style={styles.cardTitle}>Active Projects & Invoices ({projects.length})</h2>
        </div>
        {projects.length === 0 ? (
          <p style={styles.subtext}>No projects yet. Add your first project above!</p>
        ) : (
          <div style={styles.list}>
            {projects.map((proj) => (
              <div key={proj.id} style={styles.projectItem}>
                <div>
                  <strong style={styles.projectTitle}>{proj.title}</strong>
                  <div style={styles.meta}>
                    Status: <span>{proj.status}</span> • Budget: <span>${proj.budget}</span>
                  </div>
                </div>
                <div style={styles.actionGroup}>
                  <button
                    type="button"
                    onClick={() => handlePayInvoice(proj)}
                    disabled={payingId === proj.id}
                    style={styles.payBtn}
                  >
                    {payingId === proj.id ? 'Opening Stripe...' : 'Pay Invoice (Stripe Test)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProject(proj.id)}
                    style={styles.deleteBtn}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

const styles = {
  container: {
    maxWidth: '820px',
    margin: '0 auto',
    padding: '24px 16px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    color: '#0f172a',
  },
  authCard: {
    maxWidth: '420px',
    margin: '60px auto',
    padding: '28px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '24px',
  },
  heading: {
    fontSize: '24px',
    fontWeight: '700',
    margin: '0 0 4px 0',
  },
  subtext: {
    fontSize: '14px',
    color: '#475569',
    margin: '0 0 16px 0',
  },
  bannerBox: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderRadius: '10px',
    backgroundColor: '#ecfdf5',
    border: '1px solid #6ee7b7',
    color: '#065f46',
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '20px',
  },
  bannerClose: {
    background: 'none',
    border: '1px solid #6ee7b7',
    borderRadius: '6px',
    padding: '4px 10px',
    color: '#065f46',
    fontSize: '12px',
    cursor: 'pointer',
  },
  card: {
    padding: '20px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    marginBottom: '20px',
  },
  aiCard: {
    padding: '20px',
    borderRadius: '12px',
    border: '2px solid #6366f1',
    backgroundColor: '#f8fafc',
    marginBottom: '20px',
  },
  aiHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
    marginBottom: '6px',
  },
  badge: {
    fontSize: '11px',
    fontWeight: '700',
    padding: '3px 8px',
    borderRadius: '999px',
    backgroundColor: '#e0e7ff',
    color: '#4338ca',
  },
  stripeBadge: {
    fontSize: '11px',
    fontWeight: '700',
    padding: '3px 8px',
    borderRadius: '999px',
    backgroundColor: '#dcfce7',
    color: '#15803d',
  },
  cardTitle: {
    fontSize: '18px',
    fontWeight: '600',
    margin: '0 0 12px 0',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  rowForm: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: '10px',
  },
  input: {
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '14px',
    width: '100%',
    boxSizing: 'border-box',
  },
  textarea: {
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '14px',
    width: '100%',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },
  primaryBtn: {
    padding: '10px 16px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0f172a',
    color: '#ffffff',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
  },
  aiBtn: {
    padding: '11px 16px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#4f46e5',
    color: '#ffffff',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
  },
  secondaryBtn: {
    padding: '8px 14px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontWeight: '600',
    fontSize: '13px',
    cursor: 'pointer',
  },
  linkBtn: {
    marginTop: '12px',
    background: 'none',
    border: 'none',
    color: '#4f46e5',
    fontSize: '13px',
    cursor: 'pointer',
    padding: 0,
  },
  useBtn: {
    padding: '5px 10px',
    borderRadius: '6px',
    border: '1px solid #6366f1',
    backgroundColor: '#ffffff',
    color: '#4338ca',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  actionGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  payBtn: {
    padding: '6px 12px',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: '#16a34a',
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  deleteBtn: {
    padding: '6px 12px',
    borderRadius: '6px',
    border: '1px solid #fecaca',
    backgroundColor: '#fef2f2',
    color: '#dc2626',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  notice: {
    marginTop: '10px',
    fontSize: '13px',
    color: '#0369a1',
  },
  errorBox: {
    marginTop: '12px',
    padding: '10px',
    borderRadius: '8px',
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    fontSize: '13px',
  },
  aiOutputBox: {
    marginTop: '14px',
    padding: '14px',
    borderRadius: '8px',
    backgroundColor: '#ffffff',
    border: '1px solid #c7d2fe',
  },
  aiOutputHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '8px',
    fontSize: '14px',
  },
  preText: {
    whiteSpace: 'pre-wrap',
    fontFamily: 'inherit',
    fontSize: '13px',
    lineHeight: '1.5',
    margin: 0,
    color: '#1e293b',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  projectItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    gap: '10px',
  },
  projectTitle: {
    fontSize: '15px',
    display: 'block',
    marginBottom: '2px',
  },
  meta: {
    fontSize: '13px',
    color: '#64748b',
  },
};
