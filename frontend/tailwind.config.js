/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        ink: '#070707',
        coal: '#0d0d0d',
        graphite: '#151515',
        line: '#262626',
        gold: '#c8a24a',
        goldLight: '#e6cd8a',
        cream: '#f3eee2',
        muted: '#9a958a',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 18px 60px rgba(200,162,74,0.18)',
      },
      letterSpacing: {
        widest2: '0.32em',
      },
    },
  },
  plugins: [],
};
