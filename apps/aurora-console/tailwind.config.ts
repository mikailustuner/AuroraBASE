import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        aurora: {
          50: '#ecf2ff',
          100: '#d7e4ff',
          200: '#b0c8ff',
          300: '#88abff',
          400: '#608fff',
          500: '#4c7eff',
          600: '#3556d4',
          700: '#1f38a8',
          800: '#162a7c',
          900: '#101f55',
          950: '#050a1c',
        },
        plasma: {
          400: '#35e8ff',
          500: '#16c5ff',
          600: '#0a96ff',
        },
        magenta: {
          400: '#ff4ecd',
          500: '#ff1fb8',
          600: '#cc1091',
        },
        carbon: {
          900: '#05060b',
          950: '#01030a',
        },
      },
      borderRadius: {
        '3xl': '1.75rem',
      },
      boxShadow: {
        glow: '0 0 30px rgba(50, 180, 255, 0.35)',
        'inner-card': 'inset 0 1px 0 rgba(255, 255, 255, 0.05)',
      },
      dropShadow: {
        glow: '0 0 12px rgba(53, 232, 255, 0.8)',
      },
      backgroundImage: {
        'aurora-gradient': 'radial-gradient(circle at 20% 20%, rgba(53, 232, 255, 0.25), transparent 45%), radial-gradient(circle at 80% 0%, rgba(255, 78, 205, 0.25), transparent 40%), radial-gradient(circle at 50% 80%, rgba(76, 126, 255, 0.25), transparent 50%)',
        'glass-sheen': 'linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0))',
      },
      keyframes: {
        'slow-pulse': {
          '0%, 100%': { opacity: 0.55, transform: 'translateY(0px)' },
          '50%': { opacity: 0.95, transform: 'translateY(-4px)' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        'slow-pulse': 'slow-pulse 3s ease-in-out infinite',
        shimmer: 'shimmer 2.5s linear infinite',
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;