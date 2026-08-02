/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          deep: '#05070a',
          surface: '#0b0e14',
          elevated: '#111827'
        },
        gold: {
          DEFAULT: '#d4af37',
          bright: '#f0b90b'
        },
        tech: {
          blue: '#3b82f6',
          'blue-dark': '#2563eb'
        },
        pnl: {
          green: '#0ecb81',
          red: '#f6465d'
        }
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Oxygen',
          'Ubuntu',
          'Cantarell',
          'Open Sans',
          'Helvetica Neue',
          'sans-serif'
        ]
      }
    }
  },
  plugins: []
};
