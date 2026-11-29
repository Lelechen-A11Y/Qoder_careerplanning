/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // 同一组低饱和青绿色连接深浅页面；暖灰承托白色卡片。
        brand: { 50: '#f0f8f6', 100: '#dceee8', 200: '#b9ddd1', 300: '#94cbb9', 500: '#4c9c86', 600: '#347d69', 700: '#286454', 800: '#214f44', 900: '#1b4038' },
        canvas: '#f7f7f5', ink: '#152322', night: '#101c24',
        // 兼容既有 teal-* 类，让各页面沿用同一品牌色阶。
        teal: { 50: '#f0f8f6', 100: '#dceee8', 200: '#b9ddd1', 300: '#94cbb9', 400: '#70b39d', 500: '#4c9c86', 600: '#347d69', 700: '#286454', 800: '#214f44', 900: '#1b4038', 950: '#102923' },
      },
      fontSize: {
        'heading-1': ['40px', { lineHeight: '52px', fontWeight: '700', letterSpacing: '-0.025em' }],
        'heading-2': ['28px', { lineHeight: '40px', fontWeight: '650', letterSpacing: '-0.02em' }],
        'heading-3': ['20px', { lineHeight: '28px', fontWeight: '600' }],
        body: ['16px', { lineHeight: '28px', fontWeight: '400' }],
        caption: ['12px', { lineHeight: '20px', fontWeight: '500' }],
      },
      borderRadius: { card: '24px', control: '16px' },
      boxShadow: { card: '0 8px 32px -20px rgb(21 35 34 / 0.16)', focus: '0 0 0 4px rgb(148 203 185 / 0.12)' },
      // 使用 Tailwind 默认 4px spacing 标尺：gap-2=8、gap-4=16、p-6=24、p-8=32。
    },
  },
  plugins: [],
};
