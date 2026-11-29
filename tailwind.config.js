/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ['class'],
    content: ['./pages/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                // Slab serif of the GuudeVR wordmark, used for headlines only.
                display: ['var(--font-display)', 'ui-serif', 'serif'],
            },
            colors: {
                // night: the sky of the key visual. sun: its golden foreground, the single accent.
                night: { 950: '#070c18', 900: '#0c1427', 800: '#141e38', 700: '#233054' },
                sun: { 100: '#fef1d6', 200: '#fde1a3', 300: '#fbd071', 400: '#f5b83d', 500: '#e29f17', 700: '#855600' },
            },
        },
    },
    plugins: [],
};
