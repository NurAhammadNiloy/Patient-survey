/******************************************************/
/** Tailwind config for patient survey UI            **/
/******************************************************/
/** @type {import('tailwindcss').Config} */
const config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"DM Sans"', 'Inter', 'system-ui', 'sans-serif'],
        body: ['"DM Sans"', 'Inter', 'system-ui', 'sans-serif']
      },
      colors: {
        brand: {
          50: '#f4f6ff',
          100: '#e6eaff',
          200: '#c9d3ff',
          300: '#9fb2ff',
          400: '#6c8bff',
          500: '#3f63ff',
          600: '#2849e6',
          700: '#1d37b3',
          800: '#1a318d',
          900: '#182c73'
        }
      },
      boxShadow: {
        soft: '0 10px 40px rgba(15, 23, 42, 0.08)'
      }
    }
  },
  plugins: []
};

export default config;
