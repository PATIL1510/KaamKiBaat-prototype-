/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#536DFE',
          600: '#2847D9', // Deep Indigo Blue (Primary)
          700: '#1835B5', // Primary Dark
          800: '#1E2F97',
          900: '#172033', // Text Primary
        },
        surface: {
          DEFAULT: '#FFFFFF',
          soft: '#F8F9FC', // Warm Off-White
          muted: '#F1F3F9',
          border: '#E6E8EF'
        },
        text: {
          primary: '#172033',
          secondary: '#667085',
          muted: '#98A2B3'
        },
        accent: {
          orange: '#F59E0B',
          amber: '#D97706',
          green: '#16A34A',
          red: '#DC2626'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 2px 8px -2px rgba(23, 32, 51, 0.05), 0 4px 16px -4px rgba(23, 32, 51, 0.08)',
        'card-hover': '0 8px 24px -4px rgba(40, 71, 217, 0.12), 0 4px 12px -2px rgba(23, 32, 51, 0.06)',
        'voice': '0 0 35px 5px rgba(40, 71, 217, 0.35)',
        'mic-pulse': '0 0 0 0 rgba(40, 71, 217, 0.7)'
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'wave': 'wave 1.2s ease-in-out infinite',
        'ripple': 'ripple 1.5s cubic-bezier(0, 0.2, 0.8, 1) infinite',
      },
      keyframes: {
        wave: {
          '0%, 100%': { transform: 'scaleY(0.4)' },
          '50%': { transform: 'scaleY(1.2)' },
        },
        ripple: {
          '0%': { transform: 'scale(0.95)', opacity: '1' },
          '100%': { transform: 'scale(1.4)', opacity: '0' },
        }
      }
    },
  },
  plugins: [],
}
