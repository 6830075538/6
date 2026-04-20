import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Cloud, 
  LogIn, 
  UserPlus, 
  LogOut, 
  Save, 
  RefreshCw, 
  AlertCircle,
  CheckCircle2,
  FileText
} from 'lucide-react';
import { cn } from '../lib/utils';

interface PlotData {
  id: string;
  created_at: string;
  content: string;
  user_id: string;
}

export function AuthSection({ onAuthSuccess }: { onAuthSuccess?: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (onAuthSuccess) onAuthSuccess();
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMessage('Sign up successful! Please check your email for confirmation.');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={handleAuth} className="w-full space-y-4">
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase tracking-widest text-text-sub">Email</label>
          <input 
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-white border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-all"
            placeholder="writer@example.com"
            required
          />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase tracking-widest text-text-sub">Password</label>
          <input 
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-white border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-all"
            placeholder="••••••••"
            required
          />
        </div>

        <button 
          type="submit"
          className="w-full py-3 bg-accent text-white rounded-xl font-bold text-sm shadow-lg shadow-accent/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
          disabled={loading}
        >
          {loading ? <RefreshCw className="animate-spin" size={18} /> : (isLogin ? <LogIn size={18} /> : <UserPlus size={18} />)}
          {isLogin ? 'Sign In' : 'Create Account'}
        </button>
      </form>

      <button 
        onClick={() => setIsLogin(!isLogin)}
        className="block mx-auto mt-6 text-xs font-bold text-text-sub hover:text-accent transition-colors underline underline-offset-4"
      >
        {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
      </button>

      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-red-600 text-xs"
          >
            <AlertCircle size={14} />
            <span>{error}</span>
          </motion.div>
        )}
        {message && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 p-4 bg-green-50 border border-green-100 rounded-xl flex items-center gap-3 text-green-600 text-xs"
          >
            <CheckCircle2 size={14} />
            <span>{message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function SupabaseDashboard() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [plots, setPlots] = useState<PlotData[]>([]);
  const [newPlotContent, setNewPlotContent] = useState('');

  // Handle Auth State
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch Plots for current user
  useEffect(() => {
    if (session?.user?.id) {
      fetchPlots();
    }
  }, [session]);

  const fetchPlots = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('Plotweave')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setPlots(data || []);
    }
    setLoading(false);
  };

  const savePlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlotContent.trim()) return;

    setLoading(true);
    const { error } = await supabase
      .from('Plotweave')
      .insert([
        { 
          content: newPlotContent, 
          user_id: session.user.id,
          created_at: new Date().toISOString()
        }
      ]);

    if (error) {
      setError(error.message);
    } else {
      setNewPlotContent('');
      fetchPlots();
      setMessage('Plot saved to cloud!');
    }
    setLoading(false);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setPlots([]);
  };

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 max-w-md mx-auto">
        <div className="w-16 h-16 bg-accent/10 text-accent rounded-2xl flex items-center justify-center mb-6">
          <Cloud size={32} />
        </div>
        <h2 className="text-2xl font-bold mb-2">Supabase Cloud Sync</h2>
        <p className="text-text-sub text-center text-sm mb-8 italic">
          Sign in to sync your story plots to the cloud database.
        </p>

        <AuthSection />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-8 max-w-4xl mx-auto overflow-auto custom-scrollbar">
      <header className="flex justify-between items-center mb-8 bg-accent-soft p-6 rounded-[2rem] border border-border/50">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-accent shadow-sm">
            <Cloud size={24} />
          </div>
          <div>
            <h2 className="text-lg font-bold">Cloud Dashboard</h2>
            <p className="text-xs text-text-sub opacity-70 truncate max-w-[200px]">{session.user.email}</p>
          </div>
        </div>
        <button 
          onClick={signOut}
          className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-red-500 hover:bg-white rounded-xl transition-all border border-transparent hover:border-red-100"
        >
          <LogOut size={16} />
          Logout
        </button>
      </header>

      <main className="space-y-12">
        {/* New Plot Section */}
        <section className="bg-white border border-border rounded-[2.5rem] p-8 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-widest text-text-sub mb-6 px-1">Save New Plot Part</h3>
          <form onSubmit={savePlot} className="space-y-6">
            <textarea 
              value={newPlotContent}
              onChange={(e) => setNewPlotContent(e.target.value)}
              className="w-full bg-bg border border-border rounded-2xl p-6 text-sm font-serif italic focus:outline-none focus:border-accent transition-all min-h-[150px]"
              placeholder="What part of the story did the AI generate? Save it to the cloud..."
              required
            />
            <div className="flex justify-end">
              <button 
                type="submit"
                disabled={loading || !newPlotContent.trim()}
                className="px-8 py-3 bg-accent text-white rounded-xl font-bold text-sm shadow-lg shadow-accent/20 flex items-center gap-2 hover:scale-105 transition-all disabled:opacity-50"
              >
                <Save size={18} />
                Save to Plotweave
              </button>
            </div>
          </form>
        </section>

        {/* List Section */}
        <section>
          <div className="flex justify-between items-center mb-6 px-2">
            <h3 className="text-sm font-bold uppercase tracking-widest text-text-sub">Cloud History</h3>
            <button 
              onClick={fetchPlots}
              className="p-2 hover:bg-bg rounded-lg transition-colors text-text-sub"
              title="Refresh plots"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="space-y-4">
            {plots.length === 0 ? (
              <div className="text-center py-20 bg-bg/50 rounded-[2rem] border-2 border-dashed border-border flex flex-col items-center">
                <FileText size={48} className="text-border mb-4" />
                <p className="text-sm font-bold text-text-sub">No cloud plots yet</p>
                <p className="text-xs text-text-sub opacity-50 italic">Your saved story bits will appear here.</p>
              </div>
            ) : (
              plots.map((plot) => (
                <motion.div 
                  key={plot.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white border border-border rounded-2xl p-6 hover:border-accent transition-all group"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-accent" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-text-sub">
                        {new Date(plot.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm font-serif italic leading-relaxed text-text-main line-clamp-4">
                    {plot.content}
                  </p>
                </motion.div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
