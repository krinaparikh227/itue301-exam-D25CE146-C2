import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Phone,
  Shield,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  UserRound,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { loginUser, registerUser } from '../services/api';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\d{10}$/;

const ROLE_OPTIONS = [
  {
    value: 'patient',
    label: 'Patient',
    icon: UserRound,
    activeClass: 'border-sky-600 bg-sky-50 text-sky-700 shadow-2xs',
    demoEmail: 'patient@medislot.in',
    demoPass: 'PatientPass123',
    description: 'Book consultations, track visits & cancel bookings',
  },
  {
    value: 'doctor',
    label: 'Doctor',
    icon: Stethoscope,
    activeClass: 'border-teal-600 bg-teal-50 text-teal-700 shadow-2xs',
    demoEmail: 'aarav@medislot.in',
    demoPass: 'DoctorPass123',
    description: 'Manage patient queue statuses & OPD availability',
  },
  {
    value: 'admin',
    label: 'Admin',
    icon: Shield,
    activeClass: 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-2xs',
    demoEmail: 'admin@medislot.in',
    demoPass: 'AdminPass123',
    description: 'Oversee clinic users, doctors & all appointments',
  },
];

const CLINIC_HIGHLIGHTS = [
  {
    icon: CalendarClock,
    title: 'Zero Double-Booking',
    description:
      'Dedicated 30-minute morning consultation slots eliminate phone-register clashes.',
  },
  {
    icon: Video,
    title: 'Transparent Video Pricing',
    description:
      'Live fee calculation automatically applies the 20% tele-consultation discount.',
  },
  {
    icon: Activity,
    title: 'Real-Time Visit Tracking',
    description:
      'Follow every stage from booked and checked-in through consultation completion.',
  },
];

export default function LoginPage() {
  const { user, token, role, login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login');
  const [selectedRole, setSelectedRole] = useState('patient');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [registerSuccess, setRegisterSuccess] = useState('');

  const activeRoleOption =
    ROLE_OPTIONS.find((opt) => opt.value === selectedRole) || ROLE_OPTIONS[0];

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setFormError('');
    setRegisterSuccess('');
  };

  const handleFillDemo = () => {
    setEmail(activeRoleOption.demoEmail);
    setPassword(activeRoleOption.demoPass);
    setFieldErrors({});
    setFormError('');
  };

  const validateForm = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (mode === 'register') {
      if (!name.trim()) {
        errors.name = 'Full name is required.';
      }
      if (!PHONE_PATTERN.test(phone.trim())) {
        errors.phone = 'Enter a valid 10-digit mobile number.';
      }
    }

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address (e.g. patient@medislot.in).';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setFormError('');
    setRegisterSuccess('');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Please fix the highlighted fields before continuing.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      if (mode === 'register') {
        await registerUser({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
        });

        setMode('login');
        setSelectedRole('patient');
        setPassword('');
        setRegisterSuccess(
          'Patient account created! Please sign in with your email and password.',
        );
        return;
      }

      const payload = await loginUser({
        email: email.trim().toLowerCase(),
        password,
        role: selectedRole,
      });

      const resolvedRole = payload.role || payload.user?.role;
      login({
        user: payload.user,
        token: payload.token,
        role: resolvedRole,
      });

      const requestedPath = location.state?.from?.pathname;
      if (requestedPath && requestedPath !== '/') {
        navigate(requestedPath, { replace: true });
        return;
      }

      const defaultDestination =
        resolvedRole === 'doctor'
          ? '/doctor'
          : resolvedRole === 'admin'
            ? '/admin'
            : '/book';

      navigate(defaultDestination, { replace: true });
    } catch (err) {
      setFormError(
        err.message ||
          (mode === 'register'
            ? 'Registration failed. Please try again.'
            : 'Invalid email or password.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="grid w-full items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>MediSlot Multi-Speciality Clinic</span>
            </div>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Streamlined clinical scheduling for patients and doctors
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Book verified consultation slots online, view live visit fees, and
              follow your appointment progression without front-desk bottlenecks.
            </p>

            <div className="mt-6 space-y-3.5">
              {CLINIC_HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="flex items-start gap-3.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition-colors hover:border-sky-100 hover:bg-sky-50/40"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-sky-600 shadow-2xs ring-1 ring-slate-200/80">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {title}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium text-teal-700">
              <Stethoscope className="h-3.5 w-3.5" />
              Morning OPD Hours: 09:00 – 12:30
            </span>
            <span>In-person &amp; Video Consultations</span>
          </div>
        </section>

        <section className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-6">
          {token && (
            <div className="mb-6 rounded-xl border border-teal-200 bg-teal-50/70 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-teal-700" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Signed in as {user?.name || user?.email}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Active role:{' '}
                      <span className="font-semibold uppercase text-teal-800">
                        {role}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Sign Out
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {role === 'patient' && (
                  <>
                    <Link
                      to="/book"
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                    >
                      <span>Book Appointment</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to="/my-appointments"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <span>My Appointments</span>
                    </Link>
                  </>
                )}
                {role === 'doctor' && (
                  <Link
                    to="/doctor"
                    className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <span>Open Doctor Panel</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                {role === 'admin' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <span>Open Admin Panel</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                {mode === 'login'
                  ? 'Sign in to MediSlot'
                  : 'Create Patient Account'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {mode === 'login'
                  ? 'Choose your role and sign in to access your dedicated portal.'
                  : 'Register as a patient to book morning clinic slots.'}
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-sky-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'register'
                    ? 'bg-white text-sky-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register
              </button>
            </div>
          </div>

          {registerSuccess && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-medium text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{registerSuccess}</span>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {mode === 'login' ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Sign In Role
                  </span>
                  <button
                    type="button"
                    onClick={handleFillDemo}
                    className="cursor-pointer rounded-md border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-sky-700 transition-colors hover:bg-sky-50"
                  >
                    Fill Demo Credentials
                  </button>
                </div>

                <div className="mt-2 grid grid-cols-3 gap-2">
                  {ROLE_OPTIONS.map(
                    ({ value, label, icon: RoleIcon, activeClass }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setSelectedRole(value);
                          setFormError('');
                        }}
                        className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${
                          selectedRole === value
                            ? activeClass
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100/70'
                        }`}
                      >
                        <RoleIcon className="h-3.5 w-3.5" />
                        <span>{label}</span>
                      </button>
                    ),
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500">
                  <span>{activeRoleOption.description}</span>
                  <span className="font-mono text-slate-700">
                    {activeRoleOption.demoEmail}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs font-medium text-sky-800">
                New accounts are registered with the{' '}
                <span className="font-semibold">Patient</span> role.
              </div>
            )}

            {mode === 'register' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="register-name"
                    className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="register-name"
                      name="name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (fieldErrors.name) {
                          setFieldErrors((prev) => ({ ...prev, name: '' }));
                        }
                      }}
                      placeholder="Asha Patel"
                      className={`w-full rounded-xl border bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                        fieldErrors.name
                          ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                          : 'border-slate-200 focus:border-sky-500 focus:ring-sky-100'
                      }`}
                    />
                  </div>
                  {fieldErrors.name && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="register-phone"
                    className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
                  >
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="register-phone"
                      name="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (fieldErrors.phone) {
                          setFieldErrors((prev) => ({ ...prev, phone: '' }));
                        }
                      }}
                      placeholder="9876543210"
                      className={`w-full rounded-xl border bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                        fieldErrors.phone
                          ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                          : 'border-slate-200 focus:border-sky-500 focus:ring-sky-100'
                      }`}
                    />
                  </div>
                  {fieldErrors.phone && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: '' }));
                    }
                  }}
                  placeholder={activeRoleOption.demoEmail}
                  className={`w-full rounded-xl border bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                    fieldErrors.email
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                      : 'border-slate-200 focus:border-sky-500 focus:ring-sky-100'
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: '' }));
                    }
                  }}
                  placeholder="Minimum 6 characters"
                  className={`w-full rounded-xl border bg-white py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                    fieldErrors.password
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                      : 'border-slate-200 focus:border-sky-500 focus:ring-sky-100'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-400 transition-colors hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-sky-700 focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:bg-sky-400"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {mode === 'login' ? 'Signing In...' : 'Creating Account...'}
                  </span>
                </>
              ) : mode === 'login' ? (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Sign In as {activeRoleOption.label}</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>Create Patient Account</span>
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
