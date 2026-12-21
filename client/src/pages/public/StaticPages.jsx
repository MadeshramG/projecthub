import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';

export function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success('Thank you! Your message has been received by the ProjectHub support team.');
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Contact ProjectHub</h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            Have questions about student collaboration, organization verification, or campus
            partnerships? Reach out directly.
          </p>
          <div className="mt-8 space-y-3 text-sm text-zinc-300">
            <p>
              Email: <span className="text-emerald-400">support@projecthub.local</span>
            </p>
            <p>Network: Developer Collaboration Network · Global Remote</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card-surface space-y-4 p-6">
          <input
            type="text"
            required
            placeholder="Your Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="input-field"
          />
          <input
            type="email"
            required
            placeholder="Your Email Address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="Subject"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className="input-field"
          />
          <textarea
            rows={4}
            required
            placeholder="How can we help?"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="input-field"
          />
          <button type="submit" className="btn-primary w-full">
            Send Message
          </button>
        </form>
      </div>
    </div>
  );
}

export function FaqPage() {
  const items = [
    {
      q: 'How do skill recommendations work?',
      a: 'ProjectHub compares your technical skills, programming languages, frameworks, and areas of interest against each open project’s required skills to compute an exact match percentage and highlight missing skills.',
    },
    {
      q: 'Can I apply with a team?',
      a: 'Yes! Create a team under Student Dashboard > Teams, invite teammates from Find Teammates, and select your team when applying to projects that accept team or both participation types.',
    },
    {
      q: 'When does a project appear on my public portfolio?',
      a: 'Only projects whose final submission has been reviewed and approved by the project owner are displayed as verified completed projects on your public portfolio.',
    },
    {
      q: 'How is my account secured?',
      a: 'Passwords are hashed using bcrypt, access tokens are short-lived JWTs, and refresh tokens rotate inside HTTP-only cookies.',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-white">Frequently Asked Questions</h1>
      <div className="mt-8 space-y-4">
        {items.map((item) => (
          <div key={item.q} className="card-surface p-6">
            <h3 className="text-base font-bold text-emerald-400">{item.q}</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-white">Terms & Conditions</h1>
      <div className="card-surface mt-6 space-y-4 p-8 text-sm leading-relaxed text-zinc-300">
        <p>
          By registering on ProjectHub, students and organizations agree to collaborate honestly,
          respect intellectual property, and provide accurate project and skill information.
        </p>
        <p>
          ProjectHub administrators reserve the right to hide inappropriate listings, investigate
          user reports, and suspend accounts that violate platform guidelines.
        </p>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-white">Privacy Policy</h1>
      <div className="card-surface mt-6 space-y-4 p-8 text-sm leading-relaxed text-zinc-300">
        <p>
          ProjectHub stores your account, profile, project, and workspace records in our local
          MongoDB database. Passwords are stored exclusively as salted bcrypt hashes and are never
          exposed through API responses.
        </p>
        <p>
          Students can toggle their profile and portfolio visibility between Public and Private at
          any time in Profile or Settings.
        </p>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center px-4 text-center">
      <span className="text-6xl font-black text-blue-600">404</span>
      <h1 className="mt-2 text-2xl font-extrabold text-white">Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-zinc-400">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link to="/" className="btn-primary mt-6">
        Return Home
      </Link>
    </div>
  );
}
