/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        space: '#010828',
        cream: '#EFF4FF',
        neon: '#6FFF00',
      },
      fontFamily: {
        display: ['Anton', '"Noto Sans SC"', 'sans-serif'],
        script: ['Condiment', 'cursive'],
      },
    },
  },
  plugins: [],
};
