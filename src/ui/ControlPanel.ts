export interface ControlPanelCallbacks {
  onMicToggle: (active: boolean) => void;
  onMonitorToggle: (active: boolean) => void;
  onRecordToggle: (recording: boolean) => void;
  onDownload: () => void;
  onVolumeChange: (value: number) => void;
  onVisualizerModeChange: (mode: 'waveform' | 'spectrum' | 'both') => void;
}

export class ControlPanel {
  readonly element: HTMLElement;
  private callbacks: ControlPanelCallbacks;

  private micBtn!: HTMLButtonElement;
  private monitorBtn!: HTMLButtonElement;
  private recordBtn!: HTMLButtonElement;
  private downloadBtn!: HTMLButtonElement;
  private ledIndicator!: HTMLElement;
  private recordTimer!: HTMLElement;

  private micActive = false;
  private monitorActive = false;
  private recordingActive = false;
  private timerInterval?: ReturnType<typeof setInterval>;
  private recordStart = 0;
  private lastRecordingBlob?: Blob;

  constructor(callbacks: ControlPanelCallbacks) {
    this.callbacks = callbacks;
    this.element = this.build();
  }

  private build(): HTMLElement {
    const panel = document.createElement('div');
    panel.className = 'control-panel';

    // Title section
    const titleSection = document.createElement('div');
    titleSection.className = 'title-section';

    const title = document.createElement('h1');
    title.className = 'app-title';
    title.setAttribute('data-text', 'VOICE CHANGER');
    title.textContent = 'VOICE CHANGER';

    const subtitle = document.createElement('p');
    subtitle.className = 'app-subtitle';
    subtitle.textContent = 'Real-time Audio FX';

    titleSection.appendChild(title);
    titleSection.appendChild(subtitle);

    // Controls section
    const controls = document.createElement('div');
    controls.className = 'controls-row';

    // LED indicator
    this.ledIndicator = document.createElement('div');
    this.ledIndicator.className = 'led-indicator';
    this.ledIndicator.title = 'Microphone status';

    // Mic button
    this.micBtn = document.createElement('button');
    this.micBtn.className = 'control-btn mic-btn';
    this.micBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
      <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
      <line x1="12" y1="19" x2="12" y2="23"/>
      <line x1="8" y1="23" x2="16" y2="23"/>
    </svg>`;
    this.micBtn.title = 'Start microphone';
    this.micBtn.addEventListener('click', () => this.toggleMic());

    // Monitor button
    this.monitorBtn = document.createElement('button');
    this.monitorBtn.className = 'control-btn monitor-btn';
    this.monitorBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
    </svg>`;
    this.monitorBtn.title = 'Monitor audio (hear your voice)';
    this.monitorBtn.addEventListener('click', () => this.toggleMonitor());

    // Record button
    this.recordBtn = document.createElement('button');
    this.recordBtn.className = 'control-btn record-btn';
    this.recordBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="12" r="8"/>
    </svg>`;
    this.recordBtn.title = 'Start recording';
    this.recordBtn.addEventListener('click', () => this.toggleRecord());

    // Record timer
    this.recordTimer = document.createElement('span');
    this.recordTimer.className = 'record-timer';
    this.recordTimer.style.display = 'none';

    // Download button
    this.downloadBtn = document.createElement('button');
    this.downloadBtn.className = 'control-btn download-btn';
    this.downloadBtn.style.display = 'none';
    this.downloadBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>`;
    this.downloadBtn.title = 'Download recording';
    this.downloadBtn.addEventListener('click', () => this.callbacks.onDownload());

    // Volume section
    const volumeSection = document.createElement('div');
    volumeSection.className = 'volume-section';

    const volumeLabel = document.createElement('label');
    volumeLabel.className = 'volume-label';
    volumeLabel.textContent = 'VOL';

    const volumeSlider = document.createElement('input');
    volumeSlider.type = 'range';
    volumeSlider.className = 'volume-slider';
    volumeSlider.min = '0';
    volumeSlider.max = '2';
    volumeSlider.step = '0.01';
    volumeSlider.value = '1';
    volumeSlider.addEventListener('input', () => {
      this.callbacks.onVolumeChange(parseFloat(volumeSlider.value));
    });

    volumeSection.appendChild(volumeLabel);
    volumeSection.appendChild(volumeSlider);

    // Visualizer mode buttons
    const vizSection = document.createElement('div');
    vizSection.className = 'viz-section';

    const vizLabel = document.createElement('span');
    vizLabel.className = 'viz-label';
    vizLabel.textContent = 'VIEW';

    const modes: Array<{ mode: 'waveform' | 'spectrum' | 'both'; label: string }> = [
      { mode: 'waveform', label: '~' },
      { mode: 'spectrum', label: '▌' },
      { mode: 'both', label: '⊞' }
    ];

    modes.forEach(({ mode, label }) => {
      const btn = document.createElement('button');
      btn.className = `viz-btn ${mode === 'both' ? 'active' : ''}`;
      btn.textContent = label;
      btn.title = `${mode} view`;
      btn.addEventListener('click', () => {
        vizSection.querySelectorAll('.viz-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.callbacks.onVisualizerModeChange(mode);
      });
      vizSection.appendChild(btn);
    });

    vizSection.prepend(vizLabel);

    controls.appendChild(this.ledIndicator);
    controls.appendChild(this.micBtn);
    controls.appendChild(this.monitorBtn);
    controls.appendChild(this.recordBtn);
    controls.appendChild(this.recordTimer);
    controls.appendChild(this.downloadBtn);
    controls.appendChild(volumeSection);
    controls.appendChild(vizSection);

    panel.appendChild(titleSection);
    panel.appendChild(controls);

    return panel;
  }

  private toggleMic(): void {
    this.micActive = !this.micActive;
    this.callbacks.onMicToggle(this.micActive);

    if (this.micActive) {
      this.micBtn.classList.add('active');
      this.micBtn.title = 'Stop microphone';
      this.ledIndicator.classList.add('active');
    } else {
      this.micBtn.classList.remove('active');
      this.micBtn.title = 'Start microphone';
      this.ledIndicator.classList.remove('active');

      // Stop recording if mic is stopped
      if (this.recordingActive) {
        this.toggleRecord();
      }
    }
  }

  private toggleMonitor(): void {
    this.monitorActive = !this.monitorActive;
    this.callbacks.onMonitorToggle(this.monitorActive);

    if (this.monitorActive) {
      this.monitorBtn.classList.add('active');
      this.monitorBtn.title = 'Disable monitor';
    } else {
      this.monitorBtn.classList.remove('active');
      this.monitorBtn.title = 'Monitor audio (hear your voice)';
    }
  }

  private toggleRecord(): void {
    this.recordingActive = !this.recordingActive;
    this.callbacks.onRecordToggle(this.recordingActive);

    if (this.recordingActive) {
      this.recordBtn.classList.add('active');
      this.recordBtn.title = 'Stop recording';
      this.downloadBtn.style.display = 'none';
      this.recordTimer.style.display = 'inline';
      this.recordStart = Date.now();
      this.timerInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - this.recordStart) / 1000);
        const mins = Math.floor(elapsed / 60).toString().padStart(2, '0');
        const secs = (elapsed % 60).toString().padStart(2, '0');
        this.recordTimer.textContent = `${mins}:${secs}`;
      }, 1000);
      this.recordTimer.textContent = '00:00';
    } else {
      this.recordBtn.classList.remove('active');
      this.recordBtn.title = 'Start recording';
      this.recordTimer.style.display = 'none';
      if (this.timerInterval !== undefined) {
        clearInterval(this.timerInterval);
        this.timerInterval = undefined;
      }
    }
  }

  showDownloadButton(): void {
    this.downloadBtn.style.display = 'flex';
  }

  setMicActive(active: boolean): void {
    if (this.micActive !== active) {
      this.toggleMic();
    }
  }
}
