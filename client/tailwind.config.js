/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Georgia', 'Cambria', 'serif'],
        body: ['"Trebuchet MS"', 'Verdana', 'sans-serif']
      },
      colors: {
        fig: '#3b2f2f',
        leaf: '#537a5a',
        market: '#f5b85a',
        cream: '#fff7e8'
      },
      boxShadow: {
        card: '0 24px 60px rgba(54, 43, 33, 0.16)'
      }
    }
  },
  plugins: []
};
