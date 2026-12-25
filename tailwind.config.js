/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans:    ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        serif:   ['"Space Grotesk"', 'ui-sans-serif', 'sans-serif'], // legacy class in chat widget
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
