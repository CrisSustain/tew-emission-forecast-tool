import { checkAccessCode, setSession } from '../api.js';

export function initGate(onSuccess) {
  const form = document.getElementById('gate-form');
  const errorEl = document.getElementById('gate-error');
  const codeInput = document.getElementById('gate-code');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.hidden = true;
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    try {
      const { token, role } = await checkAccessCode(codeInput.value.trim());
      setSession(token, role);
      onSuccess(role);
    } catch (err) {
      errorEl.textContent = err.statusCode === 401 ? 'Invalid code. Please try again.' : 'Connection error. Please try again.';
      errorEl.hidden = false;
      codeInput.value = '';
      codeInput.focus();
    } finally {
      submitBtn.disabled = false;
    }
  });
}
