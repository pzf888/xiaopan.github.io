/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      colors: {
        base: {
          900: '#0f1115',
          800: '#161a21',
          700: '#1e232c',
          600: '#2a313d',
          500: '#3a4351'
        },
        accent: {
          DEFAULT: '#4f8cff',
          soft: '#2f6ae0'
        }
      }
    }
  },
  plugins: []
}
