/** @type {import('tailwindcss').Config} */
// "Mono hardware" — black & white modular panels. Colour only carries meaning:
//   focus (mellow blue) = do this / next / selected
//   ok    (mellow green) = met / on time
//   bad   (mellow red)   = penalty / off-grid / destructive
// White is the primary-action colour (`accent`, kept as a token name for buttons).
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces by priority: chassis < sunk module < panel < raised < invert (white hero)
        chassis: '#070707',  // app background
        panel: '#1A1A1A',    // standard module
        raised: '#242424',   // priority module
        panel2: '#2B2B2B',   // element inside a module
        panel3: '#363636',   // hover / pressed / empty track
        line: '#2B2B2B',     // hairlines
        line2: '#444444',    // stronger outline
        fg: '#F2F2F0',       // primary text
        dim: '#A3A3A0',      // secondary text (≥ 4.5:1 on panel)
        faint: '#6A6A67',    // decorative only — never small text
        accent: '#F2F2F0',   // primary action = white
        accentHi: '#FFFFFF',
        onaccent: '#0A0A0A',
        focus: '#8DB0E6',
        ok: '#8CC9A3',
        bad: '#E68C8C',
      },
      fontFamily: {
        sans: ['"Geist Variable"', 'Geist', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono Variable"', '"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      // Type scale (≈1.25 ratio). Labels are mono 11px; body 15px.
      fontSize: {
        micro: ['11px', { lineHeight: '14px' }],
        xs: ['12px', { lineHeight: '16px' }],
        sm: ['13.5px', { lineHeight: '20px' }],
        base: ['15px', { lineHeight: '23px' }],
        lg: ['18px', { lineHeight: '26px' }],
        xl: ['21px', { lineHeight: '28px' }],
        '2xl': ['26px', { lineHeight: '31px' }],
        '3xl': ['32px', { lineHeight: '36px' }],
        '4xl': ['40px', { lineHeight: '42px' }],
        '5xl': ['50px', { lineHeight: '50px' }],
        '6xl': ['64px', { lineHeight: '60px' }],
        '7xl': ['84px', { lineHeight: '76px' }],
      },
      borderRadius: {
        none: '0',
        sm: '4px',
        DEFAULT: '6px',
        md: '8px',
        lg: '10px',
        xl: '14px',
        '2xl': '18px',
      },
    },
  },
  plugins: [],
}
