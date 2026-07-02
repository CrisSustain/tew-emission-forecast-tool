import { state, setReferenceBasis } from '../state.js';
import { has3yrAvgOption } from '../forecast.js';

export function renderBasisToggle(container, onChange) {
  const canUse3yr = has3yrAvgOption(state.currentYear, state.monthlyValues);
  container.innerHTML = '';
  const options = [
    { value: 'prior_year', label: 'Prior Year' },
    { value: '3yr_avg', label: '3-Year Average', disabled: !canUse3yr },
  ];
  for (const opt of options) {
    const btn = document.createElement('button');
    btn.textContent = opt.label;
    btn.disabled = !!opt.disabled;
    btn.className = state.referenceBasis === opt.value ? 'active' : '';
    btn.addEventListener('click', () => {
      setReferenceBasis(opt.value);
      onChange();
    });
    container.appendChild(btn);
  }
}
