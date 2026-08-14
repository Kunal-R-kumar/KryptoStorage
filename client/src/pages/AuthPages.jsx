import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Github, Mail, Moon, Phone, ShieldCheck, Sun, Vault } from 'lucide-react';
import { Button, Card, Input, PasswordInput, Textarea } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { useToast } from '../context/ToastContext';
import { usePasswordStrength } from '../hooks/usePasswordStrength';

const password = z.string().min(10).regex(/[A-Z]/).regex(/[a-z]/).regex(/\d/).regex(/[^A-Za-z0-9]/);
const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password,
  confirmPassword: z.string(),
  acceptRecovery: z.literal(true, { errorMap: () => ({ message: 'Confirm that you will save the recovery phrase.' }) })
}).refine((data) => data.password === data.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
const resetSchema = z.object({
  email: z.string().email(),
  recoveryPhrase: z.string().min(20),
  newPassword: password,
  confirmPassword: z.string(),
  confirmRecovery: z.literal(true, { errorMap: () => ({ message: 'Confirm that you understand recovery reset.' }) })
}).refine((data) => data.newPassword === data.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });

function AuthShell({ title, body, children }) {
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'));
  const [contactOpen, setContactOpen] = useState(false);
  function toggleDark() {
    document.documentElement.classList.toggle('dark');
    setDark(document.documentElement.classList.contains('dark'));
  }
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#99f6e4,transparent_30%),linear-gradient(135deg,#f8fafc,#eef2ff,#f0fdfa)] dark:bg-[radial-gradient(circle_at_top_left,#115e59,transparent_30%),linear-gradient(135deg,#020617,#111827,#042f2e)]">
      <header className="sticky top-0 z-30 border-b border-white/40 bg-white/70 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-950 dark:text-white"><ShieldCheck className="h-7 w-7 text-teal-600" />Kryptostorage</Link>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Button size="sm" variant="ghost" onClick={() => setContactOpen((open) => !open)} title="Contact developer">
                <Mail className="h-4 w-4" />
                Contact
              </Button>
              {contactOpen && (
                <div className="absolute right-0 mt-2 grid w-72 gap-2 rounded-md border border-slate-200 bg-white p-3 text-sm shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <p className="font-semibold dark:text-white">Contact developer</p>
                  <a className="flex min-w-0 items-center gap-2 text-teal-700 dark:text-teal-300" href="tel:+918708719044"><Phone className="h-4 w-4 shrink-0" />+91 8708719044</a>
                  <a className="flex min-w-0 items-center gap-2 truncate text-teal-700 dark:text-teal-300" href="mailto:kkumar021104@gmail.com" title="kkumar021104@gmail.com"><Mail className="h-4 w-4 shrink-0" />kkumar021104@gmail.com</a>
                  <a className="flex min-w-0 items-center gap-2 truncate text-teal-700 dark:text-teal-300" href="https://github.com/kunal-r-kumar" target="_blank" rel="noreferrer" title="https://github.com/kunal-r-kumar"><Github className="h-4 w-4 shrink-0" />github.com/kunal-r-kumar</a>
                </div>
              )}
            </div>
            <Button size="icon" variant="ghost" onClick={toggleDark} title="Toggle theme">{dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</Button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid min-h-[calc(100vh-7rem)] max-w-6xl items-center gap-8 px-4 py-8 lg:grid-cols-[1fr_440px]">
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="text-slate-950 dark:text-white">
          <h1 className="max-w-2xl text-4xl font-bold leading-tight md:text-6xl">{title}</h1>
          <p className="mt-5 max-w-xl text-lg text-slate-600 dark:text-slate-300">{body}</p>
          <div className="mt-8 flex max-w-xl items-start gap-3 text-sm text-slate-600 dark:text-slate-300"><Vault className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" /><span>AES-256-GCM storage encryption and RSA-4096 key wrapping for private media vaults</span></div>
        </motion.section>
        <Card>{children}</Card>
      </div>
      <footer className="px-4 pb-5 text-center text-sm text-slate-600 dark:text-slate-300">Kryptostorage developed by <a className="font-semibold text-teal-700 dark:text-teal-300" href="https://github.com/kunal-r-kumar" target="_blank" rel="noreferrer">Kunal</a></footer>
    </div>
  );
}

export function Landing() {
  return (
    <AuthShell title="Kryptostorage" body="Secure encrypted storage for private audio, image, and video files, with controlled sharing for registered recipients.">
      <div className="grid gap-3">
        <h2 className="text-2xl font-bold dark:text-white">Your private media vault</h2>
        <p className="text-slate-600 dark:text-slate-300">Create an account to generate your RSA key pair, protect your private key, and store encrypted media in one place.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button as="span" onClick={() => location.assign('/register')}>Create account</Button>
          <Button variant="secondary" onClick={() => location.assign('/login')}>Login</Button>
        </div>
      </div>
    </AuthShell>
  );
}

export function Register() {
  const { register: signup } = useAuth();
  const navigate = useNavigate();
  const { show } = useToast();
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(registerSchema) });
  const strength = usePasswordStrength(watch('password'));
  async function submit(values) {
    const data = await signup({ fullName: values.fullName, email: values.email, password: values.password });
    navigate('/recovery-phrase', { state: { phrase: data.recoveryPhrase } });
  }
  return (
    <AuthShell title="Create your Kryptostorage vault." body="Your recovery phrase appears once. Store it offline before uploading encrypted media.">
      <form onSubmit={handleSubmit(submit, () => show('Check the form', 'Use a strong password with upper, lower, number, and symbol.'))} className="grid gap-4">
        <Input label="Full name" {...register('fullName')} error={errors.fullName?.message} />
        <Input label="Email" type="email" {...register('email')} error={errors.email?.message} />
        <PasswordInput label="Password" {...register('password')} error={errors.password?.message} />
        <PasswordInput label="Confirm password" {...register('confirmPassword')} error={errors.confirmPassword?.message} />
        <div className="h-2 rounded bg-slate-200 dark:bg-slate-800"><div className="h-full rounded bg-teal-600 transition-all" style={{ width: `${strength.score * 20}%` }} /></div>
        <p className="text-xs text-slate-500">Strength: {strength.label}</p>
        <label className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" className="mt-1" {...register('acceptRecovery')} />I understand the recovery phrase is shown once and must be saved.</label>
        {errors.acceptRecovery && <p className="text-xs text-rose-600">{errors.acceptRecovery.message}</p>}
        <Button loading={isSubmitting}>Register</Button>
        <Link className="text-sm text-teal-700 dark:text-teal-300" to="/login">Already have an account?</Link>
      </form>
    </AuthShell>
  );
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(loginSchema) });
  async function submit(values) {
    await login(values);
    navigate('/app');
  }
  return (
    <AuthShell title="Welcome back to Kryptostorage." body="Access your encrypted media vault with bearer-token authentication.">
      <form onSubmit={handleSubmit(submit)} className="grid gap-4">
        <Input label="Email" type="email" {...register('email')} error={errors.email?.message} />
        <PasswordInput label="Password" {...register('password')} error={errors.password?.message} />
        <Button loading={isSubmitting}>Login</Button>
        <div className="flex justify-between text-sm"><Link to="/forgot-password" className="text-teal-700 dark:text-teal-300">Forgot password?</Link><Link to="/register">Create account</Link></div>
      </form>
    </AuthShell>
  );
}

export function RecoveryPhrase() {
  const phrase = history.state?.usr?.phrase || '';
  return (
    <AuthShell title="Save your recovery phrase." body="This phrase is hashed and cannot be shown again.">
      <div className="grid gap-4">
        <Textarea readOnly value={phrase || 'Recovery phrase unavailable after refresh.'} label="One-time recovery phrase" />
        <Button onClick={() => location.assign('/app')}>I saved it</Button>
      </div>
    </AuthShell>
  );
}

export function ForgotPassword() {
  const { show } = useToast();
  const [recoveryStarted, setRecoveryStarted] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const { register, handleSubmit, formState: { isSubmitting } } = useForm({ defaultValues: { email: '' } });
  async function submit({ email }) {
    if (!confirmed) return show('Confirmation required', 'Check the confirmation box before starting recovery.', 'error');
    const data = await authService.forgotPassword(email);
    setRecoveryStarted(true);
    show('Recovery ready', data.message);
  }
  return (
    <AuthShell title="Recover access." body="Use your one-time recovery phrase to reset your password.">
      <div className="grid gap-5">
        <form onSubmit={handleSubmit(submit)} className="grid gap-4">
          <Input label="Email" type="email" {...register('email')} />
          <label className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" className="mt-1" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />I understand reset requires my recovery phrase.</label>
          <Button loading={isSubmitting}>Start recovery</Button>
        </form>
        {recoveryStarted && (
          <div className="grid gap-3 rounded-md border border-teal-200 bg-teal-50 p-3 text-sm dark:border-teal-900 dark:bg-teal-950/40">
            <p className="font-medium text-teal-900 dark:text-teal-100">Recovery check complete. Continue to reset password or return to the main screen.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button onClick={() => location.assign('/reset-password')}>Reset password</Button>
              <Button variant="secondary" onClick={() => location.assign('/')}>Main screen</Button>
            </div>
          </div>
        )}
        <div className="grid gap-2 rounded-md border border-slate-200 p-3 text-sm dark:border-slate-700">
          <p className="font-semibold dark:text-white">Contact developer</p>
          <a className="flex min-w-0 items-center gap-2 text-teal-700 dark:text-teal-300" href="tel:+918708719044"><Phone className="h-4 w-4 shrink-0" />+91 8708719044</a>
          <a className="flex min-w-0 items-center gap-2 truncate text-teal-700 dark:text-teal-300" href="mailto:kkumar021104@gmail.com" title="kkumar021104@gmail.com"><Mail className="h-4 w-4 shrink-0" />kkumar021104@gmail.com</a>
          <a className="flex min-w-0 items-center gap-2 truncate text-teal-700 dark:text-teal-300" href="https://github.com/kunal-r-kumar" target="_blank" rel="noreferrer" title="https://github.com/kunal-r-kumar"><Github className="h-4 w-4 shrink-0" />github.com/kunal-r-kumar</a>
        </div>
        <Link to="/reset-password" className="text-sm text-teal-700 dark:text-teal-300">I have my recovery phrase</Link>
      </div>
    </AuthShell>
  );
}

export function ResetPassword() {
  const { show } = useToast();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(resetSchema) });
  async function submit(values) {
    const data = await authService.resetPassword(values);
    show('Password reset', data.message);
    navigate('/login');
  }
  return (
    <AuthShell title="Reset password." body="A new RSA key pair is generated after reset. Existing shared files should be reshared.">
      <form onSubmit={handleSubmit(submit)} className="grid gap-4">
        <Input label="Email" type="email" {...register('email')} error={errors.email?.message} />
        <Textarea label="Recovery phrase" {...register('recoveryPhrase')} error={errors.recoveryPhrase?.message} />
        <PasswordInput label="New password" {...register('newPassword')} error={errors.newPassword?.message} />
        <PasswordInput label="Confirm new password" {...register('confirmPassword')} error={errors.confirmPassword?.message} />
        <label className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" className="mt-1" {...register('confirmRecovery')} />I confirm I want to reset password using my recovery phrase.</label>
        {errors.confirmRecovery && <p className="text-xs text-rose-600">{errors.confirmRecovery.message}</p>}
        <Button loading={isSubmitting}>Reset password</Button>
      </form>
    </AuthShell>
  );
}
