/** @type {import('tailwindcss').Config} */

// Dizayn: TILLA (gold) + QORA + KUL rang.
// Mavjud klasslarni (slate-*, blue-*, ...) qayta yozmaslik uchun
// Tailwind palitralarini shu ranglar ustiga qayta moslaymiz.

const grey = {
  50: '#f7f7f6',
  100: '#efeeec',
  200: '#e0dedb',
  300: '#c9c6c1',
  400: '#a09d97',
  500: '#78756f',
  600: '#57544f',
  700: '#403e3a',
  800: '#2a2925',
  900: '#1a1917',
  950: '#0e0d0c',
};

// Asosiy tilla ramp (primary aksent)
const gold = {
  50: '#fbf6e9',
  100: '#f5e9c8',
  200: '#ebd28d',
  300: '#e0bb57',
  400: '#d4a933',
  500: '#bd9128',
  600: '#9a7420',
  700: '#75581b',
  800: '#584319',
  900: '#433417',
  950: '#261d0c',
};

// Yorqinroq tilla (ogohlantirish / "qisman")
const goldBright = {
  50: '#fdf8e7',
  100: '#faedbf',
  200: '#f3d982',
  300: '#ecc44a',
  400: '#e0ad2a',
  500: '#c89422',
  600: '#a2761c',
  700: '#7c5a18',
  800: '#5c4417',
  900: '#463514',
  950: '#281d0a',
};

// To‘qroq bronza ("yakunlangan / to‘liq qaytgan")
const bronze = {
  50: '#f6f4ea',
  100: '#eae4c9',
  200: '#d3c78f',
  300: '#bda856',
  400: '#a68c34',
  500: '#8a7128',
  600: '#6e5820',
  700: '#54431b',
  800: '#3f3318',
  900: '#312815',
  950: '#1b160b',
};

module.exports = {
  content: [
    './App.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Semantik nomlar
        gold,
        ink: grey,
        // Palitralarni qayta moslash
        slate: grey,
        gray: grey,
        neutral: grey,
        zinc: grey,
        stone: grey,
        indigo: grey,
        violet: grey,
        blue: gold,
        sky: gold,
        green: gold,
        teal: gold,
        cyan: gold,
        yellow: gold,
        emerald: bronze,
        amber: goldBright,
      },
    },
  },
  plugins: [],
};
