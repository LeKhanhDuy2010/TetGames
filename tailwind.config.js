export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'serif-elegant': ['"Playfair Display"', 'Georgia', 'serif'],
      },
      screens: {
        'xs': '420px',
      },
    },
  },
  plugins: [],
};

