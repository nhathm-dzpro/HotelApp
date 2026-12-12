/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#123D7A',
        secondary: '#E8EEFF',
        background: '#F5F7FC',
        surface: '#FFFFFF',
        ink: '#172033',
        muted: '#5B677D',
        accent: '#3975C6',
        border: '#E4E9F2',
        placeholder: '#8994A8',
        success: '#16A36A',
        danger: '#E54848',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 16px rgba(23, 32, 51, 0.05)',
        subtle: '0 2px 8px rgba(23, 32, 51, 0.04)',
      },
    },
  },
  plugins: [],
};
