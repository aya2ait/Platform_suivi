/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx,vue,html}",
  ],
  theme: {
    extend: {
      colors: {
        // Vos couleurs principales
        'dark-azure': {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
          950: '#082f49'
        },
        'vivid-azure': {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554'
        },
        'grey-green': {
          50: '#f6f7f6',
          100: '#e3e7e3',
          200: '#c7d2c7',
          300: '#a1b5a1',
          400: '#79927a',
          500: '#5a7a5c',
          600: '#456147',
          700: '#374e38',
          800: '#2d3f2e',
          900: '#263427',
          950: '#141b15'
        },
        'blue': {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554'
        },
        
        // Couleurs complémentaires ajoutées
        'coral': {
          50: '#fef7f7',
          100: '#feecec',
          200: '#fdd8d8',
          300: '#fbb6b6',
          400: '#f78585',
          500: '#f15757',
          600: '#de3333',
          700: '#ba2525',
          800: '#9a2222',
          900: '#812222',
          950: '#460e0e'
        },
        'amber': {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
          950: '#451a03'
        },
        'mint': {
          50: '#f0fdf9',
          100: '#ccfbef',
          200: '#99f6e0',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
          950: '#042f2e'
        },
        'lavender': {
          50: '#faf7ff',
          100: '#f3edff',
          200: '#e9ddff',
          300: '#d7c1ff',
          400: '#be96ff',
          500: '#a461ff',
          600: '#9333ea',
          700: '#7e22ce',
          800: '#6b21a8',
          900: '#581c87',
          950: '#3b0764'
        }
      },
      
      // Variables CSS personnalisées pour faciliter l'utilisation
      backgroundColor: {
        'primary': 'var(--color-primary, #0ea5e9)',
        'secondary': 'var(--color-secondary, #3b82f6)',
        'accent': 'var(--color-accent, #5a7a5c)',
        'surface': 'var(--color-surface, #f6f7f6)',
      },
      
      textColor: {
        'primary': 'var(--color-text-primary, #0c4a6e)',
        'secondary': 'var(--color-text-secondary, #374e38)',
        'muted': 'var(--color-text-muted, #79927a)',
      },
      
      borderColor: {
        'primary': 'var(--color-border-primary, #bae6fd)',
        'secondary': 'var(--color-border-secondary, #c7d2c7)',
      }
    },
  },
  plugins: [],
}