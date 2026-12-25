/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans:    ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      // Sizes live in src/styles/tokens.css
      fontSize: {
        small:    ['var(--fs-small)',    { lineHeight: '1.55' }],
        lead:     ['var(--fs-lead)',     { lineHeight: '1.6' }],
        subtitle: ['var(--fs-subtitle)', { lineHeight: '1.3' }],
        title:    ['var(--fs-title)',    { lineHeight: '1.15', letterSpacing: '-0.025em' }],
        heading:  ['var(--fs-heading)',  { lineHeight: '1.04', letterSpacing: '-0.035em' }],
        display:  ['var(--fs-display)',  { lineHeight: '0.98', letterSpacing: '-0.045em' }],
      },
      colors: {
        ink:    { DEFAULT: '#0a0b0d', 2: '#0f1114' },
        cyan:   { DEFAULT: '#3ee0ff' },
        ember:  { DEFAULT: '#ff8a3d' },
      },
    },
  },
  plugins: [],
}
