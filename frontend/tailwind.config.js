/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Brand — deep indigo / violet. Matches the prototype's "indigo" accent.
        brand: {
          50:  '#eef0ff',
          100: '#dde1ff',
          200: '#bcc3ff',
          300: '#9099ff',
          400: '#6c6dff',
          500: '#5346f5',
          600: '#4233dd',
          700: '#3526b8',
          800: '#2c2393',
          900: '#272376',
          950: '#181246',
        },
        // Warm-tinted neutrals (off-white, not pure gray)
        surface: {
          DEFAULT: '#fafaf7',
          50:  '#fafaf7',
          100: '#f5f5f1',
          200: '#ecece6',
        },
        ink: {
          1: '#1c1d29',  // primary
          2: '#414352',  // secondary
          3: '#6a6d80',  // tertiary
          4: '#9598a8',  // muted
        },
        sidebar: {
          bg:        '#1a1c28',
          'bg-2':    '#23253a',
          fg:        '#9b9eb4',
          'fg-mute': '#6a6d80',
          border:    '#2a2c40',
          active:    '#2d2c4f',
        },
      },
      fontFamily: {
        sans: [
          'Geist',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Helvetica Neue',
          'sans-serif',
        ],
        mono: [
          'Geist Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
        serif: [
          'Instrument Serif',
          'ui-serif',
          'Georgia',
          'serif',
        ],
      },
      boxShadow: {
        card:         '0 1px 0 rgba(15,15,25,.02), 0 1px 3px rgba(15,15,25,.04)',
        'card-hover': '0 1px 0 rgba(15,15,25,.02), 0 6px 16px -6px rgba(15,15,25,.08), 0 2px 6px rgba(15,15,25,.03)',
        dropdown:     '0 2px 0 rgba(15,15,25,.02), 0 20px 40px -16px rgba(15,15,25,.18), 0 4px 12px rgba(15,15,25,.06)',
        'glow-brand': '0 6px 20px -6px rgba(83,70,245,.45), inset 0 1px 0 rgba(255,255,255,.28)',
        'inset-soft': 'inset 0 1px 0 rgba(255,255,255,.5)',
      },
      borderRadius: {
        xl2: '1rem',
        xl3: '1.25rem',
      },
      transitionTimingFunction: {
        'out-expo':   'cubic-bezier(.22, 1, .36, 1)',
        'spring':     'cubic-bezier(.34, 1.56, .64, 1)',
        'in-out-soft':'cubic-bezier(.65, .05, .36, 1)',
      },
      keyframes: {
        shimmer: {
          '0%':   { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(8px) scale(.985)' },
          to:   { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        slideInRight: {
          from: { opacity: '0', transform: 'translateX(12px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(10px)' },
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
        breath: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%':      { transform: 'scale(1.04)' },
        },
        blink: {
          '0%, 100%': { opacity: '0.25' },
          '50%':      { opacity: '1' },
        },
        spinSlow: {
          to: { transform: 'rotate(360deg)' },
        },
        orbit1: {
          '0%, 100%': { transform: 'translate(0, 0)' },
          '33%':      { transform: 'translate(30px, -20px)' },
          '66%':      { transform: 'translate(-15px, 25px)' },
        },
        orbit2: {
          '0%, 100%': { transform: 'translate(0, 0)' },
          '33%':      { transform: 'translate(-25px, 20px)' },
          '66%':      { transform: 'translate(20px, -25px)' },
        },
        orbit3: {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '50%':      { transform: 'translate(20px, 15px) scale(1.1)' },
        },
      },
      animation: {
        shimmer:       'shimmer 1.4s linear infinite',
        'fade-in':     'fadeIn 0.42s cubic-bezier(.22,1,.36,1) both',
        'slide-right': 'slideInRight 0.42s cubic-bezier(.22,1,.36,1) both',
        'slide-up':    'slideUp 0.42s cubic-bezier(.22,1,.36,1) both',
        'scale-in':    'scaleIn 0.18s cubic-bezier(.22,1,.36,1) both',
        'toast-in':    'toastIn 0.3s cubic-bezier(.22,1,.36,1) both',
        breath:        'breath 2.4s cubic-bezier(.65,.05,.36,1) infinite',
        blink:         'blink 1.1s cubic-bezier(.65,.05,.36,1) infinite',
        'spin-slow':   'spinSlow 7s linear infinite',
        orbit1:        'orbit1 22s cubic-bezier(.65,.05,.36,1) infinite',
        orbit2:        'orbit2 26s cubic-bezier(.65,.05,.36,1) infinite',
        orbit3:        'orbit3 18s cubic-bezier(.65,.05,.36,1) infinite',
      },
    },
  },
  plugins: [],
};
