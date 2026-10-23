import { createEffect, createSignal, For, onCleanup, Show } from 'solid-js';
import { A, useLocation, useNavigate } from '@solidjs/router';
import { useAuth } from '@/store/auth';
import { routes } from '@/routes';
import logo from '../../../assets/fcabl_logo.jpg';
import AuthModal from '../ui/AuthModal';
import { IconUser } from '@/icons';

const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const HomeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V10z" />
    <path d="M9 22V12h6v10" />
  </svg>
);

const TeamsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const MoreIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="5" cy="12" r="1" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="19" cy="12" r="1" />
  </svg>
);

export default function Navbar() {
  const [isMoreOpen, setIsMoreOpen] = createSignal(false);
  const [isAuthOpen, setIsAuthOpen] = createSignal(false);
  let moreButtonRef: HTMLButtonElement | undefined;
  let sheetRef: HTMLDivElement | undefined;
  const location = useLocation();
  const navigate = useNavigate();
  const auth = useAuth();

  const isActive = (href: string) => {
    if (href === '/') return location.pathname === '/';
    return location.pathname.startsWith(href);
  };

  const isMoreActive = () =>
    ['/profile', '/support', '/sponsors', '/bylaws', '/privacy-policy', '/admin'].some((path) =>
      location.pathname.startsWith(path),
    );

  createEffect(() => {
    location.pathname;
    setIsMoreOpen(false);
  });

  createEffect(() => {
    if (!isMoreOpen()) return;

    const previousOverflow = document.body.style.overflow;
    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    let sheet = sheetRef;
    document.body.style.overflow = 'hidden';
    if (sheet) {
      sheet.focus();
    } else {
      queueMicrotask(() => {
        sheet = sheetRef;
        sheet?.focus();
      });
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsMoreOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !sheet) return;

      const focusable = Array.from(sheet.querySelectorAll<HTMLElement>(focusableSelector));
      if (focusable.length === 0) {
        event.preventDefault();
        sheet.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === sheet)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    onCleanup(() => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      moreButtonRef?.focus();
    });
  });

  const initials = () => {
    const user = auth.user();
    if (!user) return '';
    const first = user.firstName?.charAt(0) ?? '';
    const last = user.lastName?.charAt(0) ?? '';
    return (first + last).toUpperCase() || user.email.charAt(0).toUpperCase();
  };

  const handleLogout = async () => {
    setIsMoreOpen(false);
    await auth.logout();
    navigate('/');
  };

  const openAuth = () => {
    setIsMoreOpen(false);
    setIsAuthOpen(true);
  };

  return (
    <>
      <header class="app-bar">
        <div class="app-container app-bar-inner">
          <A href="/" class="app-bar-brand" aria-label="FCABL home">
            <img src={logo} alt="" class="app-bar-logo" />
            <span>
              <span class="app-bar-name">FCABL</span>
              <span class="app-bar-sub">Fairfield County</span>
            </span>
          </A>

          <nav class="desktop-nav" aria-label="Main">
            <For each={routes}>
              {(item) => (
                <A
                  href={item.href}
                  end={item.href === '/'}
                  class={`desktop-nav-link${isActive(item.href) ? ' active' : ''}`}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                >
                  {item.label}
                </A>
              )}
            </For>
          </nav>

          <div class="app-bar-actions">
            <Show
              when={auth.isAuthenticated()}
              fallback={
                <button type="button" class="btn btn-secondary btn-sm desktop-only" onClick={() => setIsAuthOpen(true)}>
                  Sign in
                </button>
              }
            >
              <A href="/profile" class="avatar-btn desktop-only" aria-label="Your profile">
                <span class="avatar avatar-sm">{initials()}</span>
              </A>
              <Show when={auth.isAdmin()}>
                <A href="/admin" class="btn btn-ghost btn-sm desktop-only">
                  Admin
                </A>
              </Show>
              <button
                type="button"
                class="btn btn-ghost btn-sm desktop-only"
                onClick={handleLogout}
                disabled={auth.isAuthLoading()}
              >
                Sign out
              </button>
            </Show>

            <Show
              when={auth.isAuthenticated()}
              fallback={
                <button
                  type="button"
                  class="icon-btn mobile-only"
                  onClick={() => setIsAuthOpen(true)}
                  aria-label="Sign in"
                >
                  <IconUser />
                </button>
              }
            >
              <A href="/profile" class="avatar-btn mobile-only" aria-label="Your profile">
                <span class="avatar avatar-sm">{initials()}</span>
              </A>
            </Show>
          </div>
        </div>
      </header>

      {/* Mobile bottom navigation */}
      <nav class="bottom-nav md:hidden" aria-label="Primary">
        <A href="/" class={`bottom-nav-item${location.pathname === '/' ? ' active' : ''}`} aria-current={location.pathname === '/' ? 'page' : undefined}>
          <HomeIcon />
          <span>Home</span>
        </A>
        <A href="/schedule" class={`bottom-nav-item${isActive('/schedule') ? ' active' : ''}`} aria-current={isActive('/schedule') ? 'page' : undefined}>
          <CalendarIcon />
          <span>Schedule</span>
        </A>
        <A href="/teams" class={`bottom-nav-item${isActive('/teams') ? ' active' : ''}`} aria-current={isActive('/teams') ? 'page' : undefined}>
          <TeamsIcon />
          <span>Teams</span>
        </A>
        <button
          ref={moreButtonRef}
          type="button"
          class={`bottom-nav-item${isMoreOpen() || isMoreActive() ? ' active' : ''}`}
          onClick={() => setIsMoreOpen(true)}
          aria-expanded={isMoreOpen()}
          aria-haspopup="dialog"
        >
          <MoreIcon />
          <span>More</span>
        </button>
      </nav>

      <Show when={isMoreOpen()}>
        <div class="sheet-backdrop" onClick={() => setIsMoreOpen(false)} aria-hidden="true" />
        <div
          ref={sheetRef}
          class="sheet md:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="more-sheet-title"
          tabindex="-1"
        >
          <div class="sheet-handle" />
          <div style="padding: 0 8px 8px;">
            <div class="eyebrow" id="more-sheet-title">More</div>
          </div>
          <A href="/profile" class="sheet-link">
            <IconUser />
            <span>{auth.isAuthenticated() ? 'Your profile' : 'Account'}</span>
          </A>
          <Show when={auth.isAuthenticated() && auth.isAdmin()}>
            <A href="/admin" class="sheet-link">
              <TeamsIcon />
              <span>Admin</span>
            </A>
          </Show>
          <A href="/support" class="sheet-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span>Support</span>
          </A>
          <A href="/sponsors" class="sheet-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2 15 8.5 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 9 8.5z" />
            </svg>
            <span>Sponsors</span>
          </A>
          <A href="/bylaws" class="sheet-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
            <span>League bylaws</span>
          </A>
          <A href="/privacy-policy" class="sheet-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span>Privacy policy</span>
          </A>
          <div style="height: 1px; background: var(--line); margin: 8px 0;" />
          <Show
            when={auth.isAuthenticated()}
            fallback={
              <button type="button" class="sheet-link" onClick={openAuth} style="width: 100%; text-align: left;">
                <IconUser />
                <span>Sign in</span>
              </button>
            }
          >
            <button type="button" class="sheet-link" onClick={handleLogout} style="width: 100%; text-align: left; color: var(--danger);">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Sign out</span>
            </button>
          </Show>
        </div>
      </Show>

      <AuthModal isOpen={isAuthOpen()} onClose={() => setIsAuthOpen(false)} />

      <style>{`
        .app-bar {
          position: sticky;
          top: 0;
          z-index: 40;
          background: rgba(255, 255, 255, 0.92);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--line);
        }

        .app-bar-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          min-height: 60px;
        }

        .app-bar-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .app-bar-logo {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          object-fit: cover;
          border: 1px solid var(--line);
          background: #fff;
        }

        .app-bar-name {
          display: block;
          font-family: 'Inter Tight', sans-serif;
          font-size: 17px;
          font-weight: 700;
          letter-spacing: 0.01em;
          line-height: 1.1;
          color: var(--ink);
        }

        .app-bar-sub {
          display: none;
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--ink-3);
          line-height: 1.2;
          margin-top: 2px;
        }

        @media (min-width: 640px) {
          .app-bar-sub { display: block; }
          .app-bar-brand { gap: 12px; }
          .app-bar-logo { width: 38px; height: 38px; }
          .app-bar-name { font-size: 18px; }
        }

        .desktop-nav {
          display: none;
          align-items: center;
          gap: 4px;
        }

        @media (min-width: 768px) {
          .desktop-nav { display: flex; }
        }

        .desktop-nav-link {
          padding: 8px 12px;
          border-radius: 8px;
          color: var(--ink-2);
          font-size: 14px;
          font-weight: 500;
          transition: background 150ms ease, color 150ms ease;
        }

        .desktop-nav-link:hover {
          background: var(--surface-2);
          color: var(--ink);
        }

        .desktop-nav-link.active {
          color: var(--ink);
          background: var(--surface-2);
          font-weight: 600;
        }

        .app-bar-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .desktop-only { display: none !important; }

        @media (min-width: 768px) {
          .desktop-only { display: inline-flex !important; }
        }

        .mobile-only { display: inline-flex !important; }
        @media (min-width: 768px) {
          .mobile-only { display: none !important; }
        }

        .avatar-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          padding: 2px;
        }

        .avatar {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 999px;
          background: var(--ink);
          color: #fff;
          font-family: 'Inter Tight', sans-serif;
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.02em;
          flex-shrink: 0;
        }

        .avatar-sm {
          width: 32px;
          height: 32px;
          font-size: 12px;
        }
      `}</style>
    </>
  );
}
