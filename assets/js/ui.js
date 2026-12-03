// Small helpers shared by every page with a form or a destructive action.

// Runs `task` once at a time for a button. While it runs the button keeps
// keyboard focus (aria-disabled, not disabled), shows `busyLabel`, and holds
// its width so neighbouring elements do not move.
async function withBusy(button, busyLabel, task) {
  if (button.getAttribute('aria-disabled') === 'true') return undefined;
  const idleLabel = button.textContent;
  button.style.minWidth = `${button.offsetWidth}px`;
  button.setAttribute('aria-disabled', 'true');
  button.textContent = busyLabel;
  try {
    return await task();
  } finally {
    button.removeAttribute('aria-disabled');
    button.textContent = idleLabel;
    button.style.minWidth = '';
  }
}

// Hold-to-confirm: any element with [data-hold] must be held for 1.2 s
// (pointer, or Space / Enter) before it fires a bubbling "hold-confirm" event.
// Releasing early cancels. This replaces confirm() for deletes.
(function holdToConfirm() {
  const HOLD_MS = 1200;
  let active = null;

  function start(el) {
    if (active) return;
    el.classList.add('holding');
    active = { el, timer: setTimeout(() => {
      const target = active.el;
      stop();
      target.dispatchEvent(new CustomEvent('hold-confirm', { bubbles: true }));
    }, HOLD_MS) };
  }

  function stop() {
    if (!active) return;
    clearTimeout(active.timer);
    active.el.classList.remove('holding');
    active = null;
  }

  document.addEventListener('pointerdown', (event) => {
    const el = event.target.closest('[data-hold]');
    if (el && event.button === 0) start(el);
  });
  ['pointerup', 'pointercancel'].forEach((type) => document.addEventListener(type, stop, true));
  document.addEventListener('pointerleave', (event) => {
    if (active && event.target === active.el) stop();
  }, true);
  document.addEventListener('keydown', (event) => {
    const el = event.target.closest?.('[data-hold]');
    if (el && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      if (!event.repeat) start(el);
    }
  });
  document.addEventListener('keyup', stop);
  document.addEventListener('blur', stop, true);
  document.addEventListener('contextmenu', (event) => {
    if (event.target.closest('[data-hold]')) event.preventDefault();
  });
})();

// --- Forms: validate on blur or submit first; only re-check while typing once
// a field has already shown an error. Forms opt in with data-validate (and
// novalidate, so the browser's own bubbles do not fight these messages).

function fieldMessage(field) {
  if (field.dataset.match) {
    const other = field.form.elements[field.dataset.match];
    if (field.value && other && field.value !== other.value) return 'Passwords do not match.';
  }
  if (field.validity.valueMissing) return 'Fill in this field.';
  if (field.validity.typeMismatch && field.type === 'email') return 'Enter a full email address.';
  if (field.validity.tooShort) return `Use at least ${field.minLength} characters.`;
  return field.validationMessage || '';
}

function showFieldError(field, message) {
  let note = field.parentElement.querySelector(`[data-error-for="${field.id}"]`);
  if (!message) {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
    note?.remove();
    return;
  }
  if (!note) {
    note = document.createElement('p');
    note.className = 'field-error';
    note.id = `${field.id}-error`;
    note.dataset.errorFor = field.id;
    field.insertAdjacentElement('afterend', note);
  }
  note.textContent = message;
  field.setAttribute('aria-invalid', 'true');
  field.setAttribute('aria-describedby', note.id);
}

function checkField(field) {
  if (field.type === 'email') field.value = field.value.trim();
  const message = fieldMessage(field);
  showFieldError(field, message);
  return !message;
}

// Checks every field, shows all messages, focuses the first bad one.
function validateForm(form) {
  const fields = Array.from(form.elements).filter((el) => el.willValidate && el.name !== undefined && el.id);
  const bad = fields.filter((field) => {
    field.dataset.touched = 'true';
    return !checkField(field);
  });
  bad[0]?.focus();
  return bad.length === 0;
}

document.addEventListener('focusout', (event) => {
  const field = event.target;
  if (field.form?.hasAttribute('data-validate') && field.id && field.willValidate) {
    field.dataset.touched = 'true';
    checkField(field);
  }
});
document.addEventListener('input', (event) => {
  const field = event.target;
  if (field.form?.hasAttribute('data-validate') && field.dataset.touched && field.getAttribute('aria-invalid')) {
    checkField(field);
  }
});
