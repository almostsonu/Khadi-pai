import React, { useState, useRef, useEffect } from 'react';
import {
  Play, Pause, Check, Copy, Trash2, Mic,
  Link as LinkIcon, X, Plus, Settings, Download, ShieldCheck, Radio
} from 'lucide-react';

// कस्टम Khadi-पाई वेवफ़ॉर्म लोगो
const KhadiPaiLogo = ({ large = false, dark = false }) => {
  const textColor = dark ? '#F8F6F2' : '#7F1D1D';
  const waveColor = dark ? '#FB923C' : '#C2410C';
  if (large) {
    return (
      <div className="w-full flex items-center select-none overflow-hidden py-2">
        <span
          className="text-6xl sm:text-8xl md:text-[115px] font-extrabold tracking-tight leading-none flex-shrink-0"
          style={{ color: textColor }}
        >
          Khadi-पाई
        </span>
        <svg
          viewBox="0 0 800 120"
          preserveAspectRatio="none"
          className="h-16 sm:h-24 md:h-28 flex-1 -ml-2 mt-1"
          fill="none"
        >
          <path
            d="M0 32 L40 32 L55 10 L72 56 L90 14 L110 52 L130 18 L152 46 L176 22 L202 42 L230 26 L260 38 L295 28 L335 35 L380 30 L440 33 L520 31 L800 32"
            stroke={waveColor}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <animate
              attributeName="d"
              dur="2.4s"
              repeatCount="indefinite"
              values="
                M0 32 L40 32 L55 10 L72 56 L90 14 L110 52 L130 18 L152 46 L176 22 L202 42 L230 26 L260 38 L295 28 L335 35 L380 30 L440 33 L520 31 L800 32;
                M0 32 L40 32 L55 20 L72 44 L90 8 L110 58 L130 12 L152 50 L176 18 L202 46 L230 24 L260 40 L295 27 L335 36 L380 30 L440 33 L520 31 L800 32;
                M0 32 L40 32 L55 10 L72 56 L90 14 L110 52 L130 18 L152 46 L176 22 L202 42 L230 26 L260 38 L295 28 L335 35 L380 30 L440 33 L520 31 L800 32
              "
            />
          </path>
        </svg>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="w-9 h-9 rounded-full bg-[#7F1D1D] text-white flex items-center justify-center font-extrabold text-sm shadow-sm">
        पाई
      </div>
      <div>
        <div className="flex items-center">
          <span
            className="text-xl sm:text-2xl font-extrabold tracking-tight leading-none"
            style={{ color: textColor }}
          >
            Khadi-पाई
          </span>
          <svg viewBox="0 0 110 32" className="h-7 w-24 -ml-0.5" fill="none">
            <path
              d="M0 10 L12 10 L17 4 L22 18 L28 6 L34 16 L41 5 L48 15 L56 8 L65 13 L75 7 L86 12 L110 10"
              stroke={waveColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <p className="text-[10px] sm:text-xs font-medium opacity-70 -mt-0.5">
          जनसंपर्क विभाग • लाइव स्पीच-टू-टेक्स्ट ट्रांसक्रिप्शन
        </p>
      </div>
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
  const [lang, setLang] = useState('en'); // 'en' में बटन 'हिन्दी' दिखेगा, दबाते ही 'hi' हो जाएगा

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
  const [isChecking, setIsChecking] = useState(false);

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

  const bgMain = darkMode ? 'bg-[#0F1117] text-[#F8F6F2]' : 'bg-[#F8F6F2] text-[#111111]';
  const bgSurface = darkMode ? 'bg-[#181B24] border-[#2A2F3D]' : 'bg-white border-[#D6D3CD]';
  const btnBlackPill = darkMode
    ? 'bg-[#F8F6F2] text-[#111111] hover:bg-white rounded-full shadow-sm'
    : 'bg-[#111111] text-white hover:bg-[#292929] rounded-full shadow-sm';
  const btnCrimsonPill = 'bg-[#8B1E1E] text-white hover:bg-[#7F1D1D] rounded-full shadow-sm';
  const btnSaffronPill = 'bg-[#EA580C] text-white hover:bg-[#C2410C] rounded-full shadow-sm';
  const btnOutlinePill = darkMode
    ? 'border-[#32384A] text-[#F8F6F2] hover:bg-[#222634] rounded-full'
    : 'border-[#D6D3CD] bg-white text-[#111111] hover:bg-[#F1EFEA] rounded-full';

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
      const ws = new WebSocket(`${wsProtocol}://${cleanHost}/ws/transcribe`);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsRecording(true);
        setStatusMsg(lang === 'hi' ? 'लाइव सुन रहा है (Sarvam AI)...' : 'Listening live...');
        mediaRecorder.start(1000);
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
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
        setStatusMsg(lang === 'hi' ? 'सर्वर कनेक्ट नहीं है (ऊपर API सर्वर बटन में लिंक डालें)' : 'Server not connected');
      };

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
          if (ws.readyState === WebSocket.OPEN) ws.send(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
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

  const startYoutubeTranscribe = async () => {
    if (!youtubeUrl.trim()) return;
    setIsRecording(true);
    setStatusMsg(lang === 'hi' ? 'YouTube वीडियो से लाइव आवाज़ निकाली जा रही है...' : 'Extracting YouTube audio...');
    try {
      const res = await fetch(`${backendUrl}/api/youtube-transcribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: youtubeUrl, terms: customTerms })
      });
      const data = await res.json();
      if (data.title) setTitle(data.title);
      if (data.transcript) {
        setSegments([{ id: Date.now(), time: '00:00', text: formatHindiText(data.transcript, customTerms) }]);
      }
      if (data.audio_url) setAudioUrl(`${backendUrl}${data.audio_url}`);
      setStatusMsg('');
    } catch {
      setStatusMsg(lang === 'hi' ? 'YouTube लिंक के लिए ऊपर API सर्वर बटन में अपना Python सर्वर जोड़ें।' : 'Connect backend server first.');
    } finally {
      setIsRecording(false);
    }
  };

  const handleCrossCheck = async (engine) => {
    setIsChecking(true);
    try {
      const fullText = segments.map((s) => s.text).join('\n');
      const res = await fetch(`${backendUrl}/api/cross-check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ engine, text: fullText })
      });
      const data = await res.json();
      alert(data.differences ? `अंतर वाले शब्द: ${data.differences.join(', ')}` : 'कोई बड़ा अंतर नहीं मिला!');
    } catch {
      alert(lang === 'hi' ? 'पहले ऊपर API सर्वर बटन में अपना Python बैकएंड लिंक जोड़ें।' : 'Connect backend server first.');
    } finally {
      setIsChecking(false);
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

  // ================= 1. लॉगिन स्क्रीन (अंग्रेज़ी और हिन्दी दोनों भाषाओं में बदलता है) =================
  if (!isLoggedIn) {
    return (
      <div className={`min-h-screen transition-colors duration-300 flex flex-col justify-between py-6 sm:py-10 ${bgMain}`}>
        {/* ऊपर दाईं तरफ़ Dark/Light और हिन्दी/English बटन */}
        <div className="w-full px-6 sm:px-14 flex justify-end items-center gap-6 text-sm font-medium">
          <button onClick={() => setDarkMode(!darkMode)} className="hover:opacity-70 transition">
            {lang === 'hi' ? (darkMode ? 'लाइट' : 'डार्क') : (darkMode ? 'Light' : 'Dark')}
          </button>
          <button onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')} className="hover:opacity-70 transition">
            {lang === 'hi' ? 'English' : 'हिन्दी'}
          </button>
        </div>

        {/* बीच में पूरा चौड़ा लोगो + एनिमेटेड वेव और नीचे Username / Password */}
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
                  className={`w-full px-3.5 py-2.5 rounded-md border text-base outline-none focus:ring-2 focus:ring-[#7F1D1D] ${bgSurface}`}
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
                  className={`w-full px-3.5 py-2.5 rounded-md border text-base outline-none focus:ring-2 focus:ring-[#7F1D1D] ${bgSurface}`}
                  required
                />
              </div>

              {loginError && <p className="text-red-600 text-sm font-medium">{loginError}</p>}

              <button
                type="submit"
                className="w-full py-2.5 rounded-md bg-[#7F1D1D] hover:bg-[#681616] text-white font-semibold text-base transition shadow-sm"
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

  // ================= 2. मुख्य एडिटर डैशबोर्ड =================
  let runningWordCounter = 0;

  return (
    <div className={`min-h-screen pb-28 transition-colors duration-300 ${bgMain}`}>
      <div className="no-print h-1 w-full bg-gradient-to-r from-[#7F1D1D] via-[#EA580C] to-[#111111]" />

      <header className="no-print max-w-6xl mx-auto px-4 sm:px-8 pt-5 pb-4 flex flex-wrap items-center justify-between gap-4">
        <KhadiPaiLogo large={false} dark={darkMode} />

        <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-medium">
          <button onClick={() => setShowTermsModal(true)} className={`px-3.5 py-1.5 border transition ${btnOutlinePill}`}>
            {lang === 'hi' ? 'नाम और शब्द' : 'Names & Terms'}
          </button>
          <button onClick={() => setShowSettingsModal(true)} className={`px-3.5 py-1.5 border flex items-center gap-1.5 transition ${btnOutlinePill}`}>
            <Settings className="w-3.5 h-3.5 text-[#EA580C]" /> {lang === 'hi' ? 'API सर्वर' : 'API Server'}
          </button>
          <button onClick={() => setDarkMode(!darkMode)} className={`px-3.5 py-1.5 border transition ${btnOutlinePill}`}>
            {lang === 'hi' ? (darkMode ? 'लाइट' : 'डार्क') : (darkMode ? 'Light' : 'Dark')}
          </button>
          <button onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')} className={`px-3.5 py-1.5 border transition ${btnOutlinePill}`}>
            {lang === 'hi' ? 'English' : 'हिन्दी'}
          </button>
          <button
            onClick={() => { setIsLoggedIn(false); localStorage.removeItem('kp_auth'); }}
            className={`px-3.5 py-1.5 border transition opacity-80 hover:opacity-100 ${btnOutlinePill}`}
          >
            {lang === 'hi' ? 'साइन आउट' : 'Sign out'}
          </button>
        </div>
      </header>

      <div className="no-print max-w-6xl mx-auto px-4 sm:px-8 mb-6">
        <div className={`p-3 rounded-2xl border shadow-sm flex flex-wrap items-center gap-3 ${bgSurface}`}>
          {!isRecording ? (
            <>
              <button onClick={() => startCapture('tab')} className={`px-4 py-2 text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${btnCrimsonPill}`}>
                <Radio className="w-4 h-4" />
                {lang === 'hi' ? 'टैब ऑडियो (लाइव)' : 'Capture Tab Audio'}
              </button>
              <button onClick={() => startCapture('mic')} className={`px-4 py-2 border text-xs sm:text-sm font-medium flex items-center gap-2 transition ${btnOutlinePill}`}>
                <Mic className="w-4 h-4 text-[#7F1D1D]" />
                {lang === 'hi' ? 'माइक रिकॉर्ड' : 'Mic Record'}
              </button>
              <div className="flex-1 min-w-[220px] flex items-center gap-2">
                <div className="relative flex-1">
                  <LinkIcon className="w-4 h-4 absolute left-3.5 top-2.5 opacity-45" />
                  <input
                    type="text"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder={lang === 'hi' ? 'https://www.youtube.com/watch?v=... (लाइव या वीडियो लिंक पेस्ट करें)' : 'Paste YouTube live/video URL...'}
                    className={`w-full pl-10 pr-4 py-2 rounded-full border text-sm outline-none focus:ring-2 focus:ring-[#EA580C] ${bgMain}`}
                  />
                </div>
                <button onClick={startYoutubeTranscribe} className={`px-5 py-2 text-xs sm:text-sm font-semibold transition ${btnSaffronPill}`}>
                  {lang === 'hi' ? 'चलाएँ' : 'Transcribe'}
                </button>
              </div>
            </>
          ) : (
            <div className="w-full flex items-center justify-between px-2">
              <div className="flex items-center gap-2.5 font-semibold text-sm text-[#8B1E1E]">
                <span className="w-3 h-3 rounded-full bg-[#EA580C] animate-ping" />
                <span>{statusMsg}</span>
              </div>
              <button onClick={stopCapture} className="px-5 py-1.5 rounded-full bg-red-600 text-white text-sm font-semibold shadow">
                {lang === 'hi' ? 'रोकें (Stop)' : 'Stop'}
              </button>
            </div>
          )}
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className={`lg:col-span-8 p-6 sm:p-8 rounded-2xl border shadow-sm ${bgSurface}`}>
          <textarea
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            rows={2}
            className="w-full bg-transparent text-2xl sm:text-3xl font-extrabold leading-snug resize-none outline-none border-b border-current/15 pb-3"
          />

          <div className="flex flex-wrap items-center gap-3 py-3.5 text-xs sm:text-sm border-b border-current/10">
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border ${bgMain}`}>
              <span className="font-bold text-[#7F1D1D]">{lang === 'hi' ? 'वक्ता:' : 'Speaker:'}</span>
              <input
                type="text"
                value={speaker}
                onChange={(e) => setSpeaker(e.target.value)}
                placeholder="माननीय सदस्य"
                className="bg-transparent outline-none w-28"
              />
            </div>
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border ${bgMain}`}>
              <span className="font-bold text-[#7F1D1D]">{lang === 'hi' ? 'स्थान:' : 'Place:'}</span>
              <input
                type="text"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                placeholder="भोपाल / नई दिल्ली"
                className="bg-transparent outline-none w-28"
              />
            </div>
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border ${bgMain}`}>
              <span className="font-bold text-[#7F1D1D]">{lang === 'hi' ? 'दिनांक:' : 'Date:'}</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="bg-transparent outline-none"
              />
            </div>
            <button
              onClick={() => setIsEditingText(!isEditingText)}
              className={`no-print ml-auto text-xs px-3.5 py-1.5 border font-semibold transition ${btnOutlinePill}`}
            >
              {isEditingText ? (lang === 'hi' ? 'वेव मोड देखें' : 'Wave Mode') : (lang === 'hi' ? 'टेक्स्ट सुधारें' : 'Edit Text')}
            </button>
          </div>

          <div className="mt-6 space-y-6">
            {segments.map((seg, index) => {
              const words = seg.text.trim().split(/\s+/);
              return (
                <div key={seg.id} className="flex items-start gap-4">
                  <span className="text-xs font-mono font-semibold opacity-50 pt-2 select-none">[{seg.time}]</span>
                  {isEditingText ? (
                    <textarea
                      value={seg.text}
                      onChange={(e) => {
                        const updated = [...segments];
                        updated[index].text = e.target.value;
                        setSegments(updated);
                      }}
                      rows={Math.max(4, Math.ceil(seg.text.length / 65))}
                      className="w-full bg-transparent text-lg sm:text-xl leading-relaxed outline-none resize-none border rounded-xl p-3 border-current/20"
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
                            className={`relative inline-block mr-1.5 px-1.5 rounded-md cursor-pointer transition-all duration-150 ${
                              isActive
                                ? 'bg-[#FDBA74]/50 text-[#7F1D1D] dark:bg-[#EA580C]/30 dark:text-[#FDBA74] font-bold scale-105 shadow-sm'
                                : 'hover:bg-current/5'
                            }`}
                          >
                            {isActive && (
                              <svg
                                viewBox="0 0 40 10"
                                className="w-full h-2.5 absolute -top-2.5 left-0 animate-pulse"
                                fill="none"
                              >
                                <path
                                  d="M0 5 L6 5 L10 1 L15 9 L20 2 L25 8 L30 3 L34 5 L40 5"
                                  stroke="#EA580C"
                                  strokeWidth="2.2"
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

        <aside className="no-print lg:col-span-4 space-y-6">
          <div className={`p-6 rounded-2xl border shadow-sm space-y-4 ${bgSurface}`}>
            <h3 className="text-sm font-extrabold tracking-wide">{lang === 'hi' ? 'निर्यात एवं जांच (Export)' : 'Export & Tools'}</h3>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => window.print()} className={`py-2.5 font-semibold text-sm flex items-center justify-center gap-1.5 transition ${btnBlackPill}`}>
                <Download className="w-4 h-4" /> PDF
              </button>
              <button onClick={handleDownloadTxt} className={`py-2.5 font-semibold text-sm flex items-center justify-center gap-1.5 transition ${btnBlackPill}`}>
                <Download className="w-4 h-4" /> TXT
              </button>
            </div>
            <button onClick={handleCopyText} className={`w-full py-2.5 font-semibold text-sm flex items-center justify-center gap-2 transition ${btnBlackPill}`}>
              {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
              {copied ? (lang === 'hi' ? 'कॉपी हो गया!' : 'Copied!') : (lang === 'hi' ? 'टेक्स्ट कॉपी करें' : 'Copy Text')}
            </button>
            <label className="flex items-center gap-2 text-xs sm:text-sm cursor-pointer pt-1 select-none opacity-85">
              <input
                type="checkbox"
                checked={includeTimes}
                onChange={(e) => setIncludeTimes(e.target.checked)}
                className="w-4 h-4 accent-[#7F1D1D] rounded"
              />
              <span>{lang === 'hi' ? 'समय (Timestamp) शामिल करें' : 'Include times'}</span>
            </label>
          </div>

          <div className={`p-6 rounded-2xl border shadow-sm space-y-3.5 ${bgSurface}`}>
            <h3 className="text-sm font-extrabold tracking-wide">{lang === 'hi' ? 'क्रॉस-चेक (शब्द जांच)' : 'Check the words'}</h3>
            <p className="text-xs opacity-70 leading-relaxed">
              {lang === 'hi'
                ? 'एक दूसरा इंजन उसी रिकॉर्डिंग को सुनता है और दोनों में अंतर वाले शब्दों को चिह्नित करता है।'
                : 'A second engine listens to the same recording and marks every place where the two disagree.'}
            </p>
            <button onClick={() => handleCrossCheck('elevenlabs')} disabled={isChecking} className={`w-full py-2.5 px-4 border text-sm font-semibold flex items-center justify-center gap-2 transition ${btnOutlinePill}`}>
              <ShieldCheck className="w-4 h-4 text-[#7F1D1D]" /> Cross-check with ElevenLabs
            </button>
            <button onClick={() => handleCrossCheck('deepgram')} disabled={isChecking} className={`w-full py-2.5 px-4 border text-sm font-semibold flex items-center justify-center gap-2 transition ${btnOutlinePill}`}>
              <ShieldCheck className="w-4 h-4 text-[#EA580C]" /> Cross-check with Deepgram
            </button>
          </div>

          <div className="px-2 space-y-2.5 text-xs sm:text-sm">
            <button
              onClick={() => setSegments(segments.map((s) => ({ ...s, text: formatHindiText(s.text, customTerms) })))}
              className="block font-medium underline hover:text-[#7F1D1D] text-left"
            >
              {lang === 'hi' ? 'Sarvam से दोबारा लिखें' : 'Transcribe again with Sarvam'}
            </button>
            <button onClick={() => handleCrossCheck('elevenlabs')} className="block font-medium underline hover:text-[#7F1D1D] text-left">
              {lang === 'hi' ? 'ElevenLabs से दोबारा लिखें' : 'Transcribe again with ElevenLabs'}
            </button>
            <button
              onClick={() => {
                if (window.confirm(lang === 'hi' ? 'क्या आप यह ट्रांसक्रिप्ट मिटाना चाहते हैं?' : 'Delete this transcript?')) {
                  setSegments([{ id: Date.now(), time: '00:00', text: '' }]);
                }
              }}
              className="block underline text-red-700 hover:opacity-75 text-left pt-1"
            >
              {lang === 'hi' ? 'यह ट्रांसक्रिप्ट मिटाएँ' : 'Delete this transcript'}
            </button>
          </div>
        </aside>
      </main>

      <footer className={`no-print fixed bottom-0 left-0 right-0 border-t px-4 sm:px-8 py-3 z-40 shadow-lg ${bgSurface}`}>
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
            className={`w-11 h-11 flex items-center justify-center flex-shrink-0 transition ${btnCrimsonPill}`}
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <span className="text-xs font-mono font-bold opacity-80 w-10">{formatSeconds(currentTime)}</span>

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
                  className={`w-[2.5px] rounded-full transition-colors ${
                    isPlayed ? 'bg-[#7F1D1D] dark:bg-[#EA580C]' : 'bg-[#EA580C]/35'
                  }`}
                />
              );
            })}
          </div>

          <span className="text-xs font-mono font-bold opacity-80 w-10 text-right">{formatSeconds(duration)}</span>

          <button onClick={cycleSpeed} className={`text-xs font-bold px-3 py-1 border ${btnOutlinePill}`}>
            {playbackSpeed}×
          </button>
        </div>
      </footer>

      {showTermsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className={`max-w-md w-full rounded-2xl p-6 border shadow-xl ${bgSurface}`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg text-[#7F1D1D]">Names and terms (शब्द सुधार)</h3>
              <button onClick={() => setShowTermsModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                placeholder="गलत शब्द"
                value={newWrong}
                onChange={(e) => setNewWrong(e.target.value)}
                className={`w-1/2 px-3.5 py-2 rounded-full border text-sm ${bgMain}`}
              />
              <input
                type="text"
                placeholder="सही हिंदी शब्द"
                value={newRight}
                onChange={(e) => setNewRight(e.target.value)}
                className={`w-1/2 px-3.5 py-2 rounded-full border text-sm ${bgMain}`}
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
                className={`px-3.5 ${btnCrimsonPill}`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-52 overflow-y-auto space-y-2">
              {customTerms.map((t, idx) => (
                <div key={idx} className={`flex justify-between items-center px-4 py-2 rounded-full border text-sm ${bgMain}`}>
                  <span>{t.wrong} → <strong>{t.right}</strong></span>
                  <button
                    onClick={() => {
                      const updated = customTerms.filter((_, i) => i !== idx);
                      setCustomTerms(updated);
                      localStorage.setItem('kp_terms', JSON.stringify(updated));
                    }}
                    className="text-red-600"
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
          <div className={`max-w-md w-full rounded-2xl p-6 border shadow-xl ${bgSurface}`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg text-[#7F1D1D]">API Engine Server URL</h3>
              <button onClick={() => setShowSettingsModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs opacity-75 mb-3">
              अपने Render.com या लोकल Python सर्वर का लिंक डालें ताकि Sarvam, ElevenLabs और Deepgram APIs चलें।
            </p>
            <input
              type="text"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              className={`w-full px-4 py-2.5 rounded-full border text-sm mb-4 ${bgMain}`}
            />
            <button
              onClick={() => { localStorage.setItem('kp_backend', backendUrl); setShowSettingsModal(false); }}
              className={`w-full py-2.5 font-semibold text-sm ${btnBlackPill}`}
            >
              Save Server URL
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
