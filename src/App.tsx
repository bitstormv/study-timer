/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Settings as SettingsIcon, X, Maximize, Minimize } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Mode = 'focus' | 'break';

export default function App() {
  const [mode, setMode] = useState<Mode>('focus');
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Audio ref for the notification
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Better bell sound from a modern public CDN
    audioRef.current = new Audio('https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg');
    
    // Listen for fullscreen changes
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((time) => time - 1);
      }, 1000);
    } else if (isActive && timeLeft === 0) {
      playNotification();
      // Automatically switch to the next mode and auto-start it
      if (mode === 'focus') {
        switchMode('break', true);
      } else {
        switchMode('focus', true);
      }
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, timeLeft, mode]);

  const playNotification = () => {
    if (audioRef.current) {
      audioRef.current.play().catch(e => console.error("Audio playback error:", e));
    }
    
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Timer Complete!', {
        body: `Time for your ${mode === 'focus' ? 'break' : 'focus session'}!`,
      });
    }
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  const toggleTimer = () => {
    if (!isActive) {
      requestNotificationPermission();
    }
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(mode === 'focus' ? focusMinutes * 60 : breakMinutes * 60);
  };

  const switchMode = (newMode: Mode, autoStart = false) => {
    setMode(newMode);
    setIsActive(autoStart);
    setTimeLeft(newMode === 'focus' ? focusMinutes * 60 : breakMinutes * 60);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const saveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSettings(false);
    resetTimer(); // Apply new settings immediately by resetting
  };

  // Calculations for the SVG progress ring
  const totalSeconds = mode === 'focus' ? focusMinutes * 60 : breakMinutes * 60;
  // Progress approaches 0 as time approaches 0
  const progress = timeLeft / totalSeconds;
  
  const circleRadius = 120;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circleCircumference - progress * circleCircumference;

  // Formatting "MM:SS"
  const m = Math.floor(timeLeft / 60);
  const s = timeLeft % 60;
  const formattedTime = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

  const isActiveFocus = mode === 'focus';

  return (
    <main 
      className="min-h-screen p-4 md:p-8 overflow-y-auto overflow-x-hidden transition-colors duration-1000 ease-in-out font-sans text-white bg-[#121212] bg-fixed"
      style={{
        backgroundAttachment: 'fixed',
        backgroundImage: isActiveFocus 
          ? 'radial-gradient(circle at 20% 20%, #4a1e1e 0%, transparent 40%), radial-gradient(circle at 80% 80%, #1e3a3a 0%, transparent 40%), radial-gradient(circle at 50% 50%, #2c2c2c 0%, #121212 100%)'
          : 'radial-gradient(circle at 20% 20%, #1e3a3a 0%, transparent 40%), radial-gradient(circle at 80% 80%, #4a1e1e 0%, transparent 40%), radial-gradient(circle at 50% 50%, #2c2c2c 0%, #121212 100%)'
      }}
    >
      <div className="w-full min-h-[85vh] flex items-center justify-center mb-12">
        <motion.div
          layout
          className="relative w-full max-w-[420px] mx-auto rounded-[40px] bg-white/15 backdrop-blur-[25px] border border-white/30 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] overflow-hidden text-center"
        >
          <div className="p-[40px] flex flex-col items-center">
          
          {/* Header */}
          <div className="w-full flex justify-between items-center mb-8">
            <h1 className="text-white text-xl font-medium tracking-wide drop-shadow-sm flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full shadow-[0_0_10px] ${isActiveFocus ? 'bg-[#ff6b6b] shadow-[#ff6b6b]' : 'bg-[#4ecdc4] shadow-[#4ecdc4]'}`}></span>
              Timer
            </h1>
            <div className="flex items-center gap-2">
              <button 
                onClick={toggleFullscreen}
                className="h-[44px] px-3 flex items-center justify-center rounded-[14px] bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
                aria-label="Toggle Fullscreen"
              >
                {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
              </button>
              <button 
                onClick={() => setShowSettings(!showSettings)}
                className="h-[44px] px-3 flex items-center justify-center rounded-[14px] bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
                aria-label="Settings"
              >
                {showSettings ? <X size={20} /> : <SettingsIcon size={20} />}
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {showSettings ? (
              <motion.div 
                key="settings"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="w-full flex flex-col items-center"
              >
                <form onSubmit={saveSettings} className="w-full space-y-6 pb-4">
                  <div className="space-y-4">
                    <div className="flex flex-col">
                      <label className="text-white/90 text-sm mb-1.5 font-medium drop-shadow-sm">Focus duration (min)</label>
                      <input 
                        type="number" 
                        min="1" 
                        max="120"
                        value={focusMinutes}
                        onChange={(e) => setFocusMinutes(parseInt(e.target.value) || 1)}
                        className="w-full bg-white/20 border justify-center border-white/30 rounded-xl px-4 py-3 min-h-[44px] text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-white/90 text-sm mb-1.5 font-medium drop-shadow-sm">Break duration (min)</label>
                      <input 
                        type="number" 
                        min="1" 
                        max="60"
                        value={breakMinutes}
                        onChange={(e) => setBreakMinutes(parseInt(e.target.value) || 1)}
                        className="w-full bg-white/20 border border-white/30 rounded-xl px-4 py-3 min-h-[44px] text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
                      />
                    </div>
                  </div>
                  <button 
                    type="submit"
                    className="w-full h-[56px] bg-white text-[#121212] font-semibold text-lg rounded-[18px] transition-opacity hover:opacity-90 active:scale-95 shadow-xl focus:outline-none focus:ring-4 focus:ring-white/50 mt-4"
                  >
                    Save & Apply
                  </button>
                </form>
              </motion.div>
            ) : (
              <motion.div 
                key="timer"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full flex flex-col items-center"
              >
                {/* Mode Selector */}
                <div className="flex w-full bg-black/20 p-1 rounded-[20px] mb-[30px]">
                  <button
                    onClick={() => switchMode('focus')}
                    className={`flex-1 py-2.5 rounded-[16px] font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-white/50 ${
                      isActiveFocus ? 'bg-white text-[#121212]' : 'text-white/60 hover:text-white/80 bg-transparent'
                    }`}
                  >
                    Focus
                  </button>
                  <button
                    onClick={() => switchMode('break')}
                    className={`flex-1 py-2.5 rounded-[16px] font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-white/50 ${
                      !isActiveFocus ? 'bg-white text-[#121212]' : 'text-white/60 hover:text-white/80 bg-transparent'
                    }`}
                  >
                    Break
                  </button>
                </div>

                {/* Circular Timer Visual */}
                <div className="relative w-[260px] h-[260px] mx-auto mb-[30px] flex items-center justify-center drop-shadow-lg">
                  {/* Background Circle */}
                  <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                    <circle
                      cx="130"
                      cy="130"
                      r="120"
                      stroke="rgba(255, 255, 255, 0.1)"
                      strokeWidth="8"
                      fill="transparent"
                    />
                    {/* Progress Circle */}
                    <circle
                      cx="130"
                      cy="130"
                      r="120"
                      stroke={isActiveFocus ? '#ff6b6b' : '#4ecdc4'}
                      className="transition-all duration-1000 ease-linear"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray={circleCircumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  
                  {/* Time Text Overlay */}
                  <div className="absolute flex flex-col items-center justify-center">
                    <div className="text-[64px] font-[200] tracking-[-2px] leading-none text-white tabular-nums drop-shadow-sm">
                      {formattedTime}
                    </div>
                    <div className="text-[12px] uppercase tracking-[2px] opacity-60 mt-1">Remaining</div>
                  </div>
                </div>

                {/* Controls */}
                <div className="grid grid-cols-[1fr_2fr] gap-4 w-full">
                  <button
                    onClick={resetTimer}
                    className="h-[56px] rounded-[18px] bg-white/10 text-white text-[14px] font-semibold flex gap-2 items-center justify-center transition-opacity hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/50"
                    aria-label="Reset Timer"
                  >
                    <RotateCcw size={18} /> Reset
                  </button>
                  
                  <button
                    onClick={toggleTimer}
                    className="h-[56px] rounded-[18px] bg-white text-[#121212] text-[18px] font-semibold flex gap-2 items-center justify-center transition-opacity hover:opacity-90 active:scale-95 shadow-xl border-none focus:outline-none focus:ring-4 focus:ring-white/50"
                    aria-label={isActive ? "Pause Timer" : "Start Timer"}
                  >
                    {isActive ? (
                      <Pause size={24} className={isActiveFocus ? 'text-[#ff6b6b]' : 'text-[#4ecdc4]'} />
                    ) : (
                      <Play size={24} className={isActiveFocus ? 'text-[#ff6b6b]' : 'text-[#4ecdc4]'} />
                    )}
                    {isActive ? 'Pause' : 'Start'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
      </div>

      {/* Detailed Description Section */}
      <div className="w-full max-w-3xl mx-auto mb-12 text-white/90 bg-white/5 backdrop-blur-2xl rounded-[32px] p-8 sm:p-12 border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.3)] space-y-12">
        
        <section>
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
            <span className="w-1.5 h-6 bg-white/50 rounded-full"></span>
            What is this study timer?
          </h2>
          <p className="leading-relaxed text-white/70 text-base sm:text-lg">
            This is a distraction-free, aesthetically pleasing productivity tool designed to help you maintain deep focus and effectively manage your work or study routines. Using a modern glassmorphic interface, it naturally blends into your environment to keep you on track without overwhelming your senses.
          </p>
        </section>
        
        <section>
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
            <span className="w-1.5 h-6 bg-white/50 rounded-full"></span>
            What is the Pomodoro Technique?
          </h2>
          <p className="leading-relaxed text-white/70 text-base sm:text-lg">
            Developed by Francesco Cirillo in the late 1980s, the Pomodoro Technique is a highly popular time management method. It uses a timer to break down work into intervals—traditionally 25 minutes in length—separated by short breaks. Each interval is known as a "Pomodoro," inspired by the classic tomato-shaped kitchen timer.
          </p>
        </section>
        
        <section>
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
            <span className="w-1.5 h-6 bg-white/50 rounded-full"></span>
            How to use the Pomodoro timer
          </h2>
          <ol className="list-decimal list-outside space-y-4 text-white/70 leading-relaxed ml-5 text-base sm:text-lg">
            <li className="pl-2"><strong>Define your task:</strong> Decide on the specific objective you want to accomplish.</li>
            <li className="pl-2"><strong>Start the Focus sequence:</strong> Set the Focus timer (default is 25 minutes) and begin working.</li>
            <li className="pl-2"><strong>Immerse entirely:</strong> Work actively on the task until the alarm rings. Avoid distractions.</li>
            <li className="pl-2"><strong>Take a breather:</strong> Enjoy a short Break (default is 5 minutes) to rest, stretch, and recharge your mind.</li>
            <li className="pl-2"><strong>Repeat and succeed:</strong> Once the break concludes, the Focus timer will seamlessly restart. After four cycles, consider taking a longer break!</li>
          </ol>
        </section>

        <section>
           <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
             <span className="w-1.5 h-6 bg-white/50 rounded-full"></span>
             Basic Features
           </h2>
           <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-white/70 text-base">
             <li className="bg-white/5 rounded-2xl p-5 border border-white/5 transition-colors hover:bg-white/10">
                <strong className="text-white block mb-2 text-lg drop-shadow-sm">Dual Modes</strong>
                Distinct visual themes and timelines for both "Focus" and "Break" sessions.
             </li>
             <li className="bg-white/5 rounded-2xl p-5 border border-white/5 transition-colors hover:bg-white/10">
                <strong className="text-white block mb-2 text-lg drop-shadow-sm">Automated Flow</strong>
                Automatically switches between states to ensure your momentum never stalls.
             </li>
             <li className="bg-white/5 rounded-2xl p-5 border border-white/5 transition-colors hover:bg-white/10">
                <strong className="text-white block mb-2 text-lg drop-shadow-sm">Custom Durations</strong>
                Fully adjustable timer length configurations via the settings panel.
             </li>
             <li className="bg-white/5 rounded-2xl p-5 border border-white/5 transition-colors hover:bg-white/10">
                <strong className="text-white block mb-2 text-lg drop-shadow-sm">Distraction-Free</strong>
                Immersive fullscreen toggling to block out other desktop elements.
             </li>
           </ul>
        </section>

      </div>
    </main>
  );
}
