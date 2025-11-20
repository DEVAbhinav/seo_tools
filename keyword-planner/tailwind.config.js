/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './lib/**/*.{js,ts,jsx,tsx}'
  ],
  darkMode: 'media',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      colors: {
        brand: {
          50: '#f5f9ff',
          100: '#e6f0fe',
          200: '#c5dcfd',
          300: '#94bffb',
          400: '#5a9cf7',
          500: '#2f7ef3',
          600: '#1c60d6',
          700: '#1749a7',
          800: '#163f86',
          900: '#183869'
        }
      },
      boxShadow: {
        glass: '0 4px 24px -4px rgba(0,0,0,0.4), 0 2px 8px -2px rgba(0,0,0,0.35)'
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(circle at 30% 20%, rgba(59,130,246,0.15), transparent 70%)'
      }
    }
  },
  plugins: [
    require('@tailwindcss/typography')
  ]
};
