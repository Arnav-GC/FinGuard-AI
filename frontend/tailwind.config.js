/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FDFCF9',
          100: '#FAF7F2',
          150: '#F7F3EA',
          200: '#F4EFE6',
          300: '#EAE3D2',
          400: '#D5CBB5',
          500: '#BEB195',
        },
        charcoal: {
          950: '#090A0C',
          900: '#111827',
          850: '#181E29',
          800: '#1F2937',
          700: '#374151',
          600: '#4B5563',
          500: '#6B7280',
          400: '#9CA3AF',
          300: '#D1D5DB',
        },
        brand: {
          cyan: '#06B6D4',
          blue: '#2563EB',
          indigo: '#4F46E5',
          violet: '#7C3AED',
          emerald: '#10B981',
          amber: '#F59E0B',
          rose: '#F43F5E',
          coral: '#F97316',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        dyslexic: ['Lexend', 'Atkinson Hyperlegible', 'sans-serif'],
      },
      boxShadow: {
        'warm-sm': '0 2px 8px -2px rgba(18, 24, 38, 0.05)',
        'warm': '0 8px 30px -4px rgba(18, 24, 38, 0.06), 0 2px 6px -1px rgba(18, 24, 38, 0.03)',
        'warm-lg': '0 20px 40px -8px rgba(18, 24, 38, 0.08), 0 4px 12px -2px rgba(18, 24, 38, 0.04)',
        'credit-card': '0 25px 50px -12px rgba(16, 185, 129, 0.35)',
        'coral-badge': '0 15px 35px -5px rgba(249, 115, 22, 0.4)',
        'glow-cyan': '0 0 25px -5px rgba(6, 182, 212, 0.35)',
        'glow-blue': '0 0 25px -5px rgba(37, 99, 235, 0.35)',
        'glow-emerald': '0 0 25px -5px rgba(16, 185, 129, 0.35)',
      }
    },
  },
  plugins: [],
}
