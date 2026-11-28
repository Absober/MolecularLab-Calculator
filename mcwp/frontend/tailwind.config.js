/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#061427',
          900: '#0B1F3A',
          800: '#12304F',
          700: '#1C4568',
        },
        teal: {
          500: '#0F9D8F',
          400: '#2BB9A8',
          300: '#6FD8CB',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 12px 32px rgba(6, 20, 39, 0.12)',
      },
    },
  },
  plugins: [],
}
