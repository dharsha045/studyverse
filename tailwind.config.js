/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#020404',
          900: '#050808',
          850: '#090e0d',
          800: '#0d1413',
          750: '#121c1a',
          700: '#192623',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          bright: 'rgb(var(--accent-bright-rgb) / <alpha-value>)',
          dim: 'rgb(var(--accent-dim-rgb) / <alpha-value>)',
          soft: 'rgb(var(--accent-rgb) / 0.14)',
        },
      },
      fontFamily: {
        display: ['"Rajdhani"', '"Chakra Petch"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        hud: '0 0 0 1px rgb(var(--accent-rgb) / 0.18), 0 8px 32px -12px rgba(0, 0, 0, 0.85)',
        glow: '0 0 22px -4px rgb(var(--accent-rgb) / 0.35), 0 0 0 1px rgb(var(--accent-rgb) / 0.35)',
        'glow-strong': '0 0 36px -4px rgb(var(--accent-rgb) / 0.5), 0 0 0 1px rgb(var(--accent-bright-rgb) / 0.5)',
      },
      animation: {
        'fade-in': 'fadeIn 0.22s ease-out',
        'slide-up': 'slideUp 0.26s cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-slow': 'pulse 3.2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'level-pop': 'levelPop 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.985)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        levelPop: {
          '0%': { opacity: '0', transform: 'scale(0.84) translateY(16px)' },
          '65%': { opacity: '1', transform: 'scale(1.03) translateY(0)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
