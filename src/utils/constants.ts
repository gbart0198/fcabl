import type { NavItem, CarouselImage, Sponsor } from '../types';

// Color palette
export const colors = {
    primary: '#1e3a5f',
    primaryLight: '#2d4a6f',
    primaryDark: '#152c4a',
    secondary: '#d4b93f',
    secondaryLight: '#e4c94f',
    secondaryDark: '#b4992f',
} as const;

// Navigation items
export const navItems: NavItem[] = [
    { label: 'Home', href: '/' },
    { label: 'Schedule', href: '/schedule' },
    { label: 'Teams', href: '/teams' },
    { label: 'Admin', href: '/admin' },
];

// Carousel placeholder images
export const carouselImages: CarouselImage[] = [
    { id: 1, alt: 'Game action from 2025 season' },
    { id: 2, alt: 'Championship celebration' },
    { id: 3, alt: 'Team huddle before tip-off' },
    { id: 4, alt: 'Exciting playoff moment' },
    { id: 5, alt: 'Community basketball event' },
];

// Sponsor placeholders
export const sponsors: Sponsor[] = [
    { id: 1, name: 'Sponsor 1' },
    { id: 2, name: 'Sponsor 2' },
    { id: 3, name: 'Sponsor 3' },
    { id: 4, name: 'Sponsor 4' },
];
