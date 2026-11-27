import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { sound } from '../utils/audioFeedback';

const AccessibilityContext = createContext();

export function AccessibilityProvider({ children, onNavigate }) {
  const [highContrast, setHighContrast] = useState(() => localStorage.getItem('a11y_contrast') === 'true');
  const [fontScale, setFontScale] = useState(() => localStorage.getItem('a11y_font_scale') || 'normal');
  const [dyslexiaFont, setDyslexiaFont] = useState(() => localStorage.getItem('a11y_dyslexia') === 'true');
  const [simplifiedMode, setSimplifiedMode] = useState(() => localStorage.getItem('a11y_simplified') === 'true');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechCue, setSpeechCue] = useState('');
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);

  const recognitionRef = useRef(null);
  const isListeningRef = useRef(false);
  const lastCommandTimeRef = useRef(0);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  // Sync styles with body classes
  useEffect(() => {
    const body = document.body;
    body.classList.toggle('a11y-high-contrast', highContrast);
    body.classList.toggle('a11y-dyslexic', dyslexiaFont);
    body.classList.remove('a11y-font-large', 'a11y-font-xlarge');
    if (fontScale === 'large') body.classList.add('a11y-font-large');
    if (fontScale === 'xlarge') body.classList.add('a11y-font-xlarge');

    localStorage.setItem('a11y_contrast', highContrast);
    localStorage.setItem('a11y_font_scale', fontScale);
    localStorage.setItem('a11y_dyslexia', dyslexiaFont);
    localStorage.setItem('a11y_simplified', simplifiedMode);
  }, [highContrast, fontScale, dyslexiaFont, simplifiedMode]);

  const toggleHighContrast = useCallback(() => {
    sound.click();
    setHighContrast((prev) => !prev);
  }, []);

  const cycleFontScale = useCallback(() => {
    sound.click();
    setFontScale((prev) => {
      if (prev === 'normal') return 'large';
      if (prev === 'large') return 'xlarge';
      return 'normal';
    });
  }, []);

  const toggleDyslexiaFont = useCallback(() => {
    sound.click();
    setDyslexiaFont((prev) => !prev);
  }, []);

  const toggleSimplifiedMode = useCallback(() => {
    sound.click();
    setSimplifiedMode((prev) => !prev);
  }, []);

  const handleVoiceCommand = useCallback((cmd) => {
    const now = Date.now();
    if (now - lastCommandTimeRef.current < 1200) return;

    if (cmd.includes('dashboard') || cmd.includes('home')) {
      lastCommandTimeRef.current = now;
      onNavigate?.('dashboard');
      sound.success();
      setSpeechCue('Navigating to Dashboard');
    } else if (cmd.includes('finpilot') || cmd.includes('finance') || cmd.includes('budget')) {
      lastCommandTimeRef.current = now;
      onNavigate?.('finpilot');
      sound.success();
      setSpeechCue('Opening FinPilot Personal Finance');
    } else if (cmd.includes('fraud') || cmd.includes('shield') || cmd.includes('alert')) {
      lastCommandTimeRef.current = now;
      onNavigate?.('fraudshield');
      sound.success();
      setSpeechCue('Opening FraudShield Security');
    } else if (cmd.includes('loan') || cmd.includes('lens')) {
      lastCommandTimeRef.current = now;
      onNavigate?.('loanlens');
      sound.success();
      setSpeechCue('Opening LoanLens Processing');
    } else if (cmd.includes('insurance') || cmd.includes('claim')) {
      lastCommandTimeRef.current = now;
      onNavigate?.('claimmate');
      sound.success();
      setSpeechCue('Opening ClaimMate Assistant');
    } else if (cmd.includes('agents') || cmd.includes('activity')) {
      lastCommandTimeRef.current = now;
      onNavigate?.('agents');
      sound.success();
      setSpeechCue('Opening AI Activity Hub');
    } else if (cmd.includes('simplify') || cmd.includes('plain english')) {
      lastCommandTimeRef.current = now;
      toggleSimplifiedMode();
    } else if (cmd.includes('contrast') || cmd.includes('dark mode')) {
      lastCommandTimeRef.current = now;
      toggleHighContrast();
    } else if (cmd.includes('scroll down')) {
      lastCommandTimeRef.current = now;
      window.scrollBy({ top: 400, behavior: 'smooth' });
    } else if (cmd.includes('scroll up')) {
      lastCommandTimeRef.current = now;
      window.scrollBy({ top: -400, behavior: 'smooth' });
    }
  }, [onNavigate, toggleHighContrast, toggleSimplifiedMode]);

  // Voice Navigation using Web Speech API (initialized once and cleaned up on unmount)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';

    recognition.onresult = (event) => {
      let currentText = '';
      let hasFinal = false;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        currentText += event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          hasFinal = true;
        }
      }
      setTranscript(currentText);
      if (hasFinal) {
        handleVoiceCommand(currentText.toLowerCase().trim());
      }
    };

    recognition.onerror = (e) => {
      console.warn('Speech recognition notice:', e.error);
      if (e.error !== 'no-speech') {
        setIsListening(false);
      }
    };

    recognition.onend = () => {
      if (isListeningRef.current) {
        try {
          recognition.start();
        } catch {
          setIsListening(false);
        }
      }
    };

    recognitionRef.current = recognition;
    return () => {
      isListeningRef.current = false;
      try {
        recognition.abort();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [handleVoiceCommand]);

  const toggleListening = useCallback(() => {
    sound.click();
    if (!recognitionRef.current) {
      alert('Speech Recognition is not supported by your current browser.');
      return;
    }
    if (isListeningRef.current) {
      isListeningRef.current = false;
      recognitionRef.current.stop();
      setIsListening(false);
      setTranscript('');
      sound.warning();
    } else {
      try {
        isListeningRef.current = true;
        recognitionRef.current.start();
        setIsListening(true);
        sound.success();
      } catch (err) {
        isListeningRef.current = false;
        setIsListening(false);
        console.error(err);
      }
    }
  }, []);

  // Text to Speech
  const speakText = useCallback((text) => {
    sound.click();
    if (!('speechSynthesis' in window)) {
      alert('Speech Synthesis not supported in this browser.');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const cleanText = String(text || '').replace(/<[^>]*>/g, '');
    if (!cleanText.trim()) return;
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, [isSpeaking]);

  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.altKey) {
        if (e.key.toLowerCase() === 'v') {
          e.preventDefault();
          toggleListening();
        } else if (e.key.toLowerCase() === 'c') {
          e.preventDefault();
          toggleHighContrast();
        } else if (e.key.toLowerCase() === 's') {
          e.preventDefault();
          toggleSimplifiedMode();
        } else if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          setShowShortcutsHelp((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleListening, toggleHighContrast, toggleSimplifiedMode]);

  return (
    <AccessibilityContext.Provider
      value={{
        highContrast,
        toggleHighContrast,
        fontScale,
        cycleFontScale,
        dyslexiaFont,
        toggleDyslexiaFont,
        simplifiedMode,
        toggleSimplifiedMode,
        isListening,
        toggleListening,
        transcript,
        isSpeaking,
        speakText,
        stopSpeaking,
        speechCue,
        showShortcutsHelp,
        setShowShortcutsHelp,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

// oxlint-disable-next-line react/only-export-components
export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (!context) throw new Error('useAccessibility must be used within AccessibilityProvider');
  return context;
}
