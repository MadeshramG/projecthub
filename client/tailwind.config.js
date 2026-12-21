/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          indigo: '#312E81',
          indigoDark: '#1E1B4B',
          blue: '#2563EB',
          electric: '#3B82F6',
          violet: '#7C3AED',
          surface: '#F8FAFC',
          slate: '#0F172A',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(15, 23, 42, 0.06)',
        card: '0 10px 30px -5px rgba(49, 46, 129, 0.08)',
      },
    },
  },
  plugins: [],
};
