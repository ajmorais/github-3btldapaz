/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'corp-primary': '#004b23',
        'corp-primary-dark': '#003d1a',
        'corp-accent': '#ffb703',
        'corp-accent-light': '#fcd34d',
      },
    },
  },
  plugins: [],
};
