import { EffectParams } from '../types.js';

export interface PresetData {
  effectStates: Record<string, boolean>;
  effectParams: Record<string, EffectParams>;
}

export interface PresetManagerCallbacks {
  onLoad: (preset: PresetData) => void;
  getState: () => PresetData;
}

export class PresetManager {
  readonly element: HTMLElement;
  private callbacks: PresetManagerCallbacks;
  private select!: HTMLSelectElement;

  constructor(callbacks: PresetManagerCallbacks) {
    this.callbacks = callbacks;
    this.element = this.build();
    this.refreshList();
  }

  private build(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'preset-manager';

    const label = document.createElement('span');
    label.className = 'preset-label';
    label.textContent = 'PRESETS';

    this.select = document.createElement('select');
    this.select.className = 'preset-select';

    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = '-- Select Preset --';
    this.select.appendChild(defaultOption);

    const loadBtn = document.createElement('button');
    loadBtn.className = 'preset-btn load-btn';
    loadBtn.textContent = 'Load';
    loadBtn.addEventListener('click', () => this.loadPreset());

    const saveBtn = document.createElement('button');
    saveBtn.className = 'preset-btn save-btn';
    saveBtn.textContent = 'Save';
    saveBtn.addEventListener('click', () => this.savePreset());

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'preset-btn delete-btn';
    deleteBtn.textContent = 'Del';
    deleteBtn.addEventListener('click', () => this.deletePreset());

    container.appendChild(label);
    container.appendChild(this.select);
    container.appendChild(loadBtn);
    container.appendChild(saveBtn);
    container.appendChild(deleteBtn);

    return container;
  }

  private getStorageKeys(): string[] {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('vc_preset_')) {
        keys.push(key.replace('vc_preset_', ''));
      }
    }
    return keys.sort();
  }

  private refreshList(): void {
    // Keep first option, remove the rest
    while (this.select.options.length > 1) {
      this.select.remove(1);
    }

    const keys = this.getStorageKeys();
    for (const key of keys) {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = key;
      this.select.appendChild(option);
    }
  }

  private loadPreset(): void {
    const name = this.select.value;
    if (!name) return;

    const raw = localStorage.getItem(`vc_preset_${name}`);
    if (!raw) return;

    try {
      const preset = JSON.parse(raw) as PresetData;
      this.callbacks.onLoad(preset);
    } catch (e) {
      console.error('Failed to load preset:', e);
    }
  }

  private savePreset(): void {
    const name = prompt('Enter preset name:');
    if (!name || !name.trim()) return;

    const trimmed = name.trim();
    const state = this.callbacks.getState();

    try {
      localStorage.setItem(`vc_preset_${trimmed}`, JSON.stringify(state));
      this.refreshList();

      // Select the newly saved preset
      for (let i = 0; i < this.select.options.length; i++) {
        if (this.select.options[i].value === trimmed) {
          this.select.selectedIndex = i;
          break;
        }
      }
    } catch (e) {
      console.error('Failed to save preset:', e);
    }
  }

  private deletePreset(): void {
    const name = this.select.value;
    if (!name) return;

    if (!confirm(`Delete preset "${name}"?`)) return;

    localStorage.removeItem(`vc_preset_${name}`);
    this.refreshList();
  }
}
