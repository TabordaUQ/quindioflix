/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'netflix-red': '#E50914',
        'netflix-black': '#0b0b0c',
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'neon-red': '0 0 15px rgba(229, 9, 20, 0.15), 0 0 5px rgba(229, 9, 20, 0.1)',
      },
    },
  },
  plugins: [],
}
