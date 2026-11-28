import { useState } from 'react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ShoppingBag, Lock, Mail, User as UserIcon, Eye, EyeOff, ArrowRight } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchParams] = useSearchParams();
  const location = useLocation();
  const redirectTarget = searchParams.get('redirect') || (location.state as any)?.from?.pathname || '/';

  const { register, login } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    const trimmedName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedName || !normalizedEmail || !password) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    // Step 1: Create Account
    try {
      await register(trimmedName, normalizedEmail, password);
    } catch (err: any) {
      console.error('Registration error:', err);
      if (err.response?.status === 409) {
        setErrorMsg('This email is already registered. Please sign in or use another email.');
      } else if (err.response?.status === 400) {
        const fieldErrors = err.response?.data?.errors;
        if (fieldErrors && typeof fieldErrors === 'object') {
          const firstMsg = Object.values(fieldErrors)[0];
          setErrorMsg(typeof firstMsg === 'string' ? firstMsg : 'Invalid input. Please check the form fields.');
        } else {
          setErrorMsg(err.response?.data?.message || 'Invalid input. Please check the form fields.');
        }
      } else if (!err.response || err.code === 'ERR_NETWORK') {
        setErrorMsg('Unable to connect to the server. Please try again.');
      } else if (err.response?.status >= 500) {
        setErrorMsg('An unexpected server error occurred. Please try again later.');
      } else {
        setErrorMsg(err.response?.data?.message || 'Failed to create account. Please try again.');
      }
      setIsLoading(false);
      return;
    }

    // Step 2: Automatically sign in upon successful registration
    try {
      await login(normalizedEmail, password);
      success('Account created successfully! Welcome to FreshCart.');
      navigate(redirectTarget, { replace: true });
    } catch (loginErr: any) {
      console.warn('Auto-login after registration failed:', loginErr);
      success('Account created successfully! Please sign in with your credentials.');
      navigate(`/login?redirect=${encodeURIComponent(redirectTarget)}`, { replace: true });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-border p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-accent shadow-md group-hover:scale-105 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <span className="text-xl font-black text-primary">
              Fresh<span className="text-primary-accent">Cart</span>
            </span>
          </Link>
          <h2 className="text-2xl font-black text-content tracking-tight">Create FreshCart Account</h2>
          <p className="text-xs text-content-secondary">
            Join thousands enjoying fresh farm groceries delivered in 60 minutes
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-content mb-1">Full Name</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-content-secondary">
                <UserIcon className="w-4 h-4" />
              </div>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-border rounded-xl text-xs font-medium text-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                placeholder="Jane Doe"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-content mb-1">Email Address</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-content-secondary">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-border rounded-xl text-xs font-medium text-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                placeholder="jane@example.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-content mb-1">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-content-secondary">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-border rounded-xl text-xs font-medium text-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                placeholder="At least 6 characters"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-content-secondary hover:text-content"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-primary-accent hover:bg-primary-accentHover text-primary-dark font-black text-xs rounded-xl shadow-md flex items-center justify-center gap-2 transition-transform active:scale-98 disabled:opacity-50"
          >
            <span>{isLoading ? 'Creating Account...' : 'Create Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center pt-2 border-t border-border">
          <p className="text-xs text-content-secondary">
            Already have an account?{' '}
            <Link
              to={redirectTarget !== '/' ? `/login?redirect=${encodeURIComponent(redirectTarget)}` : '/login'}
              className="font-bold text-primary hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
