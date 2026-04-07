import './styles.css';
import { AudioEngine } from './audio/AudioEngine.js';
import { Recorder } from './audio/Recorder.js';
import { Visualizer } from './visualization/Visualizer.js';
import { EffectCard } from './ui/EffectCard.js';
import { ControlPanel } from './ui/ControlPanel.js';
import { PresetManager } from './ui/PresetManager.js';
import { EffectDefinition } from './types.js';

import { RobotEffect } from './audio/effects/RobotEffect.js';
import { ChipmunkEffect } from './audio/effects/ChipmunkEffect.js';
import { DeepVoiceEffect } from './audio/effects/DeepVoiceEffect.js';
import { EchoEffect } from './audio/effects/EchoEffect.js';
import { ReverbEffect } from './audio/effects/ReverbEffect.js';
import { TelephoneEffect } from './audio/effects/TelephoneEffect.js';
import { MonsterEffect } from './audio/effects/MonsterEffect.js';
import { ChorusEffect } from './audio/effects/ChorusEffect.js';
import { PitchShiftEffect } from './audio/effects/PitchShiftEffect.js';
import { BaseEffect } from './audio/effects/BaseEffect.js';

// Effect catalog
const EFFECTS: EffectDefinition[] = [
  {
    id: 'robot',
    name: 'Robot',
    color: '#00ff88',
    emoji: '🤖',
    params: [{ key: 'frequency', label: 'Freq', min: 40, max: 200, default: 80, step: 1 }]
  },
  {
    id: 'chipmunk',
    name: 'Chipmunk',
    color: '#ffdd00',
    emoji: '🐿️',
    params: []
  },
  {
    id: 'deep',
    name: 'Deep Voice',
    color: '#aa44ff',
    emoji: '👹',
    params: []
  },
  {
    id: 'echo',
    name: 'Echo',
    color: '#44aaff',
    emoji: '🔊',
    params: [
      { key: 'delay', label: 'Delay', min: 0.05, max: 1.0, default: 0.3, step: 0.01 },
      { key: 'feedback', label: 'Feedback', min: 0, max: 0.85, default: 0.4, step: 0.01 },
      { key: 'wet', label: 'Wet', min: 0, max: 1, default: 0.5, step: 0.01 }
    ]
  },
  {
    id: 'reverb',
    name: 'Reverb',
    color: '#ff8844',
    emoji: '🏛️',
    params: [
      { key: 'decay', label: 'Decay', min: 0.3, max: 6.0, default: 2.0, step: 0.1 },
      { key: 'wet', label: 'Wet', min: 0, max: 1, default: 0.5, step: 0.01 }
    ]
  },
  {
    id: 'telephone',
    name: 'Telephone',
    color: '#ff4488',
    emoji: '📞',
    params: []
  },
  {
    id: 'monster',
    name: 'Monster',
    color: '#ff2222',
    emoji: '👾',
    params: [{ key: 'tremolo', label: 'Tremolo', min: 0, max: 20, default: 4, step: 0.1 }]
  },
  {
    id: 'chorus',
    name: 'Chorus',
    color: '#44ffdd',
    emoji: '✨',
    params: [{ key: 'depth', label: 'Depth', min: 0.001, max: 0.01, default: 0.003, step: 0.0001 }]
  },
  {
    id: 'pitch',
    name: 'Pitch Shift',
    color: '#ff8800',
    emoji: '🎵',
    params: [{ key: 'semitones', label: 'Semitones', min: -12, max: 12, default: 0, step: 1 }]
  }
];

// Map effect ID to class constructor
function createEffect(id: string, ctx: AudioContext): BaseEffect {
  switch (id) {
    case 'robot': return new RobotEffect(ctx);
    case 'chipmunk': return new ChipmunkEffect(ctx);
    case 'deep': return new DeepVoiceEffect(ctx);
    case 'echo': return new EchoEffect(ctx);
    case 'reverb': return new ReverbEffect(ctx);
    case 'telephone': return new TelephoneEffect(ctx);
    case 'monster': return new MonsterEffect(ctx);
    case 'chorus': return new ChorusEffect(ctx);
    case 'pitch': return new PitchShiftEffect(ctx);
    default: throw new Error(`Unknown effect: ${id}`);
  }
}

async function main() {
  const app = document.getElementById('app')!;

  // Audio engine & recorder
  const engine = new AudioEngine();
  const recorder = new Recorder();
  let lastBlob: Blob | null = null;

  // Create DOM structure
  const header = document.createElement('header');
  header.className = 'app-header';

  const vizContainer = document.createElement('div');
  vizContainer.className = 'viz-container';

  const vizModeBar = document.createElement('div');
  vizModeBar.className = 'viz-mode-bar';

  const effectsSection = document.createElement('section');
  effectsSection.className = 'effects-section';

  const effectsLabel = document.createElement('div');
  effectsLabel.className = 'section-label';
  effectsLabel.textContent = 'EFFECTS';

  const effectsRow = document.createElement('div');
  effectsRow.className = 'effects-row';

  effectsSection.appendChild(effectsLabel);
  effectsSection.appendChild(effectsRow);

  const presetsSection = document.createElement('section');
  presetsSection.className = 'presets-section';

  app.appendChild(header);
  app.appendChild(vizContainer);
  app.appendChild(effectsSection);
  app.appendChild(presetsSection);

  // Initialize audio engine on first user interaction
  let audioInitialized = false;

  async function ensureAudioInit() {
    if (!audioInitialized) {
      await engine.init();
      audioInitialized = true;

      // Add all effects to chain (disabled by default)
      for (const def of EFFECTS) {
        const effect = createEffect(def.id, engine.ctx);
        (effect as any).id = def.id;
        effect.enabled = false;
        engine.chain.effects.push(effect);

        // Apply default params
        for (const param of def.params) {
          effect.setParam(param.key, param.default);
        }
      }

      // Start visualizer
      visualizer.start();
    }
  }

  // Control panel
  const controlPanel = new ControlPanel({
    onMicToggle: async (active: boolean) => {
      if (active) {
        try {
          await ensureAudioInit();
          await engine.startMic();
        } catch (e) {
          console.error('Mic failed:', e);
          alert('Could not access microphone. Please allow microphone access and try again.');
          // Revert button state
          controlPanel.setMicActive(false);
        }
      } else {
        engine.stopMic();
        if (recorder.isRecording) {
          // Stop recording if mic stops
          recorder.stop().then(blob => {
            lastBlob = blob;
            controlPanel.showDownloadButton();
          });
        }
      }
    },
    onMonitorToggle: async (active: boolean) => {
      await ensureAudioInit();
      engine.setMonitor(active);
    },
    onRecordToggle: async (recording: boolean) => {
      await ensureAudioInit();
      if (recording) {
        recorder.start(engine.recordingStream);
      } else {
        lastBlob = await recorder.stop();
        controlPanel.showDownloadButton();
      }
    },
    onDownload: () => {
      if (!lastBlob) return;
      const url = URL.createObjectURL(lastBlob);
      const a = document.createElement('a');
      a.href = url;
      const ext = lastBlob.type.includes('ogg') ? 'ogg' : 'webm';
      a.download = `voice-changer-${Date.now()}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    },
    onVolumeChange: async (value: number) => {
      await ensureAudioInit();
      engine.setOutputVolume(value);
    },
    onVisualizerModeChange: (mode) => {
      visualizer.setMode(mode);
    }
  });

  header.appendChild(controlPanel.element);

  // Create visualizer (needs engine to be initialized first for analyser node)
  // We'll lazily hook it up after init
  let visualizer!: Visualizer;

  // Temporary placeholder until audio is initialized
  const vizPlaceholder = document.createElement('div');
  vizPlaceholder.className = 'viz-placeholder';
  vizPlaceholder.innerHTML = '<span>Click the microphone button to start</span>';
  vizContainer.appendChild(vizPlaceholder);

  // Effect cards
  const effectCards: Map<string, EffectCard> = new Map();

  for (const def of EFFECTS) {
    const card = new EffectCard(def);
    effectCards.set(def.id, card);
    effectsRow.appendChild(card.element);
  }

  // Wire effect card events
  effectsRow.addEventListener('effectToggle', async (e: Event) => {
    const custom = e as CustomEvent<{ id: string; enabled: boolean }>;
    await ensureAudioInit();

    const effect = engine.chain.effects.find(ef => (ef as any).id === custom.detail.id);
    if (effect) {
      effect.enabled = custom.detail.enabled;
      engine.chain.rebuild();
    }
  });

  effectsRow.addEventListener('paramChange', async (e: Event) => {
    const custom = e as CustomEvent<{ id: string; key: string; value: number }>;
    await ensureAudioInit();

    const effect = engine.chain.effects.find(ef => (ef as any).id === custom.detail.id);
    if (effect) {
      effect.setParam(custom.detail.key, custom.detail.value);
    }
  });

  // Override ensureAudioInit to also set up visualizer
  const origEnsureAudioInit = ensureAudioInit;
  // Re-assign with visualizer initialization included
  (window as any).__vcEnsureInit = async () => {
    if (!audioInitialized) {
      await origEnsureAudioInit();

      // Replace placeholder with actual visualizer
      vizPlaceholder.remove();
      visualizer = new Visualizer(engine.analyser, vizContainer);
      visualizer.setMode('both');
      visualizer.start();
    }
  };

  // Re-wire ensureAudioInit
  async function ensureAudioInitWithViz() {
    if (!audioInitialized) {
      await engine.init();
      audioInitialized = true;

      // Add all effects to chain (disabled by default)
      for (const def of EFFECTS) {
        const effect = createEffect(def.id, engine.ctx);
        (effect as any).id = def.id;
        effect.enabled = false;
        engine.chain.effects.push(effect);

        // Apply default params
        for (const param of def.params) {
          effect.setParam(param.key, param.default);
        }
      }

      // Replace placeholder with actual visualizer
      vizPlaceholder.remove();
      visualizer = new Visualizer(engine.analyser, vizContainer);
      visualizer.setMode('both');
      visualizer.start();
    }
  }

  // Patch callbacks to use the correct init function
  // Since closures have captured the original, we need to redo the control panel wiring
  // Instead, override with a flag
  let initPromise: Promise<void> | null = null;

  function initAudio(): Promise<void> {
    if (!initPromise) {
      initPromise = ensureAudioInitWithViz();
    }
    return initPromise;
  }

  // Rebuild control panel with correct callbacks
  header.innerHTML = '';

  const cp2 = new ControlPanel({
    onMicToggle: async (active: boolean) => {
      if (active) {
        try {
          await initAudio();
          await engine.startMic();
        } catch (e) {
          console.error('Mic failed:', e);
          alert('Could not access microphone. Please allow microphone access and try again.');
          cp2.setMicActive(false);
        }
      } else {
        engine.stopMic();
        if (recorder.isRecording) {
          recorder.stop().then(blob => {
            lastBlob = blob;
            cp2.showDownloadButton();
          });
        }
      }
    },
    onMonitorToggle: async (active: boolean) => {
      await initAudio();
      engine.setMonitor(active);
    },
    onRecordToggle: async (recording: boolean) => {
      await initAudio();
      if (recording) {
        recorder.start(engine.recordingStream);
      } else {
        lastBlob = await recorder.stop();
        cp2.showDownloadButton();
      }
    },
    onDownload: () => {
      if (!lastBlob) return;
      const url = URL.createObjectURL(lastBlob);
      const a = document.createElement('a');
      a.href = url;
      const ext = lastBlob.type.includes('ogg') ? 'ogg' : 'webm';
      a.download = `voice-changer-${Date.now()}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    },
    onVolumeChange: async (value: number) => {
      await initAudio();
      engine.setOutputVolume(value);
    },
    onVisualizerModeChange: (mode) => {
      if (visualizer) visualizer.setMode(mode);
    }
  });

  header.appendChild(cp2.element);

  // Re-wire effect events with correct init
  effectsRow.removeEventListener('effectToggle', () => {});
  effectsRow.removeEventListener('paramChange', () => {});

  effectsRow.addEventListener('effectToggle', async (e: Event) => {
    const custom = e as CustomEvent<{ id: string; enabled: boolean }>;
    await initAudio();

    const effect = engine.chain.effects.find(ef => (ef as any).id === custom.detail.id);
    if (effect) {
      effect.enabled = custom.detail.enabled;
      engine.chain.rebuild();
    }
  });

  effectsRow.addEventListener('paramChange', async (e: Event) => {
    const custom = e as CustomEvent<{ id: string; key: string; value: number }>;
    await initAudio();

    const effect = engine.chain.effects.find(ef => (ef as any).id === custom.detail.id);
    if (effect) {
      effect.setParam(custom.detail.key, custom.detail.value);
    }
  });

  // Preset manager
  const presetManager = new PresetManager({
    onLoad: (preset) => {
      for (const [id, enabled] of Object.entries(preset.effectStates)) {
        const card = effectCards.get(id);
        if (card) card.setEnabled(enabled);

        const effect = engine.chain.effects.find(ef => (ef as any).id === id);
        if (effect) {
          effect.enabled = enabled;
        }
      }

      for (const [id, params] of Object.entries(preset.effectParams)) {
        const card = effectCards.get(id);
        const effect = engine.chain.effects.find(ef => (ef as any).id === id);

        for (const [key, value] of Object.entries(params)) {
          if (card) card.setParam(key, value);
          if (effect) effect.setParam(key, value);
        }
      }

      if (audioInitialized) {
        engine.chain.rebuild();
      }
    },
    getState: () => {
      const effectStates: Record<string, boolean> = {};
      const effectParams: Record<string, Record<string, number>> = {};

      for (const [id, card] of effectCards) {
        effectStates[id] = card.isEnabled();
        effectParams[id] = card.getParams();
      }

      return { effectStates, effectParams };
    }
  });

  presetsSection.appendChild(presetManager.element);
}

main().catch(console.error);
