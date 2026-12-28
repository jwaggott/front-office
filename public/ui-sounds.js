'use strict';
// Short original mechanical effects. No audio files or network service are required.
const OfficeAudio = (() => {
  let enabled = false;
  let context = null;
  try { enabled = localStorage.getItem('front-office-interface-sound') === 'true'; } catch {}
  function play(kind = 'tap') {
    if (!enabled) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      context ||= new Audio();
      context.resume().catch(() => {});
      const duration = kind === 'stamp' ? 0.09 : 0.035;
      const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let index = 0; index < channel.length; index++) channel[index] = (Math.random() * 2 - 1) * (1 - index / channel.length);
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      source.buffer = buffer;
      filter.type = 'lowpass';
      filter.frequency.value = kind === 'stamp' ? 550 : 1800;
      gain.gain.value = 0.12;
      source.connect(filter); filter.connect(gain); gain.connect(context.destination);
      source.start();
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    } catch { /* Sound failure never interrupts a career action. */ }
  }
  function setEnabled(value) {
    enabled = Boolean(value);
    try { localStorage.setItem('front-office-interface-sound', String(enabled)); } catch {}
    if (enabled) play();
  }
  return {play,setEnabled,isEnabled:()=>enabled};
})();
