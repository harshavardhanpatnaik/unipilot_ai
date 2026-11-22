/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Cobalt Blue palette (primary)
        cobalt: {
          950: '#17233F',
          900: '#243B64',
          800: '#2D4A7E',
          700: '#356AE6',
          600: '#467BEE',
          500: '#527FEA',
          400: '#8AAAF5',
          300: '#DCE8FF',
          200: '#E8F0FE',
          100: '#F0F4FF',
          50: '#F8FAFC',
        },
        // Tangerine palette (accent)
        tangerine: {
          950: '#2E1912',
          900: '#3D1F17',
          800: '#E47738',
          700: '#EA8141',
          600: '#F08A4B',
          500: '#F59E0B',
          400: '#FFF0E5',
          300: '#FFE1CC',
          200: '#FFE8D0',
          100: '#FFF7ED',
          50: '#FFFAF0',
        },
        // Cloud White (surface)
        cloud: {
          white: '#FFFFFF',
          offWhite: '#F3F5F8',
          text: '#202938',
          textSecondary: '#687386',
          textMuted: '#8993A3',
          border: '#E1E6EF',
        },
        // Semantic aliases for backward compatibility
        navy: {
          950: '#17233F',
          900: '#243B64',
          800: '#356AE6',
          700: '#527FEA',
          600: '#DCE8FF',
          400: '#F0F4FF',
        },
        purple: {
          600: '#F08A4B',
          900: '#2E1912',
          800: '#3D1F17',
          400: '#FFF0E5',
        },
        brown: {
          950: '#2E1912',
          900: '#3D1F17',
          800: '#E47738',
          600: '#F08A4B',
        },
        surface: {
          bg: '#F3F5F8',
          card: '#FFFFFF',
          border: '#E1E6EF',
        },
        content: {
          primary: '#202938',
          secondary: '#687386',
          muted: '#8993A3',
        },
        // Semantic colors
        success: '#2E8B57',
        warning: '#F08A4B',
        error: '#E47738',
        info: '#356AE6',
      },
      ringColor: {
        // Enable ring-info utility for semantic focus rings
        info: '#356AE6',
        // Copy relevant cobalt ring colors for consistency
        400: '#DCE8FF',
        500: '#527FEA',
        600: '#356AE6',
        700: '#356AE6',
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Courier New', 'monospace'],
        display: ['Manrope', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        'display': ['1.5rem', { lineHeight: '1.3', letterSpacing: '-0.02em' }],
        'h1': ['1.75rem', { lineHeight: '1.4', letterSpacing: '-0.01em' }],
        'h2': ['1.5rem', { lineHeight: '1.5', letterSpacing: '-0.005em' }],
        'h3': ['1.25rem', { lineHeight: '1.5' }],
        'h4': ['1rem', { lineHeight: '1.5' }],
        'body-large': ['1rem', { lineHeight: '1.6' }],
        'body': ['0.875rem', { lineHeight: '1.6' }],
        'body-small': ['0.75rem', { lineHeight: '1.6' }],
        'caption': ['0.625rem', { lineHeight: '1.5', letterSpacing: '0.05em' }],
        'overline': ['0.75rem', { lineHeight: '1.5', letterSpacing: '0.1em', textTransform: 'uppercase' }],
        'technical': ['0.75rem', { lineHeight: '1.5' }],
      },
      letterSpacing: {
        'tight': '-0.02em',
        'snug': '-0.01em',
      },
    },
  },
  plugins: [],
};

