/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#eef4ff',
          100: '#dbe6ff',
          200: '#bfcfff',
          300: '#93abff',
          400: '#607bff',
          500: '#3b5bff',
          600: '#2a3ff5',
          700: '#1d2ed8',
          800: '#1a27ae',
          900: '#1c2789',
          950: '#121655',
        },
        surface: {
          DEFAULT: '#f8fafc',
          50:  '#f8fafc',
          100: '#f1f5f9',
        },
        sidebar: {
          bg:            '#0f172a',
          hover:         '#1e293b',
          active:        '#2a3ff5',
          text:          '#94a3b8',
          'text-active': '#ffffff',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        card:         '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.06)',
        'card-hover': '0 4px 12px 0 rgb(0 0 0 / 0.08), 0 2px 4px -1px rgb(0 0 0 / 0.06)',
        dropdown:     '0 8px 24px -4px rgb(0 0 0 / 0.12), 0 4px 8px -2px rgb(0 0 0 / 0.08)',
        'glow-brand': '0 0 20px rgb(42 63 245 / 0.25)',
      },
      borderRadius: {
        xl2: '1rem',
        xl3: '1.25rem',
      },
      keyframes: {
        shimmer: {
          '0%':   { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          from: { opacity: '0', transform: 'translateX(16px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to:   { opacity: '1', transform: 'scale(1)' },
        },
        toastIn: {
          from: { opacity: '0', transform: 'translateX(100%)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
      },
      animation: {
        shimmer:       'shimmer 1.4s linear infinite',
        'fade-in':     'fadeIn 0.25s ease-out both',
        'slide-right': 'slideInRight 0.2s ease-out both',
        'slide-up':    'slideUp 0.2s ease-out both',
        'scale-in':    'scaleIn 0.18s ease-out both',
        'toast-in':    'toastIn 0.3s ease-out both',
      },
    },
  },
  plugins: [],
};
