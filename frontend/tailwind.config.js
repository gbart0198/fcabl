/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#101828',
          soft: '#475467',
          muted: '#667085',
          faint: '#98a2b3',
          deep: '#0b1220',
        },
        brand: {
          DEFAULT: '#1657d6',
          dark: '#0f43ab',
          soft: '#eaf0ff',
        },
        accent: {
          DEFAULT: '#e8962e',
          soft: '#fff4e3',
        },
        surface: {
          DEFAULT: '#ffffff',
          soft: '#f6f7f9',
          muted: '#f0f2f5',
        },
        line: {
          DEFAULT: '#e4e7ec',
          strong: '#d0d5dd',
        },
        // Kept so older components and admin code keep resolving.
        primary: {
          DEFAULT: '#1657d6',
          light: '#2d6bea',
          dark: '#0f43ab',
        },
        secondary: {
          DEFAULT: '#e8962e',
          light: '#f0a442',
          dark: '#c47a1c',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Inter Tight', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '16px',
        '2xl': '20px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 24, 40, 0.05)',
        float: '0 8px 24px rgba(16, 24, 40, 0.08)',
      },
    },
  },
  plugins: [],
};
