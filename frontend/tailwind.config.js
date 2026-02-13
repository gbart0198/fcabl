/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1e3a5f',
          light: '#2d4a6f',
          dark: '#152c4a',
        },
        secondary: {
          DEFAULT: '#d4b93f',
          light: '#e4c94f',
          dark: '#b4992f',
        },
      },
    },
  },
  plugins: [],
};
