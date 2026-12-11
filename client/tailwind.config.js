/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        rail: {
          bg: '#0B1120',
          surface: '#131C31',
          elevated: '#19243E',
          border: '#253354',
          amber: '#F59E0B',
          amberSoft: 'rgba(245, 158, 11, 0.14)',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
