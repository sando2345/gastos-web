export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#14252e', soft: '#4d626d' },
        ground: '#edf2f4',
        line: '#d5dfe4',
        petrol: { DEFAULT: '#0b6e99', deep: '#0f3d52', wash: '#dcecf3' },
        over: { DEFAULT: '#b3261e', wash: '#fbe9e7' },
        sun: '#f0b44c',
      },
      fontFamily: { sans: ['"Archivo Variable"', 'system-ui', 'sans-serif'] },
    }
  },
  plugins: []
}
