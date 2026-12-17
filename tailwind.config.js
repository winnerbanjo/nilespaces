/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./client/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          DEFAULT: '#FFF7ED',
          50: '#FFFAF5',
          100: '#FFF7ED',
          200: '#FFEED9',
          300: '#FEDEBD',
          400: '#FDC79B',
        },
        ink: {
          DEFAULT: '#201D2A',
          900: '#15131C',
          800: '#201D2A',
          700: '#2F2B3E',
          600: '#47425B',
          500: '#67607F',
          400: '#8E87A8',
          300: '#BBB6D0',
          200: '#E0DDF0',
          100: '#F2F0FA',
        },
        cobalt: {
          DEFAULT: '#3046F5',
          hover: '#2034E3',
          dark: '#1624B0',
          light: '#5365F7',
          50: '#EEF0FE',
          100: '#DCE1FD',
        },
        peach: {
          DEFAULT: '#FFB69D',
          hover: '#FFA587',
          dark: '#F28F6E',
          light: '#FFCFBF',
          50: '#FFF3EE',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
