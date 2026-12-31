function ensureClientToastContainer() {
  if (typeof document === 'undefined') return null;
  let container = document.getElementById('sa-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'sa-toast-container';
    container.style.cssText =
      'position:fixed;top:18px;right:18px;z-index:99999;display:flex;flex-direction:column;gap:8px;max-width:380px;pointer-events:none;';
    document.body.appendChild(container);
  }
  return container;
}

export const showToast = (message, type = 'info', duration = 3500) => {
  if (!message || typeof document === 'undefined') return;
  const container = ensureClientToastContainer();
  if (!container) return;
  const palette = {
    success: { bg: '#ecfdf5', border: '#6ee7b7', text: '#065f46' },
    error: { bg: '#fff1f2', border: '#fda4af', text: '#9f1239' },
    warning: { bg: '#fffbeb', border: '#fcd34d', text: '#92400e' },
    info: { bg: '#eff6ff', border: '#93c5fd', text: '#1e3a8a' },
  }[type] || { bg: '#eff6ff', border: '#93c5fd', text: '#1e3a8a' };

  const toast = document.createElement('div');
  toast.style.cssText = `background:${palette.bg};border:1px solid ${palette.border};color:${palette.text};padding:11px 14px;border-radius:12px;font-size:12px;font-weight:700;box-shadow:0 10px 25px rgba(15,23,42,0.12);pointer-events:auto;transition:opacity 0.2s ease;`;
  toast.textContent = String(message);
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 220);
  }, duration);
};

export const toastSuccess = (message) => showToast(message, 'success', 3200);
export const toastError = (message) => {
  if (message) {
    console.warn('[App Error]:', message);
    showToast(message, 'error', 4500);
  }
};
export const toastInfo = (message) => showToast(message, 'info', 3000);
export const toastWarning = (message) => showToast(message, 'warning', 3600);

export const confirmDialog = ({
  title = 'Are you sure?',
  text = 'This action cannot be undone.',
}) => {
  const message = title ? `${title}\n${text}` : text;
  return Promise.resolve(window.confirm(message));
};

export default {
  showToast,
  toastSuccess,
  toastError,
  toastInfo,
  toastWarning,
  confirmDialog,
};
