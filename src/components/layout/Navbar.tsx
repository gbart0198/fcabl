import { createSignal, For, Show } from 'solid-js';
import { A, useLocation } from '@solidjs/router';
import { SignedIn, SignedOut, UserButton, SignInButton, SignOutButton } from 'clerk-solidjs';
import { navItems } from '../../utils/constants';

export default function Navbar() {
    const [isMenuOpen, setIsMenuOpen] = createSignal(false);
    const location = useLocation();

    const toggleMenu = () => setIsMenuOpen(!isMenuOpen());
    const closeMenu = () => setIsMenuOpen(false);
    const isActive = (href: string) => location.pathname === href;

    return (
        <nav class="bg-primary text-white sticky top-0 z-40">
            <div class="max-w-6xl mx-auto px-4">
                <div class="flex justify-between items-center h-16">
                    {/* Logo */}
                    <A href="/" class="text-2xl font-bold tracking-tight" onClick={closeMenu}>
                        FCABL
                    </A>

                    {/* Desktop Navigation */}
                    <div class="hidden md:flex items-center space-x-2">
                        <For each={navItems}>
                            {(item) => (
                                <A
                                    href={item.href}
                                    class={`px-3 py-1.5 rounded-md transition-colors duration-200 ${isActive(item.href)
                                            ? 'bg-white/10 text-secondary'
                                            : 'hover:text-secondary'
                                        }`}
                                >
                                    {item.label}
                                </A>
                            )}
                        </For>

                        <SignedOut>
                            <SignInButton>
                                <button class="ml-2 px-4 py-1.5 rounded-md border border-white/40 hover:bg-white/10 transition-colors duration-200 text-sm font-semibold">
                                    Login
                                </button>
                            </SignInButton>
                        </SignedOut>

                        <SignedIn>
                            <div class="ml-2">
                                <UserButton />
                                <SignOutButton />
                            </div>
                        </SignedIn>
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        class="md:hidden p-2"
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
                    <div class="md:hidden pb-4 space-y-2">
                        <For each={navItems}>
                            {(item) => (
                                <A
                                    href={item.href}
                                    class="block py-2 px-4 hover:bg-primary-light rounded transition-colors"
                                    onClick={closeMenu}
                                >
                                    {item.label}
                                </A>
                            )}
                        </For>

                        <SignedOut>
                            <div class="px-4 pt-1">
                                <SignInButton>
                                    <button
                                        class="w-full text-left py-2 font-semibold hover:text-secondary transition-colors"
                                        onClick={closeMenu}
                                    >
                                        Login
                                    </button>
                                </SignInButton>
                            </div>
                        </SignedOut>

                        <SignedIn>
                            <div class="px-4 pt-2">
                                <UserButton />
                            </div>
                        </SignedIn>
                    </div>
                </Show>
            </div>
        </nav>
    );
}
