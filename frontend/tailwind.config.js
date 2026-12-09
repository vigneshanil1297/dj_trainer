/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Monochrome paper/ink scale. Pastels deferred.
        paper: '#fafaf7',     // base canvas
        paper2: '#f3f3ef',    // raised surface
        paper3: '#e8e8e3',    // sunken / hover
        line: '#d6d6cf',      // hairlines / borders
        mute: '#8a8a82',      // muted text
        ink: '#0a0a0a',       // primary ink
        ink2: '#1f1f1f',      // soft ink
        ink3: '#3a3a3a',      // body ink

        // Legacy aliases (used by overlay + existing components).
        // Mapped to mono so old class names keep rendering acceptably during migration.
        bg: '#fafaf7',
        surface: '#f3f3ef',
        card: '#ffffff',
        border: '#d6d6cf',
        primary: '#0a0a0a',
        secondary: '#0a0a0a',
        accent: '#0a0a0a',
        success: '#0a0a0a',
        warning: '#0a0a0a',
        muted: '#8a8a82',
      },
      fontFamily: {
        // Display = Fraunces (serif, variable). Sans = Inter Variable.
        serif: ['"Fraunces Variable"', 'Fraunces', 'Georgia', 'serif'],
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        display: ['"Fraunces Variable"', 'Fraunces', 'Georgia', 'serif'],
      },
      letterSpacing: {
        tightest: '-0.04em',
      },
      borderRadius: {
        none: '0',
        sm: '2px',
        DEFAULT: '4px',
        md: '6px',
        lg: '8px',
        xl: '10px',
        '2xl': '14px',
      },
      boxShadow: {
        // Pencil-thin elevations, no glow.
        hair: '0 0 0 1px rgba(10,10,10,0.08)',
        soft: '0 1px 2px rgba(10,10,10,0.04), 0 0 0 1px rgba(10,10,10,0.06)',
        pop: '0 8px 24px -8px rgba(10,10,10,0.18), 0 0 0 1px rgba(10,10,10,0.06)',
      },
    },
  },
  plugins: [],
}
