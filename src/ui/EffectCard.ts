import { EffectDefinition } from '../types.js';

export class EffectCard {
  readonly element: HTMLElement;
  private def: EffectDefinition;
  private enabled = false;
  private params: Record<string, number> = {};

  constructor(def: EffectDefinition) {
    this.def = def;

    // Initialize param defaults
    for (const p of def.params) {
      this.params[p.key] = p.default;
    }

    this.element = this.build();
  }

  private build(): HTMLElement {
    const card = document.createElement('div');
    card.className = 'effect-card';
    card.dataset.effectId = this.def.id;
    card.style.setProperty('--effect-color', this.def.color);

    // Header row
    const header = document.createElement('div');
    header.className = 'effect-header';

    const emoji = document.createElement('span');
    emoji.className = 'effect-emoji';
    emoji.textContent = this.def.emoji;

    const name = document.createElement('span');
    name.className = 'effect-name';
    name.textContent = this.def.name;

    const toggle = document.createElement('label');
    toggle.className = 'toggle-switch';
    toggle.title = 'Toggle effect';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = false;

    const slider = document.createElement('span');
    slider.className = 'toggle-slider';

    toggle.appendChild(checkbox);
    toggle.appendChild(slider);

    checkbox.addEventListener('change', () => {
      this.enabled = checkbox.checked;
      this.updateCardState();
      card.dispatchEvent(new CustomEvent('effectToggle', {
        bubbles: true,
        detail: { id: this.def.id, enabled: this.enabled }
      }));
    });

    header.appendChild(emoji);
    header.appendChild(name);
    header.appendChild(toggle);
    card.appendChild(header);

    // Params section
    if (this.def.params.length > 0) {
      const paramsDiv = document.createElement('div');
      paramsDiv.className = 'effect-params';

      for (const param of this.def.params) {
        const knobContainer = document.createElement('div');
        knobContainer.className = 'knob-container';

        const knobLabel = document.createElement('span');
        knobLabel.className = 'knob-label';
        knobLabel.textContent = param.label;

        const knobEl = this.buildKnob(param.key, param.min, param.max, param.default, param.step);
        knobContainer.appendChild(knobEl);
        knobContainer.appendChild(knobLabel);
        paramsDiv.appendChild(knobContainer);
      }

      card.appendChild(paramsDiv);
    }

    return card;
  }

  private buildKnob(
    key: string,
    min: number,
    max: number,
    defaultVal: number,
    step: number
  ): SVGSVGElement {
    const size = 52;
    const cx = size / 2;
    const cy = size / 2;
    const r = 20;
    const startAngle = -135;
    const endAngle = 135;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.className.baseVal = 'knob';
    svg.dataset.key = key;

    // Background track arc
    const trackPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    trackPath.setAttribute('d', describeArc(cx, cy, r, startAngle, endAngle));
    trackPath.setAttribute('fill', 'none');
    trackPath.setAttribute('stroke', 'rgba(255,255,255,0.1)');
    trackPath.setAttribute('stroke-width', '4');
    trackPath.setAttribute('stroke-linecap', 'round');
    svg.appendChild(trackPath);

    // Value arc
    const valuePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    valuePath.setAttribute('fill', 'none');
    valuePath.setAttribute('stroke', this.def.color);
    valuePath.setAttribute('stroke-width', '4');
    valuePath.setAttribute('stroke-linecap', 'round');
    svg.appendChild(valuePath);

    // Center dot
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('cx', String(cx));
    dot.setAttribute('cy', String(cy));
    dot.setAttribute('r', '6');
    dot.setAttribute('fill', 'rgba(255,255,255,0.15)');
    dot.setAttribute('stroke', this.def.color);
    dot.setAttribute('stroke-width', '1.5');
    svg.appendChild(dot);

    // Indicator line
    const indicator = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    indicator.setAttribute('stroke', this.def.color);
    indicator.setAttribute('stroke-width', '2');
    indicator.setAttribute('stroke-linecap', 'round');
    svg.appendChild(indicator);

    // Value display text
    const valueText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    valueText.setAttribute('x', String(cx));
    valueText.setAttribute('y', String(cy + 4));
    valueText.setAttribute('text-anchor', 'middle');
    valueText.setAttribute('fill', 'rgba(255,255,255,0.7)');
    valueText.setAttribute('font-size', '8');
    valueText.setAttribute('font-family', 'monospace');
    svg.appendChild(valueText);

    const updateKnob = (value: number) => {
      const t = (value - min) / (max - min);
      const angle = startAngle + t * (endAngle - startAngle);

      // Update value arc
      if (t > 0) {
        valuePath.setAttribute('d', describeArc(cx, cy, r, startAngle, angle));
      } else {
        valuePath.setAttribute('d', '');
      }

      // Update indicator line
      const rad = (angle - 90) * (Math.PI / 180);
      const x1 = cx + Math.cos(rad) * 8;
      const y1 = cy + Math.sin(rad) * 8;
      const x2 = cx + Math.cos(rad) * (r - 4);
      const y2 = cy + Math.sin(rad) * (r - 4);
      indicator.setAttribute('x1', String(x1));
      indicator.setAttribute('y1', String(y1));
      indicator.setAttribute('x2', String(x2));
      indicator.setAttribute('y2', String(y2));

      // Format value display
      let displayVal: string;
      if (step >= 1) {
        displayVal = String(Math.round(value));
      } else if (step >= 0.01) {
        displayVal = value.toFixed(2);
      } else {
        displayVal = value.toFixed(4);
      }
      valueText.textContent = displayVal;
    };

    // Initial render
    updateKnob(defaultVal);

    // Drag interaction
    let isDragging = false;
    let dragStartY = 0;
    let dragStartValue = defaultVal;

    svg.addEventListener('pointerdown', (e: PointerEvent) => {
      isDragging = true;
      dragStartY = e.clientY;
      dragStartValue = this.params[key];
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    svg.addEventListener('pointermove', (e: PointerEvent) => {
      if (!isDragging) return;
      const deltaY = dragStartY - e.clientY; // drag up = increase
      const range = max - min;
      const sensitivity = range / 150; // full range over 150px drag
      let newValue = dragStartValue + deltaY * sensitivity;
      newValue = Math.round(newValue / step) * step;
      newValue = Math.max(min, Math.min(max, newValue));

      this.params[key] = newValue;
      updateKnob(newValue);

      svg.dispatchEvent(new CustomEvent('paramChange', {
        bubbles: true,
        detail: { id: this.def.id, key, value: newValue }
      }));
    });

    svg.addEventListener('pointerup', () => {
      isDragging = false;
    });

    svg.addEventListener('pointercancel', () => {
      isDragging = false;
    });

    // Double-click to reset
    svg.addEventListener('dblclick', () => {
      this.params[key] = defaultVal;
      updateKnob(defaultVal);
      svg.dispatchEvent(new CustomEvent('paramChange', {
        bubbles: true,
        detail: { id: this.def.id, key, value: defaultVal }
      }));
    });

    return svg;
  }

  private updateCardState(): void {
    if (this.enabled) {
      this.element.classList.add('active');
    } else {
      this.element.classList.remove('active');
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    const checkbox = this.element.querySelector('input[type="checkbox"]') as HTMLInputElement;
    if (checkbox) checkbox.checked = enabled;
    this.updateCardState();
  }

  setParam(key: string, value: number): void {
    this.params[key] = value;
    const knob = this.element.querySelector(`svg[data-key="${key}"]`) as SVGSVGElement | null;
    if (knob) {
      // Trigger a synthetic update by simulating a param change
      const paramDef = this.def.params.find(p => p.key === key);
      if (paramDef) {
        // Re-build the knob visuals by dispatching to internal update
        // We'll update the value text and arc directly
        this.updateKnobDisplay(knob, key, value);
      }
    }
  }

  private updateKnobDisplay(svg: SVGSVGElement, key: string, value: number): void {
    const paramDef = this.def.params.find(p => p.key === key);
    if (!paramDef) return;

    const { min, max, step } = paramDef;
    const size = 52;
    const cx = size / 2;
    const cy = size / 2;
    const r = 20;
    const startAngle = -135;
    const endAngle = 135;
    const t = (value - min) / (max - min);
    const angle = startAngle + t * (endAngle - startAngle);

    const valuePath = svg.querySelectorAll('path')[1] as SVGPathElement;
    if (valuePath) {
      if (t > 0) {
        valuePath.setAttribute('d', describeArc(cx, cy, r, startAngle, angle));
      } else {
        valuePath.setAttribute('d', '');
      }
    }

    const indicator = svg.querySelector('line') as SVGLineElement;
    if (indicator) {
      const rad = (angle - 90) * (Math.PI / 180);
      const x1 = cx + Math.cos(rad) * 8;
      const y1 = cy + Math.sin(rad) * 8;
      const x2 = cx + Math.cos(rad) * (r - 4);
      const y2 = cy + Math.sin(rad) * (r - 4);
      indicator.setAttribute('x1', String(x1));
      indicator.setAttribute('y1', String(y1));
      indicator.setAttribute('x2', String(x2));
      indicator.setAttribute('y2', String(y2));
    }

    const valueText = svg.querySelector('text') as SVGTextElement;
    if (valueText) {
      let displayVal: string;
      if (step >= 1) {
        displayVal = String(Math.round(value));
      } else if (step >= 0.01) {
        displayVal = value.toFixed(2);
      } else {
        displayVal = value.toFixed(4);
      }
      valueText.textContent = displayVal;
    }
  }

  getParams(): Record<string, number> {
    return { ...this.params };
  }

  isEnabled(): boolean {
    return this.enabled;
  }
}

// SVG arc helper
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg - 90) * (Math.PI / 180);
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}
