import React, { useEffect, useRef, useState } from 'react';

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
    const name = 'जनसम्पर्क@2027';
    let frame, start, W, H, size, x0, x1, base, lineY, thick, alive = true;
    const clamp = (v) => Math.max(0, Math.min(1, v));
    // माउस (या उँगली) आने पर लहर तेज़ होती है
    let target = 0, hover = 0, phase = 0, last;
    // लहर सिर्फ़ तब, जब माउस (या उँगली) नाम के ऊपर हो
    const over = (e) => {
      const box = canvas.getBoundingClientRect();
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;
      target = x >= x0 && x <= x1 && y >= lineY - size * 0.4 && y <= base + size * 0.25 ? 1 : 0;
    };
    const off = () => { target = 0; };
    canvas.addEventListener('pointermove', over);
    canvas.addEventListener('pointerdown', over);
    canvas.addEventListener('pointerleave', off);
    canvas.addEventListener('pointercancel', off);

    const setup = () => {
      const dpr = window.devicePixelRatio || 1;
      W = canvas.clientWidth;
      // फ़ॉन्ट कोई भी हो, नाम स्क्रीन की लगभग 62% चौड़ाई ले
      ctx.font = `400 100px ${font}`;
      size = Math.min((W * 0.62 * 100) / ctx.measureText(name).width, window.innerHeight * 0.22, 220);
      H = size * 1.55;
      canvas.style.height = `${H}px`;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `400 ${size}px ${font}`;
      x0 = W * 0.1; // आगे की लहर के लिए जगह
      x1 = x0 + ctx.measureText(name).width;
      base = size * 1.15;
      // हिंदी अक्षरों के पिक्सेल से शिरोरेखा की जगह और मोटाई
      ctx.clearRect(0, 0, W, H);
      ctx.fillText('पर', x0, base);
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
      const dt = Math.min((now - (last ?? now)) / 1000, 0.05);
      last = now;
      hover += (target - hover) * Math.min(dt * 6, 1);
      phase += dt * (7 + 11 * hover);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = color;

      ctx.globalAlpha = clamp((t - 0.4) / 0.5);
      ctx.fillText(name, x0, base);
      ctx.globalAlpha = 1;

      const grown = W * clamp(t / 0.9);
      // नाम के ऊपर सीधी लाइन
      const end = Math.min(grown, x1 - 3);
      if (end > x0) ctx.fillRect(x0, lineY - thick / 2, end - x0, thick);

      // पहली बार खुलने पर एक बार, फिर सिर्फ़ माउस ले जाने पर
      const intro = t < 2.2 ? 1 : Math.exp(-(t - 2.2) * 1.1);
      const energy = Math.max(intro, hover);

      const shade = ctx.createLinearGradient(x1, 0, W, 0);
      shade.addColorStop(0, color);
      shade.addColorStop(0.35, accent);
      shade.addColorStop(1, accent);

      // नाम के किनारे से बाहर की ओर लहर; जाते-जाते पतली
      const side = (from, to, dir, style) => {
        const span = Math.abs((dir > 0 ? W : 0) - from);
        const length = (to - from) * dir;
        if (length <= 0) return;
        // तार की झनकार: एक मुख्य लकीर और दो हल्की परछाइयाँ
        ctx.fillStyle = style;
        [[0, 1], [1.3, 0.4], [2.6, 0.2]].forEach(([shift, alpha]) => {
          const points = [];
          for (let d = 0; d <= length; d += 2) {
            const p = d / span;
            const amp = size * 0.15 * energy * (1 - p * 0.8) * clamp(d / 20);
            const wave = Math.sin(d * 0.11 + shift) * Math.sin(phase * 3.2 + shift * 2)
              + 0.35 * Math.sin(d * 0.29 - phase * 2 + shift);
            const half = shift ? 0.7 : (thick * (1 - p) ** 4 + 1) / 2;
            points.push([from + d * dir, lineY + amp * wave, half]);
          }
          ctx.globalAlpha = shift ? alpha * energy : 1;
          ctx.beginPath();
          points.forEach(([x, y, h]) => ctx.lineTo(x, y - h));
          points.reverse().forEach(([x, y, h]) => ctx.lineTo(x, y + h));
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      };
      side(x0 + 2, Math.max(0, x0 - grown), -1, color);
      side(x1 - 4, grown, 1, shade);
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
      canvas.removeEventListener('pointermove', over);
      canvas.removeEventListener('pointerdown', over);
      canvas.removeEventListener('pointerleave', off);
      canvas.removeEventListener('pointercancel', off);
    };
  }, [color, accent, font]);
  return <canvas ref={ref} className="kp-hero" role="img" aria-label="जनसम्पर्क@2027" />;
}

// App.jsx से props मिलें तो वही चलें, वरना फ़ाइल अपनी state रखे
function useProp(value, setter, initial) {
  const [own, setOwn] = useState(initial);
  return setter ? [value, setter] : [own, setOwn];
}

export default function LoginScreen(props) {
  const [darkMode, setDarkMode] = useProp(props.darkMode, props.setDarkMode, false);
  const [lang, setLang] = useProp(props.lang, props.setLang, 'en');
  const [username, setUsername] = useProp(props.username, props.setUsername, '');
  const [password, setPassword] = useProp(props.password, props.setPassword, '');
  const { loginError } = props;
  const onSubmit = props.onSubmit || ((e) => e.preventDefault());
  const hi = lang === 'hi';
  const main = darkMode ? '#F4F4F2' : '#990014';
  const accent = '#FC4A00';
  const c = darkMode
    ? { bg: '#111112', ink: '#F4F4F2', muted: '#A5A5A8', line: '#333336' }
    : { bg: '#FFFFFF', ink: '#151515', muted: '#5F5F63', line: '#E4E4E2' };
  const red = '#C4301C';

  return (
    <div className="kp" style={{ background: c.bg, color: c.ink }}>
      <style>{`
        body { margin: 0; }
        .kp, .kp * { box-sizing: border-box; }
        .kp { font-family: 'Figtree', 'Mukta', sans-serif; min-height: 100vh; padding-bottom: 16px; }
        .kp-top { display: flex; justify-content: flex-end; gap: 10px; padding: 10px 6%; }
        .kp-pill { border: 1px solid #fff; border-radius: 99px; background: transparent; color: #fff; padding: 6px 18px; font: inherit; cursor: pointer; }
        .kp-hero { display: block; width: 100%; }
        .kp-form { margin: 8px 6% 0 10%; max-width: 400px; }
        .kp-form label { display: block; margin-bottom: 14px; font-weight: 500; }
        .kp-field { display: block; width: 100%; margin-top: 6px; padding: 12px 16px; border: 1px solid; border-radius: 14px; background: transparent; color: inherit; font: inherit; font-size: 18px; }
        .kp-field:focus { outline: 2px solid #FC4A00; }
        .kp-submit { width: 100%; border: 0; border-radius: 99px; padding: 14px; font: inherit; font-size: 18px; font-weight: 600; cursor: pointer; }
      `}</style>

      <div className="kp-top" style={{ background: 'linear-gradient(90deg, #991009, #FA7B39)' }}>
        <button className="kp-pill" onClick={() => setDarkMode(!darkMode)}>
          {darkMode ? (hi ? 'लाइट' : 'Light') : (hi ? 'डार्क' : 'Dark')}
        </button>
        <button className="kp-pill" onClick={() => setLang(hi ? 'en' : 'hi')}>
          {hi ? 'English' : 'हिन्दी'}
        </button>
      </div>

      <Hero color={main} accent={accent} font="'Yatra One', cursive" />

      <form onSubmit={onSubmit} className="kp-form">
          <label>
            {hi ? 'यूज़रनेम' : 'Username'}
            <input className="kp-field" style={{ borderColor: c.line }} value={username} onChange={(e) => setUsername(e.target.value)} required />
          </label>
          <label>
            {hi ? 'पासवर्ड' : 'Password'}
            <input type="password" autoComplete="new-password" className="kp-field" style={{ borderColor: c.line }} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {loginError && <p style={{ color: red }}>{loginError}</p>}
          <button type="submit" className="kp-submit" style={{ background: darkMode ? '#FC4A00' : '#990014', color: '#FFFFFF' }}>
            {hi ? 'साइन इन करें' : 'Sign in'}
          </button>
        </form>

    </div>
  );
}
