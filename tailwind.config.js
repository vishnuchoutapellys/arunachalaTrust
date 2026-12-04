/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { saffron: '#bd6c31', temple: '#38271d', leaf: '#586b4b', cream: '#f8f5ef' },
      fontFamily: { sans: ['Inter', 'sans-serif'], serif: ['Cormorant Garamond', 'serif'] },
    },
  },
  plugins: [],
}
