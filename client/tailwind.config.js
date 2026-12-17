/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f5f3ff',
          100: '#ede9fe',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
        },
        app: 'var(--bg-app)',
        elevated: 'var(--bg-elevated)',
        surface: 'var(--bg-card)',
        'surface-muted': 'var(--bg-surface-muted)',
        'surface-hover': 'var(--bg-surface-hover)',
        dropdown: 'var(--bg-dropdown)',
        input: 'var(--bg-input)',
        content: 'var(--text-primary)',
        'content-secondary': 'var(--text-secondary)',
        'content-muted': 'var(--text-muted)',
        edge: 'var(--border-color)',
        'edge-input': 'var(--border-input)',
        accent: 'var(--accent-primary)',
        'accent-text': 'var(--accent-text)',
      },
    },
  },
  plugins: [],
};
