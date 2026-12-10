/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF6EA',
        ink: '#16213E',
        navy: '#1E3A8A',
        deep: '#172554',
        sky: '#7ECBE8',
        brand: '#2F6BEA',
        line: '#E8E1CE',
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'Helvetica Neue', 'Arial', 'sans-serif'],
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(22, 33, 62, 0.06), 0 8px 24px rgba(22, 33, 62, 0.04)',
      },
    },
  },
  plugins: [],
}
