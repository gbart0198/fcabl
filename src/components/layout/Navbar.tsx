import { createSignal, For, Show } from 'solid-js';
import { A, useLocation, useNavigate } from '@solidjs/router';
import { useAuth } from '@/store/auth';
import { routes } from '@/routes';
import logo from '../../../assets/fcabl_logo.jpg';
import AuthModal from '../ui/AuthModal';


export default function Navbar() {
    const [isMenuOpen, setIsMenuOpen] = createSignal(false);
    const [isAuthOpen, setIsAuthOpen] = createSignal(false);
    const location = useLocation();
    const navigate = useNavigate();
    const auth = useAuth();

    const toggleMenu = () => setIsMenuOpen(!isMenuOpen());
    const closeMenu = () => setIsMenuOpen(false);
    const isActive = (href: string) => location.pathname === href;

    const handleLogout = async () => {
        await auth.logout();
        navigate('/');
    };

    return (
        <nav style="background: rgba(10, 22, 40, 0.92); border-bottom: 1px solid rgba(255,255,255,0.07); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);" class="text-white sticky top-0 z-40">
            <div class="max-w-6xl mx-auto px-4">
                <div class="flex justify-between items-center h-16">
                    {/* Logo */}
                    <A
                        href="/"
                        class="flex items-center gap-3"
                        style="font-family: 'Barlow Condensed', sans-serif; font-size: 1.6rem; font-weight: 800; letter-spacing: 0.06em; color: #d4b93f;"
                        onClick={closeMenu}
                    >
                        <img
                            src={logo}
                            alt="FCABL logo"
                            class="h-10 w-10 rounded-full object-cover border border-white/10"
                        />
                        <span>FCABL</span>
                    </A>

                    {/* Desktop Navigation */}
                    <div class="hidden md:flex items-center space-x-1">
                        <For each={routes}>
                            {(item) => (
                                <A
                                    href={item.href}
                                    style={isActive(item.href)
                                        ? 'color: #d4b93f; background: rgba(212,185,63,0.10); border-radius: 6px;'
                                        : 'color: rgba(255,255,255,0.7); border-radius: 6px;'}
                                    class="px-3 py-1.5 text-sm font-medium transition-all duration-200 hover:text-secondary"
                                >
                                    {item.label}
                                </A>
                            )}
                        </For>

                        <Show
                            when={auth.isAuthenticated()}
                            fallback={
                                <button
                                    style="border: 1px solid rgba(212,185,63,0.4); color: #d4b93f; border-radius: 8px;"
                                    class="ml-3 px-4 py-1.5 text-sm font-semibold hover:bg-secondary/10 transition-colors duration-200"
                                    onClick={() => setIsAuthOpen(true)}
                                >
                                    Login
                                </button>
                            }
                        >
                            <A
                                href="/profile"
                                style={isActive('/profile')
                                    ? 'color: #d4b93f; background: rgba(212,185,63,0.10); border-radius: 6px;'
                                    : 'color: rgba(255,255,255,0.7); border-radius: 6px;'}
                                class="ml-3 px-3 py-1.5 text-sm font-medium transition-all duration-200 hover:text-secondary"
                            >
                                Profile
                            </A>
                            <Show when={auth.isAdmin()}>
                                <A
                                    href="/admin"
                                    style={isActive('/admin')
                                        ? 'color: #d4b93f; background: rgba(212,185,63,0.10); border-radius: 6px;'
                                        : 'color: rgba(255,255,255,0.7); border-radius: 6px;'}
                                    class="ml-1 px-3 py-1.5 text-sm font-medium transition-all duration-200 hover:text-secondary"
                                >
                                    Admin
                                </A>
                            </Show>
                            <button
                                style="border: 1px solid rgba(255,255,255,0.15); color: rgba(255,255,255,0.6); border-radius: 8px;"
                                class="ml-2 px-4 py-1.5 text-sm font-semibold hover:bg-white/8 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                onClick={handleLogout}
                                disabled={auth.isAuthLoading()}
                            >
                                Logout
                            </button>
                        </Show>
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        class="md:hidden p-2 rounded-lg hover:bg-white/8 transition-colors"
                        style="color: rgba(255,255,255,0.7);"
                        onClick={toggleMenu}
                        aria-label="Toggle menu"
                    >
                        <Show
                            when={!isMenuOpen()}
                            fallback={
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            }
                        >
                            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </Show>
                    </button>
                </div>

                {/* Mobile Navigation */}
                <Show when={isMenuOpen()}>
                    <div
                        class="md:hidden pb-4 space-y-1"
                        style="border-top: 1px solid rgba(255,255,255,0.07); padding-top: 0.75rem; margin-top: 0;"
                    >
                        <For each={routes}>
                            {(item) => (
                                <A
                                    href={item.href}
                                    style={isActive(item.href)
                                        ? 'color: #d4b93f; background: rgba(212,185,63,0.08);'
                                        : 'color: rgba(255,255,255,0.7);'}
                                    class="block py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 hover:text-secondary"
                                    onClick={closeMenu}
                                >
                                    {item.label}
                                </A>
                            )}
                        </For>

                        <Show
                            when={auth.isAuthenticated()}
                            fallback={
                                <button
                                    class="block w-full text-left py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 hover:text-secondary"
                                    style="color: rgba(255,255,255,0.7);"
                                    onClick={() => { closeMenu(); setIsAuthOpen(true); }}
                                >
                                    Login
                                </button>
                            }
                        >
                            <A
                                href="/profile"
                                onClick={closeMenu}
                                style={isActive('/profile')
                                    ? 'color: #d4b93f; background: rgba(212,185,63,0.08);'
                                    : 'color: rgba(255,255,255,0.7);'}
                                class="block py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 hover:text-secondary"
                            >
                                Profile
                            </A>
                            <Show when={auth.isAdmin()}>
                                <A
                                    href="/admin"
                                    onClick={closeMenu}
                                    style={isActive('/admin')
                                        ? 'color: #d4b93f; background: rgba(212,185,63,0.08);'
                                        : 'color: rgba(255,255,255,0.7);'}
                                    class="block py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 hover:text-secondary"
                                >
                                    Admin
                                </A>
                            </Show>
                            <button
                                class="block w-full text-left py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 hover:text-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                                style="color: rgba(255,255,255,0.7);"
                                onClick={handleLogout}
                                disabled={auth.isAuthLoading()}
                            >
                                Logout
                            </button>
                        </Show>
                    </div>
                </Show>
            </div>

            <AuthModal isOpen={isAuthOpen()} onClose={() => setIsAuthOpen(false)} />
        </nav>
    );
}
