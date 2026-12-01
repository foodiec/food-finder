/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        base: '#12141d',
        panel: '#171a26',
        line: '#2c3040',
        mut: '#8a8fa3',
        dim: '#5c6175',
      },
    },
  },
  plugins: [],
};
