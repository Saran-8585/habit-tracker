import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, Eye, EyeOff } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      addToast('Welcome back!', 'success');
      navigate(user.has_onboarded ? '/dashboard' : '/onboarding');
    } catch (err) {
      addToast(err.response?.data?.error || 'Login failed', 'error');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary mx-auto flex items-center justify-center mb-4">
            <Flame size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">HabitTracker</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Build better habits, every day</p>
        </div>

        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password</label>
                <div className="relative">
                  <Input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <Button type="submit" className="w-full" loading={loading}>Sign In</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border-primary/20 bg-primary/5 dark:bg-primary/10">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-primary mb-2">Demo Credentials</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { setEmail('alex@habits.com'); setPassword('habit123'); }}
                className="p-2 rounded text-xs text-left bg-white/50 dark:bg-gray-800/50 hover:bg-primary/10 dark:hover:bg-primary/20 transition-colors cursor-pointer">
                <p className="font-medium text-gray-800 dark:text-gray-200">Alex</p>
                <p className="text-gray-500 dark:text-gray-400">alex@habits.com</p>
                <p className="text-primary font-mono">habit123</p>
              </button>
              <button type="button" onClick={() => { setEmail('priya@habits.com'); setPassword('habit123'); }}
                className="p-2 rounded text-xs text-left bg-white/50 dark:bg-gray-800/50 hover:bg-primary/10 dark:hover:bg-primary/20 transition-colors cursor-pointer">
                <p className="font-medium text-gray-800 dark:text-gray-200">Priya</p>
                <p className="text-gray-500 dark:text-gray-400">priya@habits.com</p>
                <p className="text-primary font-mono">habit123</p>
              </button>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-gray-500">
          Don't have an account? <Link to="/register" className="text-primary font-medium hover:underline">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
