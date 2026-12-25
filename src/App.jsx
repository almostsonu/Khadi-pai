import React, { useState, useRef, useEffect } from 'react';
import {
  Play, Pause, Check, Copy, Trash2, Mic, Monitor,
  Link as LinkIcon, X, Plus, Settings, FileText, Sparkles
} from 'lucide-react';

// कस्टम Khadi-पाई वेवफ़ॉर्म लोगो
const KhadiPaiLogo = ({ large = false, dark = false }) => {
  const strokeColor = dark ? '#E8EAD6' : '#141A2E';
  if (large) {
    return (
      <div className="w-full flex items-center select-none overflow-hidden py-2">
        <span
          className="text-6xl sm:text-8xl md:text-[118px] font-extrabold tracking-tight leading-none flex-shrink-0"
          style={{ color: strokeColor }}
        >
          Khadi-पाई
        </span>
        <svg
          viewBox="0 0 900 120"
          preserveAspectRatio="none"
          className="h-16 sm:h-24 md:h-28 flex-1 -ml-1.5 mt-1"
          fill="none"
        >
          <path
            d="M0 30 L50 30 Q68 30 82 22 T114 34 T148 25 T184 33 T224 27 T268 32 T320 29 T390 31 L900 30"
            stroke={strokeColor}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shirorekha-wave-draw"
          />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex items-center select-none">
      <span
        className="text-xl sm:text-2xl font-extrabold tracking-tight leading-none"
        style={{ color: strokeColor }}
      >
        Khadi-पाई
      </span>
      <svg viewBox="0 0 120 32" className="h-7 w-24 -ml-0.5" fill="none">
        <path
          d="M0 10 L14 10 Q20 10 25 6 T36 14 T48 7 T62 12 T80 9 L120 10"
          stroke={strokeColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

// हिंदी शब्द सुधार इंजन
const formatHindiText = (text, customDict = []) => {
  if (!text) return '';
  let formatted = text;
  customDict.forEach(({ wrong, right }) => {
    if (wrong && right) {
      const regex = new RegExp(wrong.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      formatted = formatted.replace(regex, right);
    }
  });
  return formatted.replace(/\s+([,।?!])/g, '$1').replace(/\.(\s|$)/g, '।$1');
};

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('kp_auth') === 'true');
  const [username, setUsername] = useState('Khadi-pai');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [lang, setLang] = useState('en');

  // चुना हुआ सक्रिय AI इंजन: 'sarvam' | 'elevenlabs' | 'deepgram'
  const [selectedEngine, setSelectedEngine] = useState(() => localStorage.getItem('kp_engine') || 'sarvam');

  const [backendUrl, setBackendUrl] = useState(() => localStorage.getItem('kp_backend') || 'http://127.0.0.1:8000');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [isEditingText, setIsEditingText] = useState(false);

  const [customTerms, setCustomTerms] = useState(() => {
    const saved = localStorage.getItem('kp_terms');
    return saved ? JSON.parse(saved) : [
      { wrong: 'सरफेसी', right: 'सरफ़ेसी' },
      { wrong: 'लोक सभा', right: 'लोकसभा' }
    ];
  });
  const [newWrong, setNewWrong] = useState('');
  const [newRight, setNewRight] = useState('');

  const [title, setTitle] = useState('Lok Sabha LIVE: Parliament Winter Session 2026 LIVE | PM Modi | Amit Shah | लोकसभा LIVE | OM Birla');
  const [speaker, setSpeaker] = useState('');
  const [place, setPlace] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [includeTimes, setIncludeTimes] = useState(false);
  const [copied, setCopied] = useState(false);

  const [segments, setSegments] = useState([
    {
      id: 1,
      time: '00:00',
      text: 'सर, प्रश्न है कि विधेयक को पूर्वस्थापित करने की अनुमति प्रदान की जाए जो सदस्य इसके पक्ष में हाँ कहें, जो सदस्य विरोध में ना कहें, मेरे विचार में निर्णय हाँ वालों के पक्ष में, हाँ वालों के पक्ष में अनुमति प्रदान की जाती है। माननीय सदस्य अब विधेयक पूर्वस्थापित करें सर, आई इंट्रोड्यूस द बिल अमेंडिंग द... सरफ़ेसी एक्ट 2002 आइटम नंबर 69 सर, आइटम नंबर 69, आई सीक टू मूव फॉर लीव टू इंट्रोड्यूस ए बिल टू प्रोवाइड फॉर प्रिवेंशन ऑफ वायलेंस अगेंस्ट एडवोकेट्स एंड...'
    }
  ]);

  const [isRecording, setIsRecording] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(33);
  const [audioUrl, setAudioUrl] = useState(null);
  const [lastAudioBlob, setLastAudioBlob] = useState(null);
  const [isReTranscribing, setIsReTranscribing] = useState(false);

  const audioRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const wsRef = useRef(null);
  const streamRef = useRef(null);
  const recordedChunksRef = useRef([]);

  useEffect(() => {
    if (!isPlaying || audioUrl) return;
    const timer = setInterval(() => {
      setCurrentTime((prev) => {
        if (prev >= duration) {
          setIsPlaying(false);
          return 0;
        }
        return +(prev + 0.15 * playbackSpeed).toFixed(2);
      });
    }, 150);
    return () => clearInterval(timer);
  }, [isPlaying, duration, playbackSpeed, audioUrl]);

  // हूबहू 'शिरोरेखा' वाले रंग और UI स्टाइल्स
  const bgMain = darkMode ? 'bg-[#12151E] text-[#E8EAD6]' : 'bg-[#E5E7D6] text-[#141A2E]';
  const bgInput = darkMode ? 'bg-[#1B202E] border-[#323A4F] text-[#E8EAD6]' : 'bg-[#ECEEE0] border-[#BFC4B0] text-[#141A2E]';
  const btnPrimary = darkMode ? 'bg-[#E8EAD6] text-[#141A2E] hover:bg-white' : 'bg-[#161D31] text-white hover:bg-[#232D4B]';
  const btnOutline = darkMode ? 'border-[#3E465E] text-[#E8EAD6] hover:bg-[#252B3D]' : 'border-[#8D9282] text-[#141A2E] hover:bg-[#DCDFC9]';

  const engineLabels = {
    sarvam: 'Sarvam AI',
    elevenlabs: 'ElevenLabs',
    deepgram: 'Deepgram'
  };

  const handleSelectEngine = (eng) => {
    setSelectedEngine(eng);
    localStorage.setItem('kp_engine', eng);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (username.trim() === 'Khadi-pai' && password === 'Jansampark@2026') {
      setIsLoggedIn(true);
      localStorage.setItem('kp_auth', 'true');
      setLoginError('');
    } else {
      setLoginError(lang === 'hi' ? 'गलत यूज़रनेम या पासवर्ड!' : 'Invalid Username or Password!');
    }
  };

  const formatSeconds = (sec) => {
    const mins = Math.floor(sec / 60).toString().padStart(2, '0');
    const secs = Math.floor(sec % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  // लाइव ऑडियो कैप्चर (चुने हुए इंजन के साथ)
  const startCapture = async (mode) => {
    try {
      setStatusMsg(lang === 'hi' ? 'ऑडियो जोड़ा जा रहा है...' : 'Connecting audio...');
      const stream = mode === 'tab'
        ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
        : await navigator.mediaDevices.getUserMedia({ audio: true });

      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        alert(lang === 'hi' ? 'कृपया "Share tab audio" पर ज़रूर टिक करें!' : 'Please check "Share tab audio"!');
        stream.getTracks().forEach((t) => t.stop());
        setStatusMsg('');
        return;
      }

      streamRef.current = stream;
      recordedChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(new MediaStream(audioTracks), { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      const wsProtocol = backendUrl.startsWith('https') ? 'wss' : 'ws';
      const cleanHost = backendUrl.replace(/^https?:\/\//, '');
      const ws = new WebSocket(`${wsProtocol}://${cleanHost}/ws/transcribe?engine=${selectedEngine}`);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsRecording(true);
        setStatusMsg(
          lang === 'hi'
            ? `लाइव सुन रहा है (${engineLabels[selectedEngine]})...`
            : `Listening live (${engineLabels[selectedEngine]})...`
        );
        mediaRecorder.start(1000);
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.error) {
          setStatusMsg(data.error);
          return;
        }
        if (data.transcript) {
          const cleanText = formatHindiText(data.transcript, customTerms);
          setSegments((prev) => {
            const last = prev[prev.length - 1];
            if (last && !data.is_final) {
              return [...prev.slice(0, -1), { ...last, text: cleanText }];
            }
            return [...prev, { id: Date.now(), time: formatSeconds(prev.length * 15), text: cleanText }];
          });
        }
      };

      ws.onerror = () => {
        setStatusMsg(lang === 'hi' ? 'सर्वर कनेक्ट नहीं है (ऊपर Server बटन में लिंक डालें)' : 'Server not connected');
      };

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
          if (ws.readyState === WebSocket.OPEN) ws.send(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
        setLastAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
      };

      audioTracks[0].onended = () => stopCapture();
    } catch {
      setStatusMsg('');
    }
  };

  const stopCapture = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') mediaRecorderRef.current.stop();
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    if (wsRef.current) wsRef.current.close();
    setIsRecording(false);
    setStatusMsg('');
  };

  // YouTube लिंक से चुने हुए इंजन के साथ ट्रांसक्रिप्शन
  const startYoutubeTranscribe = async () => {
    if (!youtubeUrl.trim()) return;
    setIsRecording(true);
    setStatusMsg(
      lang === 'hi'
        ? `${engineLabels[selectedEngine]} से YouTube ट्रांसक्रिप्शन चल रहा है...`
        : `Transcribing YouTube with ${engineLabels[selectedEngine]}...`
    );
    try {
      const res = await fetch(`${backendUrl}/api/youtube-transcribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: youtubeUrl, engine: selectedEngine, terms: customTerms })
      });
      const data = await res.json();
      if (data.detail) {
        alert(data.detail);
      } else {
        if (data.title) setTitle(data.title);
        if (data.transcript) {
          setSegments([{ id: Date.now(), time: '00:00', text: formatHindiText(data.transcript, customTerms) }]);
        }
      }
      setStatusMsg('');
    } catch {
      setStatusMsg(lang === 'hi' ? 'पहले ऊपर Server बटन में Render सर्वर का लिंक डालें।' : 'Connect backend server first.');
    } finally {
      setIsRecording(false);
    }
  };

  // किसी भी इंजन (Sarvam / ElevenLabs / Deepgram) को चुनकर दोबारा ट्रांसक्राइब करना
  const handleTranscribeWithEngine = async (engineName) => {
    handleSelectEngine(engineName);
    if (!lastAudioBlob && !youtubeUrl.trim()) {
      setSegments(segments.map((s) => ({ ...s, text: formatHindiText(s.text, customTerms) })));
      alert(
        lang === 'hi'
          ? `अब ${engineLabels[engineName]} इंजन चुन लिया गया है! अगली रिकॉर्डिंग या YouTube लिंक इसी इंजन से चलेगी।`
          : `Selected ${engineLabels[engineName]}! Next recording or YouTube link will use ${engineLabels[engineName]}.`
      );
      return;
    }

    if (youtubeUrl.trim()) {
      startYoutubeTranscribe();
      return;
    }

    if (lastAudioBlob) {
      setIsReTranscribing(true);
      setStatusMsg(`${engineLabels[engineName]} से दोबारा ट्रांसक्राइब हो रहा है...`);
      try {
        const formData = new FormData();
        formData.append('file', lastAudioBlob, 'recording.webm');
        formData.append('engine', engineName);
        const res = await fetch(`${backendUrl}/api/transcribe-audio`, {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        if (data.transcript) {
          setSegments([{ id: Date.now(), time: '00:00', text: formatHindiText(data.transcript, customTerms) }]);
        } else if (data.detail) {
          alert(data.detail);
        }
      } catch {
        alert(lang === 'hi' ? 'सर्वर से कनेक्ट नहीं हो पाया।' : 'Could not connect to server.');
      } finally {
        setIsReTranscribing(false);
        setStatusMsg('');
      }
    }
  };

  const getExportContent = () => {
    const header = `${title}\n${speaker ? `Speaker: ${speaker} | ` : ''}${place ? `Place: ${place} | ` : ''}Date: ${date}\n${'-'.repeat(50)}\n\n`;
    const body = segments.map((s) => (includeTimes ? `[${s.time}] ${s.text}` : s.text)).join('\n\n');
    return header + body;
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(getExportContent());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([getExportContent()], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Khadi-Pai_${date}.txt`;
    a.click();
  };

  // Microsoft Word (.doc / .docx compatible) फ़ाइल डाउनलोड
  const handleDownloadWord = () => {
    const bodyHtml = segments
      .map((s) => `<p style="font-size:14pt;line-height:1.8;font-family:'Mangal','Noto Sans Devanagari',sans-serif;">${includeTimes ? `<b>[${s.time}]</b> ` : ''}${s.text}</p>`)
      .join('');

    const htmlDoc = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office'
            xmlns:w='urn:schemas-microsoft-com:office:word'
            xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${title}</title></head>
      <body style="font-family:'Mangal','Noto Sans Devanagari',sans-serif;">
        <h1 style="font-size:18pt;color:#141A2E;">${title}</h1>
        <p style="font-size:11pt;color:#444;">
          ${speaker ? `<b>Speaker:</b> ${speaker} &nbsp;|&nbsp; ` : ''}
          ${place ? `<b>Place:</b> ${place} &nbsp;|&nbsp; ` : ''}
          <b>Date:</b> ${date}
        </p>
        <hr/>
        ${bodyHtml}
      </body>
      </html>
    `;
    const blob = new Blob(['\ufeff', htmlDoc], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Khadi-Pai_${date}.doc`;
    a.click();
  };

  const togglePlay = () => {
    if (audioRef.current) {
      isPlaying ? audioRef.current.pause() : audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const cycleSpeed = () => {
    const speeds = [1, 1.25, 1.5, 2];
    const next = speeds[(speeds.indexOf(playbackSpeed) + 1) % speeds.length];
    setPlaybackSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const waveBars = Array.from({ length: 120 }, (_, i) =>
    Math.max(14, Math.abs(Math.sin(i * 0.45) * 44 + Math.cos(i * 1.2) * 24))
  );

  const allWordsCount = segments.reduce((acc, seg) => acc + seg.text.trim().split(/\s+/).length, 0);
  const activeGlobalWordIndex = (isPlaying || isRecording)
    ? (isRecording
        ? allWordsCount - 1
        : Math.min(allWordsCount - 1, Math.floor((currentTime / (duration || 1)) * allWordsCount)))
    : -1;

  const waveAnimationStyle = (
    <style>{`
      @keyframes drawWave {
        0% { stroke-dashoffset: 1000; }
        100% { stroke-dashoffset: 0; }
      }
      .shirorekha-wave-draw {
        stroke-dasharray: 1000;
        stroke-dashoffset: 0;
        animation: drawWave 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
    `}</style>
  );

  // ================= 1. हूबहू 'शिरोरेखा' जैसा लॉगिन पेज =================
  if (!isLoggedIn) {
    return (
      <div className={`min-h-screen transition-colors duration-300 flex flex-col justify-between py-6 sm:py-10 ${bgMain}`}>
        {waveAnimationStyle}

        <div className="w-full px-6 sm:px-14 flex justify-end items-center gap-6 text-sm font-medium">
          <button onClick={() => setDarkMode(!darkMode)} className="hover:opacity-70 transition">
            {lang === 'hi' ? (darkMode ? 'लाइट' : 'डार्क') : (darkMode ? 'Light' : 'Dark')}
          </button>
          <button onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')} className="hover:opacity-70 transition">
            {lang === 'hi' ? 'English' : 'हिन्दी'}
          </button>
        </div>

        <div className="w-full my-auto">
          <div className="pl-6 sm:pl-16 md:pl-24">
            <KhadiPaiLogo large={true} dark={darkMode} />
          </div>

          <div className="px-6 sm:px-16 md:px-24 mt-8 sm:mt-10">
            <form onSubmit={handleLogin} className="max-w-xs space-y-5">
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  {lang === 'hi' ? 'यूज़रनेम (Username)' : 'Username'}
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded border text-base outline-none focus:ring-2 focus:ring-[#141A2E] ${bgInput}`}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">
                  {lang === 'hi' ? 'पासवर्ड (Password)' : 'Password'}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded border text-base outline-none focus:ring-2 focus:ring-[#141A2E] ${bgInput}`}
                  required
                />
              </div>

              {loginError && <p className="text-red-600 text-sm font-medium">{loginError}</p>}

              <button
                type="submit"
                className={`w-full py-2.5 rounded font-semibold text-base transition ${btnPrimary}`}
              >
                {lang === 'hi' ? 'साइन इन करें' : 'Sign in'}
              </button>
            </form>
          </div>
        </div>

        <div />
      </div>
    );
  }

  // ================= 2. हूबहू 'शिरोरेखा' जैसा मुख्य डैशबोर्ड =================
  let runningWordCounter = 0;

  return (
    <div className={`min-h-screen pb-28 transition-colors duration-300 ${bgMain}`}>
      {waveAnimationStyle}

      <header className="no-print max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
        <KhadiPaiLogo large={false} dark={darkMode} />

        <nav className="flex items-center gap-5 sm:gap-7 text-sm font-medium">
          <button onClick={() => setShowTermsModal(true)} className="hover:underline">
            {lang === 'hi' ? 'नाम और शब्द' : 'Names and terms'}
          </button>
          <button onClick={() => setShowSettingsModal(true)} className="hover:underline flex items-center gap-1">
            <Settings className="w-4 h-4" /> {lang === 'hi' ? 'सर्वर' : 'Server'}
          </button>
          <button onClick={() => setDarkMode(!darkMode)} className="hover:underline">
            {lang === 'hi' ? (darkMode ? 'लाइट' : 'डार्क') : (darkMode ? 'Light' : 'Dark')}
          </button>
          <button onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')} className="hover:underline">
            {lang === 'hi' ? 'English' : 'हिन्दी'}
          </button>
          <button
            onClick={() => { setIsLoggedIn(false); localStorage.removeItem('kp_auth'); }}
            className="hover:underline"
          >
            {lang === 'hi' ? 'साइन आउट' : 'Sign out'}
          </button>
        </nav>
      </header>

      {/* लाइव रिकॉर्डिंग और YouTube बार (सक्रिय इंजन बैज के साथ) */}
      <div className="no-print max-w-6xl mx-auto px-6 mb-6">
        <div className={`p-3 rounded-lg border flex flex-wrap items-center gap-3 ${bgInput}`}>
          {!isRecording && !isReTranscribing ? (
            <>
              <button onClick={() => startCapture('tab')} className={`px-3.5 py-2 rounded text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${btnPrimary}`}>
                <Monitor className="w-4 h-4" />
                {lang === 'hi' ? 'टैब ऑडियो (लाइव)' : 'Capture Tab Audio'}
              </button>
              <button onClick={() => startCapture('mic')} className={`px-3.5 py-2 rounded border text-xs sm:text-sm font-medium flex items-center gap-2 transition ${btnOutline}`}>
                <Mic className="w-4 h-4" />
                {lang === 'hi' ? 'माइक रिकॉर्ड' : 'Mic Record'}
              </button>
              <div className="flex-1 min-w-[200px] flex items-center gap-2">
                <div className="relative flex-1">
                  <LinkIcon className="w-4 h-4 absolute left-3 top-2.5 opacity-50" />
                  <input
                    type="text"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder={lang === 'hi' ? 'YouTube लाइव या वीडियो लिंक यहाँ पेस्ट करें...' : 'Paste YouTube live/video URL...'}
                    className={`w-full pl-9 pr-3 py-1.5 rounded border text-sm outline-none ${bgMain}`}
                  />
                </div>
                <button onClick={startYoutubeTranscribe} className={`px-4 py-1.5 rounded text-xs sm:text-sm font-semibold transition ${btnPrimary}`}>
                  {lang === 'hi' ? 'चलाएँ' : 'Transcribe'}
                </button>
              </div>
              <span className={`text-xs px-2.5 py-1 rounded border font-semibold ${btnOutline}`}>
                Engine: {engineLabels[selectedEngine]}
              </span>
            </>
          ) : (
            <div className="w-full flex items-center justify-between px-2">
              <div className="flex items-center gap-2.5 font-semibold text-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
                <span>{statusMsg}</span>
              </div>
              {isRecording && (
                <button onClick={stopCapture} className="px-4 py-1.5 rounded bg-red-600 text-white text-sm font-semibold">
                  {lang === 'hi' ? 'रोकें (Stop)' : 'Stop'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* मुख्य ग्रिड */}
      <main className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8">
          <textarea
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            rows={3}
            className="w-full bg-transparent text-2xl sm:text-4xl font-bold leading-snug resize-none outline-none border-b border-current/25 pb-4"
          />

          <div className="flex flex-wrap items-center gap-6 py-4 text-sm border-b border-current/15 mb-6">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{lang === 'hi' ? 'वक्ता' : 'Speaker'}</span>
              <input
                type="text"
                value={speaker}
                onChange={(e) => setSpeaker(e.target.value)}
                placeholder="Add name"
                className="bg-transparent outline-none opacity-80 w-28"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold">{lang === 'hi' ? 'स्थान' : 'Place'}</span>
              <input
                type="text"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                placeholder="Add place"
                className="bg-transparent outline-none opacity-80 w-28"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold">{lang === 'hi' ? 'दिनांक' : 'Date'}</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="bg-transparent outline-none opacity-90"
              />
            </div>
            <button
              onClick={() => setIsEditingText(!isEditingText)}
              className={`no-print ml-auto text-xs px-2.5 py-1 rounded border ${btnOutline}`}
            >
              {isEditingText ? (lang === 'hi' ? 'वेव मोड देखें' : 'Wave Mode') : (lang === 'hi' ? 'टेक्स्ट सुधारें' : 'Edit Text')}
            </button>
          </div>

          <div className="space-y-6">
            {segments.map((seg, index) => {
              const words = seg.text.trim().split(/\s+/);
              return (
                <div key={seg.id} className="flex items-start gap-4">
                  <span className="text-xs font-mono opacity-60 pt-2 select-none">{seg.time}</span>
                  {isEditingText ? (
                    <textarea
                      value={seg.text}
                      onChange={(e) => {
                        const updated = [...segments];
                        updated[index].text = e.target.value;
                        setSegments(updated);
                      }}
                      rows={Math.max(4, Math.ceil(seg.text.length / 65))}
                      className="w-full bg-transparent text-lg sm:text-xl leading-relaxed outline-none resize-none border rounded p-2 border-current/20"
                    />
                  ) : (
                    <div className="w-full text-lg sm:text-xl leading-loose">
                      {words.map((word, wIdx) => {
                        const currentWordIdx = runningWordCounter++;
                        const isActive = currentWordIdx === activeGlobalWordIndex;
                        return (
                          <span
                            key={wIdx}
                            onClick={() => {
                              const targetSec = (currentWordIdx / (allWordsCount || 1)) * duration;
                              setCurrentTime(targetSec);
                              if (audioRef.current) audioRef.current.currentTime = targetSec;
                            }}
                            className={`relative inline-block mr-1.5 px-1 rounded cursor-pointer transition-all duration-150 ${
                              isActive
                                ? darkMode
                                  ? 'bg-[#E8EAD6] text-[#141A2E] font-bold scale-105'
                                  : 'bg-[#141A2E] text-[#E8EAD6] font-bold scale-105'
                                : 'hover:bg-current/10'
                            }`}
                          >
                            {isActive && (
                              <svg
                                viewBox="0 0 40 10"
                                className="w-full h-2.5 absolute -top-3 left-0 animate-pulse"
                                fill="none"
                              >
                                <path
                                  d="M0 5 L6 5 L10 1 L15 9 L20 2 L25 8 L30 3 L34 5 L40 5"
                                  stroke={darkMode ? '#E8EAD6' : '#141A2E'}
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                />
                              </svg>
                            )}
                            {word}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* दायाँ कंट्रोल पैनल: Export (PDF, WORD, TXT, Copy text) + Engine Selection */}
        <aside className="no-print lg:col-span-4 space-y-8">
          <div className="space-y-3">
            <h3 className="text-sm font-bold">Export</h3>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => window.print()} className={`py-2.5 rounded font-semibold text-sm transition ${btnPrimary}`}>
                PDF
              </button>
              <button onClick={handleDownloadWord} className={`py-2.5 rounded font-semibold text-sm transition ${btnPrimary}`}>
                WORD
              </button>
              <button onClick={handleDownloadTxt} className={`py-2.5 rounded font-semibold text-sm transition ${btnPrimary}`}>
                TXT
              </button>
            </div>
            <button onClick={handleCopyText} className={`w-full py-2.5 rounded border font-medium text-sm flex items-center justify-center gap-2 transition ${btnOutline}`}>
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? (lang === 'hi' ? 'कॉपी हो गया!' : 'Copied!') : 'Copy text'}
            </button>
            <label className="flex items-center gap-2 text-sm cursor-pointer pt-1 select-none">
              <input
                type="checkbox"
                checked={includeTimes}
                onChange={(e) => setIncludeTimes(e.target.checked)}
                className="rounded"
              />
              <span>Include times</span>
            </label>
          </div>

          {/* ट्रांसक्रिप्शन इंजन चुनें (Sarvam / ElevenLabs / Deepgram) */}
          <div className="space-y-2.5 pt-3 border-t border-current/15">
            <h3 className="text-sm font-bold">
              {lang === 'hi' ? 'ट्रांसक्रिप्शन इंजन चुनें' : 'Transcribe with Engine'}
            </h3>
            <p className="text-xs opacity-75 leading-relaxed">
              {lang === 'hi'
                ? 'जिस भी इंजन को चुनेंगे, लाइव और YouTube ट्रांसक्रिप्शन उसी से चलेगा:'
                : 'Choose which AI engine to use for live and YouTube transcription:'}
            </p>

            <button
              onClick={() => handleTranscribeWithEngine('sarvam')}
              className={`w-full py-2.5 px-3.5 rounded border text-sm font-medium flex items-center justify-between transition ${
                selectedEngine === 'sarvam' ? btnPrimary : btnOutline
              }`}
            >
              <span>Transcribe with Sarvam</span>
              {selectedEngine === 'sarvam' && <Check className="w-4 h-4" />}
            </button>

            <button
              onClick={() => handleTranscribeWithEngine('elevenlabs')}
              className={`w-full py-2.5 px-3.5 rounded border text-sm font-medium flex items-center justify-between transition ${
                selectedEngine === 'elevenlabs' ? btnPrimary : btnOutline
              }`}
            >
              <span>Transcribe with ElevenLabs</span>
              {selectedEngine === 'elevenlabs' && <Check className="w-4 h-4" />}
            </button>

            <button
              onClick={() => handleTranscribeWithEngine('deepgram')}
              className={`w-full py-2.5 px-3.5 rounded border text-sm font-medium flex items-center justify-between transition ${
                selectedEngine === 'deepgram' ? btnPrimary : btnOutline
              }`}
            >
              <span>Transcribe with Deepgram</span>
              {selectedEngine === 'deepgram' && <Check className="w-4 h-4" />}
            </button>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-current/15 text-sm">
            <button
              onClick={() => {
                if (window.confirm(lang === 'hi' ? 'क्या आप यह ट्रांसक्रिप्ट मिटाना चाहते हैं?' : 'Delete this transcript?')) {
                  setSegments([{ id: Date.now(), time: '00:00', text: '' }]);
                }
              }}
              className="block underline hover:opacity-75 text-left opacity-80"
            >
              Delete this transcript
            </button>
          </div>
        </aside>
      </main>

      <footer className={`no-print fixed bottom-0 left-0 right-0 border-t px-4 sm:px-8 py-3 z-40 ${bgMain} border-current/20`}>
        {audioUrl && (
          <audio
            ref={audioRef}
            src={audioUrl}
            onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
            onLoadedMetadata={() => setDuration(audioRef.current?.duration || 33)}
            onEnded={() => setIsPlaying(false)}
          />
        )}
        <div className="max-w-6xl mx-auto flex items-center gap-4">
          <button
            onClick={togglePlay}
            className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 transition ${btnPrimary}`}
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <span className="text-xs font-mono opacity-80 w-10">{formatSeconds(currentTime)}</span>

          <div
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = (e.clientX - rect.left) / rect.width;
              const newTime = ratio * duration;
              setCurrentTime(newTime);
              if (audioRef.current) audioRef.current.currentTime = newTime;
            }}
            className="flex-1 h-10 flex items-center justify-between gap-[2px] cursor-pointer overflow-hidden"
          >
            {waveBars.map((height, i) => {
              const progress = (currentTime / (duration || 1)) * waveBars.length;
              const isPlayed = i <= progress;
              return (
                <div
                  key={i}
                  style={{ height: `${height}%` }}
                  className={`w-[2px] rounded-full transition-colors ${
                    isPlayed
                      ? darkMode ? 'bg-[#E8EAD6]' : 'bg-[#141A2E]'
                      : darkMode ? 'bg-white/20' : 'bg-[#141A2E]/25'
                  }`}
                />
              );
            })}
          </div>

          <span className="text-xs font-mono opacity-80 w-10 text-right">{formatSeconds(duration)}</span>

          <button onClick={cycleSpeed} className="text-xs font-bold px-2 py-1 rounded hover:bg-current/10">
            {playbackSpeed}×
          </button>
        </div>
      </footer>

      {showTermsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className={`max-w-md w-full rounded-xl p-6 border shadow-xl ${bgMain}`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg">Names and terms (शब्द सुधार)</h3>
              <button onClick={() => setShowTermsModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                placeholder="गलत शब्द"
                value={newWrong}
                onChange={(e) => setNewWrong(e.target.value)}
                className={`w-1/2 px-3 py-2 rounded border text-sm ${bgInput}`}
              />
              <input
                type="text"
                placeholder="सही हिंदी शब्द"
                value={newRight}
                onChange={(e) => setNewRight(e.target.value)}
                className={`w-1/2 px-3 py-2 rounded border text-sm ${bgInput}`}
              />
              <button
                onClick={() => {
                  if (newWrong && newRight) {
                    const updated = [...customTerms, { wrong: newWrong, right: newRight }];
                    setCustomTerms(updated);
                    localStorage.setItem('kp_terms', JSON.stringify(updated));
                    setNewWrong('');
                    setNewRight('');
                  }
                }}
                className={`px-3 rounded ${btnPrimary}`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-52 overflow-y-auto space-y-2">
              {customTerms.map((t, idx) => (
                <div key={idx} className={`flex justify-between items-center px-3 py-2 rounded border text-sm ${bgInput}`}>
                  <span>{t.wrong} → <strong>{t.right}</strong></span>
                  <button
                    onClick={() => {
                      const updated = customTerms.filter((_, i) => i !== idx);
                      setCustomTerms(updated);
                      localStorage.setItem('kp_terms', JSON.stringify(updated));
                    }}
                    className="text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showSettingsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className={`max-w-md w-full rounded-xl p-6 border shadow-xl ${bgMain}`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg">API Engine Server URL</h3>
              <button onClick={() => setShowSettingsModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs opacity-75 mb-3">
              अपने Render.com सर्वर का लिंक डालें ताकि Sarvam, ElevenLabs और Deepgram APIs चलें।
            </p>
            <input
              type="text"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              className={`w-full px-3 py-2 rounded border text-sm mb-4 ${bgInput}`}
            />
            <button
              onClick={() => { localStorage.setItem('kp_backend', backendUrl); setShowSettingsModal(false); }}
              className={`w-full py-2.5 rounded font-semibold text-sm ${btnPrimary}`}
            >
              Save Server URL
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
