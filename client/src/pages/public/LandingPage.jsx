import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { projectService } from '../../services/projectService';
import ProjectCard from '../../components/projects/ProjectCard';
import { PROJECT_CATEGORIES } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Create Your Profile',
    description:
      'Sign up as a student builder or an organization. Showcase technical skills, GitHub links, and engineering interests.',
  },
  {
    step: '02',
    title: 'Discover & Apply or Team Up',
    description:
      'Browse real-world projects with skill-matching scores, apply individually, or form a cross-functional student team.',
  },
  {
    step: '03',
    title: 'Build in Your Workspace',
    description:
      'Track tasks, hit milestones, share progress updates, and collaborate seamlessly inside your dedicated project workspace.',
  },
  {
    step: '04',
    title: 'Submit & Grow Your Portfolio',
    description:
      'Submit completed repositories and live deployments for review to earn verified portfolio projects and ratings.',
  },
];

const FAQS = [
  {
    q: 'Is ProjectHub free for college students?',
    a: 'Yes! Students from any college or university can register for free, discover projects, form teams, and build verified public portfolios.',
  },
  {
    q: 'Can students publish their own project ideas?',
    a: 'Absolutely. Both verified organizations and students can publish project ideas, recruit teammates, and manage milestones.',
  },
  {
    q: 'How does team application work?',
    a: 'You can create a team on the Teams page, invite teammates with complementary skills, assign roles, and submit a single team application when spots match.',
  },
  {
    q: 'How do organizations get verified?',
    a: 'Organizations can submit a verification request with registration details from their profile page. ProjectHub administrators review and approve verified badges.',
  },
];

export default function LandingPage() {
  const [stats, setStats] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    let active = true;
    const loadLanding = async () => {
      try {
        const [statsRes, projRes] = await Promise.all([
          projectService.getPublicStats(),
          projectService.getProjects({ limit: 6, sort: 'popularity' }),
        ]);
        if (active) {
          setStats(statsRes.data);
          setFeatured(projRes.data?.projects || []);
        }
      } catch {
        // Handled via empty state
      } finally {
        if (active) setLoading(false);
      }
    };
    loadLanding();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="overflow-x-hidden bg-black text-zinc-100">
      {/* Hero Section */}
      <section className="border-b border-zinc-800 bg-gradient-to-br from-black via-blue-950/50 to-emerald-950/40 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-block border border-emerald-500/60 bg-black px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
              Discover Opportunities. Build Together. Grow Together.
            </span>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Your Ideas Deserve to Become Real Projects.
            </h1>

            <p className="mt-6 text-base leading-relaxed text-zinc-300 sm:text-lg">
              ProjectHub connects ambitious college students with startups, software companies,
              and independent mentors to build production software, collaborate in teams, and
              launch verified engineering portfolios.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link to="/projects" className="btn-primary w-full px-7 py-3.5 sm:w-auto">
                Explore Projects
              </Link>
              <Link
                to={isAuthenticated ? '/projects/new' : '/register'}
                className="btn-secondary w-full px-7 py-3.5 sm:w-auto"
              >
                {isAuthenticated ? 'Publish a Project' : 'Join ProjectHub'}
              </Link>
            </div>
          </div>

          {/* Live Platform Statistics */}
          <div className="mx-auto mt-16 grid max-w-5xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Published Projects', value: stats?.totalProjects ?? 0 },
              { label: 'Active Opportunities', value: stats?.activeProjects ?? 0 },
              { label: 'Student Builders', value: stats?.totalStudents ?? 0 },
              { label: 'Partner Organizations', value: stats?.totalOrganizations ?? 0 },
            ].map((item) => (
              <div key={item.label} className="border border-zinc-800 bg-zinc-950 p-5 text-center">
                <div className="text-3xl font-extrabold text-emerald-400">{item.value}</div>
                <div className="mt-1 text-xs font-medium text-zinc-400">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-400">
            Workflow
          </span>
          <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
            How ProjectHub Works
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-zinc-400">
            From discovering your next challenge to shipping verified deliverables with a team.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="card-surface p-6 transition-colors hover:border-blue-500">
              <span className="inline-block border border-blue-500 bg-blue-950 px-2.5 py-1 text-xs font-black text-blue-300">
                STEP {item.step}
              </span>
              <h3 className="mt-4 text-lg font-bold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Project Categories */}
      <section className="border-y border-zinc-800 bg-zinc-950 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                Domains
              </span>
              <h2 className="mt-1 text-3xl font-extrabold text-white">
                Explore by Technology Category
              </h2>
            </div>
            <Link to="/projects" className="text-sm font-semibold text-blue-400 hover:underline">
              View all categories
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            {PROJECT_CATEGORIES.map((cat) => (
              <Link
                key={cat}
                to={`/projects?category=${encodeURIComponent(cat)}`}
                className="border border-zinc-700 bg-black px-4 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:border-emerald-400 hover:bg-emerald-500 hover:text-black"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Projects */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-blue-400">
              Marketplace
            </span>
            <h2 className="mt-1 text-3xl font-extrabold text-white">
              Featured Project Opportunities
            </h2>
          </div>
          <Link to="/projects" className="btn-secondary">
            Browse All Projects
          </Link>
        </div>

        <div className="mt-10">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="card-surface h-72 animate-pulse bg-zinc-900" />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="card-surface flex flex-col items-center justify-center p-12 text-center">
              <h3 className="text-lg font-bold text-white">Ready for Your First Project</h3>
              <p className="mt-1 max-w-md text-sm text-zinc-400">
                Be the first to publish a real-world project opportunity or student idea on
                ProjectHub.
              </p>
              <Link
                to={user ? '/projects/new' : '/register'}
                className="btn-primary mt-5"
              >
                Publish a Project
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featured.map((project) => (
                <ProjectCard key={project._id} project={project} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Student & Organization Benefits */}
      <section className="border-y border-zinc-800 bg-zinc-950 py-20 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="border border-blue-500/40 bg-black p-8">
            <span className="inline-block border border-blue-500 bg-blue-950 px-3 py-1 text-xs font-bold text-blue-300">
              FOR STUDENTS
            </span>
            <h3 className="mt-4 text-2xl font-extrabold text-white">
              Gain Real Engineering Experience Before Graduation
            </h3>
            <ul className="mt-6 space-y-3.5 text-sm text-zinc-300">
              {[
                'Transparent skill-matching scores for every open project',
                'Find complementary teammates across departments and colleges',
                'Collaborate inside structured workspaces with tasks and milestones',
                'Build a shareable public portfolio backed by approved submissions and reviews',
              ].map((benefit) => (
                <li key={benefit} className="border-l-2 border-emerald-400 pl-3">
                  {benefit}
                </li>
              ))}
            </ul>
            <Link to="/register?role=student" className="btn-primary mt-8">
              Start as a Student
            </Link>
          </div>

          <div className="border border-emerald-500/40 bg-black p-8">
            <span className="inline-block border border-emerald-500 bg-emerald-950 px-3 py-1 text-xs font-bold text-emerald-300">
              FOR ORGANIZATIONS & STARTUPS
            </span>
            <h3 className="mt-4 text-2xl font-extrabold text-white">
              Build With Motivated Builders & Verified Teams
            </h3>
            <ul className="mt-6 space-y-3.5 text-sm text-zinc-300">
              {[
                'Publish technical challenges with multi-step requirements & team limits',
                'Review individual and pre-formed team applicants with GitHub histories',
                'Monitor milestone deliverables and provide structured review feedback',
                'Earn an official Verified Organization badge to attract top student talent',
              ].map((benefit) => (
                <li key={benefit} className="border-l-2 border-blue-500 pl-3">
                  {benefit}
                </li>
              ))}
            </ul>
            <Link to="/register?role=organization" className="btn-secondary mt-8">
              Partner as an Organization
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
            Community Voices
          </span>
          <h2 className="mt-2 text-3xl font-extrabold text-white">
            Trusted by Student Builders & Tech Leads
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              quote:
                'ProjectHub helped our 4-person college team ship a real telemetry dashboard for a startup and turn it directly into verified portfolio proof.',
              name: 'Ananya Verma',
              role: 'Final Year CS Student',
            },
            {
              quote:
                'Reviewing applicants alongside their actual GitHub links and team roles cut our screening time in half. The milestone workflow keeps every sprint transparent.',
              name: 'David Morales',
              role: 'Engineering Lead, Startup Partner',
            },
            {
              quote:
                'Finding a UI/UX designer and backend developer from another campus took less than ten minutes with the skill-based teammate search.',
              name: 'Ethan Park',
              role: 'Student Project Lead',
            },
          ].map((t) => (
            <div key={t.name} className="card-surface flex flex-col justify-between p-6">
              <p className="text-sm leading-relaxed text-zinc-300">"{t.quote}"</p>
              <div className="mt-6 border-t border-zinc-800 pt-4">
                <p className="text-sm font-bold text-white">{t.name}</p>
                <p className="text-xs text-emerald-400">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t border-zinc-800 bg-zinc-950 py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-extrabold text-white">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="card-surface overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left"
                  >
                    <span className="text-sm font-bold text-white">{item.q}</span>
                    <span className="text-xs font-bold text-emerald-400">
                      {isOpen ? 'Hide' : 'Show'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-zinc-800 px-5 py-4 text-sm text-zinc-300">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
