import React, { useState, useRef, useEffect } from 'react';
import {
  Play, Pause, Check, Copy, Trash2, Mic, Monitor,
  Link as LinkIcon, X, Plus, Settings, Volume2
} from 'lucide-react';
import LoginScreen from './LoginScreen.jsx';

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
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('Khadi-pai');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [lang, setLang] = useState('en');

  const [backendUrl, setBackendUrl] = useState(() => localStorage.getItem('kp_backend') || 'https://khadi-pai-backend.onrender.com');
  const [selectedEngine, setSelectedEngine] = useState('sarvam');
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

  const [title, setTitle] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [place, setPlace] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [includeTimes, setIncludeTimes] = useState(false);
  const [copied, setCopied] = useState(false);

  // डमी टेक्स्ट हटा दिया गया है — साफ़ कैनवास से शुरुआत होगी
  const [segments, setSegments] = useState([]);

  const [isRecording, setIsRecording] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(33);
  const [audioUrl, setAudioUrl] = useState(null);
  const [autoPlayLiveAudio, setAutoPlayLiveAudio] = useState(true);

  const audioRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const wsRef = useRef(null);
  const streamRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const abortControllerRef = useRef(null);
  const audioQueueRef = useRef([]);
  const isPlayingQueueRef = useRef(false);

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

  // हूबहू 'जनसम्पर्क@2027' वाले रंग और UI स्टाइल्स
  const bgMain = darkMode ? 'bg-[#111112] text-[#F4F4F2]' : 'bg-white text-[#1C1C1C]';
  const bgInput = darkMode ? 'bg-[#1B1B1D] border-[#333336] text-[#F4F4F2]' : 'bg-[#FFF8F5] border-[#F0DCD5] text-[#1C1C1C]';
  const btnPrimary = darkMode ? 'bg-[#FC4A00] text-white hover:bg-[#FA7B39]' : 'bg-[#990014] text-white hover:bg-[#7A0010]';
  const btnOutline = darkMode ? 'border-[#444448] text-[#F4F4F2] hover:bg-[#252528]' : 'border-[#990014]/40 text-[#990014] hover:bg-[#FFF1EA]';

  const handleLogin = (e) => {
    e.preventDefault();
    if (username.trim() === 'Khadi-pai' && password === 'Jansampark@2026') {
      setIsLoggedIn(true);
      setLoginError('');
      setPassword('');
    } else {
      setLoginError(lang === 'hi' ? 'गलत यूज़रनेम या पासवर्ड!' : 'Invalid Username or Password!');
    }
  };

  const formatSeconds = (sec) => {
    const mins = Math.floor(sec / 60).toString().padStart(2, '0');
    const secs = Math.floor(sec % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  // लाइव ऑडियो चंक्स को बिना रुके एक के बाद एक बजाना
  const playNextInQueue = () => {
    if (!autoPlayLiveAudio || isPlayingQueueRef.current || audioQueueRef.current.length === 0) return;
    const nextUrl = audioQueueRef.current.shift();
    isPlayingQueueRef.current = true;
    setAudioUrl(nextUrl);
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.playbackRate = playbackSpeed;
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {
          isPlayingQueueRef.current = false;
          playNextInQueue();
        });
      }
    }, 50);
  };

  // सीधे YouTube लिंक से रियल-टाइम स्ट्रीमिंग
  const startYoutubeTranscribe = async (overrideEngine) => {
    const activeEngine = typeof overrideEngine === 'string' ? overrideEngine : selectedEngine;
    if (!youtubeUrl.trim()) {
      alert(lang === 'hi' ? 'कृपया पहले ऊपर YouTube लिंक पेस्ट करें!' : 'Please paste a YouTube URL first!');
      return;
    }

    stopCapture();
    setSegments([]);
    setIsRecording(true);
    setStatusMsg(lang === 'hi' ? `YouTube लाइव स्ट्रीम (${activeEngine.toUpperCase()}) जुड़ रहा है...` : `Connecting YouTube stream (${activeEngine})...`);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const cleanBackend = backendUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanBackend}/api/youtube-stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: youtubeUrl.trim(), engine: activeEngine, terms: customTerms }),
        signal: controller.signal
      });

      if (!res.ok) {
        throw new Error(`Server error: ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const part of parts) {
          if (part.startsWith('data: ')) {
            const payload = JSON.parse(part.slice(6));
            if (payload.error) {
              alert(payload.error);
              setStatusMsg('');
              setIsRecording(false);
              return;
            }
            if (payload.title) {
              setTitle(payload.title);
            }
            if (payload.status) {
              setStatusMsg(lang === 'hi' ? `लाइव चल रहा है (${activeEngine.toUpperCase()})...` : payload.status);
            }
            if (payload.text) {
              const cleaned = formatHindiText(payload.text, customTerms);
              setSegments((prev) => [
                ...prev,
                { id: Date.now() + Math.random(), time: payload.time || formatSeconds(prev.length * 4), text: cleaned }
              ]);
              setDuration((prev) => Math.max(prev, (payload.chunk_index + 1) * 4));
            }
            if (payload.audio_chunk_url) {
              audioQueueRef.current.push(`${cleanBackend}${payload.audio_chunk_url}`);
              playNextInQueue();
            }
            if (payload.done) {
              setIsRecording(false);
              setStatusMsg('');
            }
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        alert(lang === 'hi'
          ? 'सर्वर से संपर्क नहीं हो पाया। कृपया ऊपर Server बटन में https://khadi-pai-backend.onrender.com जाँचें (पहली बार सर्वर जागने में 30 सेकंड लग सकते हैं)।'
          : 'Could not connect to backend server.');
      }
    } finally {
      setIsRecording(false);
      setStatusMsg('');
    }
  };

  // माइक या टैब से लाइव ऑडियो कैप्चर
  const startCapture = async (mode, overrideEngine) => {
    const activeEngine = typeof overrideEngine === 'string' ? overrideEngine : selectedEngine;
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

      const cleanBackend = backendUrl.replace(/\/+$/, '');
      const wsProtocol = cleanBackend.startsWith('https') ? 'wss' : 'ws';
      const cleanHost = cleanBackend.replace(/^https?:\/\//, '');
      const ws = new WebSocket(`${wsProtocol}://${cleanHost}/ws/transcribe?engine=${activeEngine}`);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsRecording(true);
        setStatusMsg(lang === 'hi' ? `लाइव सुन रहा है (${activeEngine.toUpperCase()})...` : `Listening live (${activeEngine})...`);
        mediaRecorder.start(2500);
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.transcript) {
          const cleanText = formatHindiText(data.transcript, customTerms);
          setSegments((prev) => [
            ...prev,
            { id: Date.now() + Math.random(), time: formatSeconds(prev.length * 3), text: cleanText }
          ]);
        }
      };

      ws.onerror = () => {
        setStatusMsg(lang === 'hi' ? 'सर्वर कनेक्ट नहीं है (ऊपर Server बटन जाँचें)' : 'Server not connected');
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
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') mediaRecorderRef.current.stop();
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    if (wsRef.current) wsRef.current.close();
    audioQueueRef.current = [];
    isPlayingQueueRef.current = false;
    setIsRecording(false);
    setStatusMsg('');
  };

  const handleEngineSwitchAndRun = (engineName) => {
    setSelectedEngine(engineName);
    if (youtubeUrl.trim()) {
      startYoutubeTranscribe(engineName);
    } else {
      setSegments((prev) => prev.map((s) => ({ ...s, text: formatHindiText(s.text, customTerms) })));
    }
  };

  const getExportContent = () => {
    const header = `${title || 'Khadi-पाई ट्रांसक्रिप्ट'}\n${speaker ? `Speaker: ${speaker} | ` : ''}${place ? `Place: ${place} | ` : ''}Date: ${date}\n${'-'.repeat(50)}\n\n`;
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

  const handleDownloadWord = () => {
    const bodyHtml = segments
      .map((s) => `<p style="font-size:14pt; line-height:1.6;">${includeTimes ? `<b>[${s.time}]</b> ` : ''}${s.text}</p>`)
      .join('');
    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${title || 'Khadi-Pai'}</title></head>
      <body style="font-family: 'Mangal', 'Noto Sans Devanagari', sans-serif;">
        <h2>${title || 'Khadi-पाई ट्रांसक्रिप्ट'}</h2>
        <p>${speaker ? `<b>वक्ता:</b> ${speaker} &nbsp;|&nbsp; ` : ''}${place ? `<b>स्थान:</b> ${place} &nbsp;|&nbsp; ` : ''}<b>दिनांक:</b> ${date}</p>
        <hr/>
        ${bodyHtml}
      </body>
      </html>
    `;
    const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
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

  const allWordsCount = segments.reduce((acc, seg) => acc + (seg.text ? seg.text.trim().split(/\s+/).length : 0), 0);
  const activeGlobalWordIndex = (isPlaying || isRecording) && allWordsCount > 0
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

  if (!isLoggedIn) {
    return <LoginScreen {...{ darkMode, setDarkMode, lang, setLang, username, setUsername,
      password, setPassword, loginError }} onSubmit={handleLogin} />;
  }

  let runningWordCounter = 0;

  return (
    <div className={`min-h-screen pb-28 transition-colors duration-300 ${bgMain}`} style={{ fontFamily: "'Figtree', 'Mukta', sans-serif" }}>
      {waveAnimationStyle}

      <header className="no-print bg-gradient-to-r from-[#991009] to-[#FA7B39] text-white mb-6">
        <div className="max-w-6xl mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <span className="text-3xl" style={{ fontFamily: "'Yatra One', cursive" }}>जनसम्पर्क@2027</span>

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
            <button onClick={() => setIsLoggedIn(false)} className="hover:underline">
              {lang === 'hi' ? 'साइन आउट' : 'Sign out'}
            </button>
          </nav>
        </div>
      </header>

      {/* लाइव रिकॉर्डिंग और YouTube बार */}
      <div className="no-print max-w-6xl mx-auto px-6 mb-6">
        <div className={`p-3 rounded-lg border flex flex-wrap items-center gap-3 ${bgInput}`}>
          {!isRecording ? (
            <>
              <button onClick={() => startCapture('tab')} className={`px-3.5 py-2 rounded text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${btnPrimary}`}>
                <Monitor className="w-4 h-4" />
                {lang === 'hi' ? 'टैब ऑडियो (लाइव)' : 'Capture Tab Audio'}
              </button>
              <button onClick={() => startCapture('mic')} className={`px-3.5 py-2 rounded border text-xs sm:text-sm font-medium flex items-center gap-2 transition ${btnOutline}`}>
                <Mic className="w-4 h-4" />
                {lang === 'hi' ? 'माइक रिकॉर्ड' : 'Mic Record'}
              </button>
              <div className="flex-1 min-w-[220px] flex items-center gap-2">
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
                <button onClick={() => startYoutubeTranscribe()} className={`px-4 py-1.5 rounded text-xs sm:text-sm font-semibold transition ${btnPrimary}`}>
                  {lang === 'hi' ? 'चलाएँ' : 'Transcribe'}
                </button>
              </div>
              <button
                onClick={() => setAutoPlayLiveAudio(!autoPlayLiveAudio)}
                title="लाइव ऑडियो आवाज़ चालू/बंद"
                className={`px-2.5 py-1.5 rounded border text-xs flex items-center gap-1 ${autoPlayLiveAudio ? btnPrimary : btnOutline}`}
              >
                <Volume2 className="w-4 h-4" />
                {autoPlayLiveAudio ? 'Audio ON' : 'Audio OFF'}
              </button>
            </>
          ) : (
            <div className="w-full flex items-center justify-between px-2">
              <div className="flex items-center gap-2.5 font-semibold text-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
                <span>{statusMsg}</span>
              </div>
              <button onClick={stopCapture} className="px-4 py-1.5 rounded bg-red-600 text-white text-sm font-semibold">
                {lang === 'hi' ? 'रोकें (Stop)' : 'Stop'}
              </button>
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
            placeholder={lang === 'hi' ? 'यहाँ शीर्षक लिखें या YouTube लिंक चलाएँ...' : 'Enter title or start YouTube stream...'}
            rows={2}
            className={`w-full bg-transparent text-2xl sm:text-4xl font-bold leading-snug resize-none outline-none border-b border-current/25 pb-4 ${darkMode ? 'text-[#FA7B39]' : 'text-[#990014]'}`}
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

          {segments.length === 0 ? (
            <div className="py-16 text-center opacity-50 text-base">
              {lang === 'hi'
                ? 'ऊपर YouTube लिंक पेस्ट करके "चलाएँ" दबाएँ या माइक/टैब से लाइव बोलना शुरू करें — यहाँ रियल-टाइम में हिंदी टाइप होती दिखेगी।'
                : 'Paste a YouTube URL above and click Transcribe, or start live audio capture to see real-time text here.'}
            </div>
          ) : (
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
                        rows={Math.max(3, Math.ceil(seg.text.length / 65))}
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
                                    ? 'bg-[#F4F4F2] text-[#990014] font-bold scale-105'
                                    : 'bg-[#990014] text-[#F4F4F2] font-bold scale-105'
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
                                    stroke={darkMode ? '#F4F4F2' : '#990014'}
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
          )}
        </div>

        <aside className="no-print lg:col-span-4 space-y-8">
          {/* Export सेक्शन: PDF, WORD, TXT */}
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

          {/* इंजन चुनने के सीधे बटन */}
          <div className="space-y-2.5 pt-4 border-t border-current/15 text-sm">
            <h3 className="text-sm font-bold mb-2">Transcribe with Engine</h3>
            <button
              onClick={() => handleEngineSwitchAndRun('sarvam')}
              className={`w-full py-2.5 px-3 rounded border font-medium text-left transition ${
                selectedEngine === 'sarvam' ? btnPrimary : btnOutline
              }`}
            >
              Transcribe with Sarvam
            </button>
            <button
              onClick={() => handleEngineSwitchAndRun('elevenlabs')}
              className={`w-full py-2.5 px-3 rounded border font-medium text-left transition ${
                selectedEngine === 'elevenlabs' ? btnPrimary : btnOutline
              }`}
            >
              Transcribe with ElevenLabs
            </button>
            <button
              onClick={() => handleEngineSwitchAndRun('deepgram')}
              className={`w-full py-2.5 px-3 rounded border font-medium text-left transition ${
                selectedEngine === 'deepgram' ? btnPrimary : btnOutline
              }`}
            >
              Transcribe with Deepgram
            </button>

            <button
              onClick={() => {
                if (window.confirm(lang === 'hi' ? 'क्या आप यह ट्रांसक्रिप्ट मिटाना चाहते हैं?' : 'Delete this transcript?')) {
                  setSegments([]);
                  setTitle('');
                }
              }}
              className="block underline hover:opacity-75 text-left pt-3 opacity-80"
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
            onEnded={() => {
              setIsPlaying(false);
              isPlayingQueueRef.current = false;
              playNextInQueue();
            }}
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
                      ? darkMode ? 'bg-[#F4F4F2]' : 'bg-[#990014]'
                      : darkMode ? 'bg-white/20' : 'bg-[#990014]/25'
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
              अपने Render.com या लोकल Python सर्वर का लिंक डालें ताकि Sarvam, ElevenLabs और Deepgram APIs चलें।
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
