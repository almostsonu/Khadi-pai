import React, { useEffect, useRef } from 'react';

const FONTS = "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=Mukta:wght@400;600&family=Yatra+One&display=swap";

// फ़ॉन्ट की stylesheet एक ही बार जोड़ें, और आने तक रुकें
let sheet;
const loadSheet = () => (sheet = sheet || new Promise((done) => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = FONTS;
  link.onload = link.onerror = done;
  document.head.appendChild(link);
}));

// शिरोरेखा: बाएँ से लाइन, फिर नाम, फिर दाएँ से आती लहर जो शांत हो जाती है
function Hero({ color, accent, font }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const name = 'खड़ी पाई';
    let frame, start, W, H, size, x0, x1, base, lineY, thick, alive = true;
    const clamp = (v) => Math.max(0, Math.min(1, v));

    const setup = () => {
      const dpr = window.devicePixelRatio || 1;
      W = canvas.clientWidth;
      // फ़ॉन्ट कोई भी हो, नाम स्क्रीन की लगभग 62% चौड़ाई ले
      ctx.font = `400 100px ${font}`;
      size = Math.min((W * 0.62 * 100) / ctx.measureText(name).width, 300);
      H = size * 1.55;
      canvas.style.height = `${H}px`;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `400 ${size}px ${font}`;
      x0 = W * 0.06;
      x1 = x0 + ctx.measureText(name).width;
      base = size * 1.15;
      // 'पाई' के पिक्सेल से शिरोरेखा की जगह और मोटाई
      ctx.fillText('पाई', x0, base);
      const img = ctx.getImageData(0, 0, canvas.width, Math.floor(base * dpr));
      const rows = Array.from({ length: img.height }, (_, y) => {
        let n = 0;
        for (let x = 0; x < img.width; x++) if (img.data[(y * img.width + x) * 4 + 3] > 128) n++;
        return n;
      });
      const limit = Math.max(...rows) * 0.65;
      const top = rows.findIndex((n) => n > limit);
      let end = top;
      while (rows[end] > limit) end++;
      thick = (end - top) / dpr;
      lineY = top / dpr + thick / 2;
    };

    const draw = (now) => {
      start = start ?? now;
      const t = still ? 20 : (now - start) / 1000;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = color;

      ctx.globalAlpha = clamp((t - 0.4) / 0.5);
      ctx.fillText(name, x0, base);
      ctx.globalAlpha = 1;

      const grown = W * clamp(t / 0.9);
      ctx.fillRect(0, lineY - thick / 2, Math.min(grown, x1 - 3), thick);

      const from = x1 - 4;
      if (grown > from) {
        const span = W - from;
        const front = 1 - clamp((t - 0.9) / 1.2); // लहर दाएँ से अंदर आती है
        const energy = t < 2.2 ? 1 : 0.12 + 0.88 * Math.exp(-(t - 2.2) * 0.8);
        const points = [];
        for (let x = from; x <= grown; x += 2) {
          const p = (x - from) / span;
          const enter = clamp((p - front) * 6);
          const amp = size * 0.13 * energy * enter * (1 - p * 0.75) * clamp((x - from) / 30);
          const wave = Math.sin(x * 0.07 + t * 7) * (0.7 + 0.3 * Math.sin(x * 0.019 - t * 3)) + 0.2 * Math.sin(x * 0.31 + t * 11);
          const half = (thick * (1 - p) ** 4 + 1.2) / 2;
          points.push([x, lineY + amp * wave, half]);
        }
        const shade = ctx.createLinearGradient(from, 0, W, 0);
        shade.addColorStop(0, color);
        shade.addColorStop(0.35, accent);
        shade.addColorStop(1, accent);
        ctx.fillStyle = shade;
        ctx.beginPath();
        points.forEach(([x, y, h]) => ctx.lineTo(x, y - h));
        points.reverse().forEach(([x, y, h]) => ctx.lineTo(x, y + h));
        ctx.fill();
      }
      if (!still) frame = requestAnimationFrame(draw);
    };

    const run = () => {
      if (!alive) return;
      cancelAnimationFrame(frame);
      setup();
      frame = requestAnimationFrame(draw);
    };
    loadSheet().then(() => document.fonts.load(`400 100px ${font}`, name)).then(run, run);
    window.addEventListener('resize', run);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', run);
    };
  }, [color, accent, font]);
  return <canvas ref={ref} className="block w-full" role="img" aria-label="खड़ी पाई" />;
}

export default function LoginScreen({
  darkMode, setDarkMode, lang, setLang,
  username, setUsername, password, setPassword, loginError, onSubmit
}) {
  const hi = lang === 'hi';
  const main = darkMode ? '#F4F4F2' : '#990014';
  const accent = '#FC4A00';
  const c = darkMode
    ? { bg: '#111112', ink: '#F4F4F2', muted: '#A5A5A8', line: '#333336' }
    : { bg: '#FFFFFF', ink: '#151515', muted: '#5F5F63', line: '#E4E4E2' };
  const red = '#C4301C';
  const field = 'mt-1.5 w-full rounded-2xl border bg-transparent px-4 py-4 text-xl outline-none focus:ring-2 focus:ring-current';
  const pill = 'rounded-full border px-5 py-2 text-lg font-medium';

  return (
    <div className="kp min-h-screen pb-10" style={{ background: c.bg, color: c.ink }}>
      <style>{`.kp { font-family: 'Figtree', 'Mukta', sans-serif; }`}</style>

      <div className="flex justify-end gap-2 px-5 sm:px-12 py-4 text-white" style={{ background: 'linear-gradient(90deg, #991009, #FA7B39)' }}>
        <button className={pill} style={{ borderColor: '#FFFFFF' }} onClick={() => setDarkMode(!darkMode)}>
          {darkMode ? (hi ? 'लाइट' : 'Light') : (hi ? 'डार्क' : 'Dark')}
        </button>
        <button className={pill} style={{ borderColor: '#FFFFFF' }} onClick={() => setLang(hi ? 'en' : 'hi')}>
          {hi ? 'English' : 'हिन्दी'}
        </button>
      </div>

      <Hero color={main} accent={accent} font="'Yatra One', cursive" />

      <form onSubmit={onSubmit} className="mt-8 ml-[6%] mr-[6%] max-w-lg space-y-5 text-xl">
          <label className="block font-medium">
            {hi ? 'यूज़रनेम' : 'Username'}
            <input className={field} style={{ borderColor: c.line }} value={username} onChange={(e) => setUsername(e.target.value)} required />
          </label>
          <label className="block font-medium">
            {hi ? 'पासवर्ड' : 'Password'}
            <input type="password" className={field} style={{ borderColor: c.line }} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {loginError && <p className="font-medium" style={{ color: red }}>{loginError}</p>}
          <button type="submit" className="w-full rounded-full py-4 text-xl font-semibold" style={{ background: darkMode ? '#FC4A00' : '#990014', color: '#FFFFFF' }}>
            {hi ? 'साइन इन करें' : 'Sign in'}
          </button>
        </form>

    </div>
  );
}
