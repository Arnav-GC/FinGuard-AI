import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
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

  // Voice Navigation using Web Speech API
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-IN';

      recognition.onresult = (event) => {
        let currentText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentText += event.results[i][0].transcript;
        }
        setTranscript(currentText);

        const command = currentText.toLowerCase().trim();
        handleVoiceCommand(command);
      };

      recognition.onerror = (e) => {
        console.warn('Speech recognition notice:', e.error);
        if (e.error !== 'no-speech') {
          setIsListening(false);
        }
      };

      recognition.onend = () => {
        if (isListening) {
          try { recognition.start(); } catch (_) {}
        }
      };

      recognitionRef.current = recognition;
    }
  }, [isListening]);

  const handleVoiceCommand = (cmd) => {
    if (cmd.includes('dashboard') || cmd.includes('home')) {
      onNavigate?.('dashboard');
      sound.success();
      setSpeechCue('Navigating to Dashboard');
    } else if (cmd.includes('finpilot') || cmd.includes('finance') || cmd.includes('budget')) {
      onNavigate?.('finpilot');
      sound.success();
      setSpeechCue('Opening FinPilot Personal Finance');
    } else if (cmd.includes('fraud') || cmd.includes('shield') || cmd.includes('alert')) {
      onNavigate?.('fraudshield');
      sound.success();
      setSpeechCue('Opening FraudShield Security');
    } else if (cmd.includes('loan') || cmd.includes('lens')) {
      onNavigate?.('loanlens');
      sound.success();
      setSpeechCue('Opening LoanLens Processing');
    } else if (cmd.includes('insurance') || cmd.includes('claim')) {
      onNavigate?.('claimmate');
      sound.success();
      setSpeechCue('Opening ClaimMate Assistant');
    } else if (cmd.includes('agents') || cmd.includes('activity')) {
      onNavigate?.('agents');
      sound.success();
      setSpeechCue('Opening AI Activity Hub');
    } else if (cmd.includes('simplify') || cmd.includes('plain english')) {
      toggleSimplifiedMode();
    } else if (cmd.includes('contrast') || cmd.includes('dark mode')) {
      toggleHighContrast();
    } else if (cmd.includes('scroll down')) {
      window.scrollBy({ top: 400, behavior: 'smooth' });
    } else if (cmd.includes('scroll up')) {
      window.scrollBy({ top: -400, behavior: 'smooth' });
    }
  };

  const toggleListening = () => {
    sound.click();
    if (!recognitionRef.current) {
      alert('Speech Recognition is not supported by your current browser.');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      setTranscript('');
      sound.warning();
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
        sound.success();
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Text to Speech
  const speakText = (text) => {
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

    const cleanText = text.replace(/<[^>]*>/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const toggleHighContrast = () => {
    sound.click();
    setHighContrast((prev) => !prev);
  };

  const cycleFontScale = () => {
    sound.click();
    setFontScale((prev) => {
      if (prev === 'normal') return 'large';
      if (prev === 'large') return 'xlarge';
      return 'normal';
    });
  };

  const toggleDyslexiaFont = () => {
    sound.click();
    setDyslexiaFont((prev) => !prev);
  };

  const toggleSimplifiedMode = () => {
    sound.click();
    setSimplifiedMode((prev) => !prev);
  };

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
  }, []);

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

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (!context) throw new Error('useAccessibility must be used within AccessibilityProvider');
  return context;
}
