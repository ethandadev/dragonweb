const signupForm = document.getElementById('signup-form');

// Unsaved details: warn before leaving the page part-way through.
window.addEventListener('beforeunload', (event) => {
  if (!signupForm.dataset.done && Array.from(signupForm.elements).some((el) => el.id && el.type !== 'password' && el.value.trim())) {
    event.preventDefault();
  }
});

signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const errorEl = document.getElementById('error-message');
  errorEl.classList.add('hidden');
  errorEl.textContent = '';

  const grade = document.querySelector('input[name="grade"]:checked')?.value;
  const valid = validateForm(signupForm);
  if (!grade) {
    errorEl.textContent = 'Choose your grade.';
    errorEl.classList.remove('hidden');
    return;
  }
  if (!valid) return;

  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  await withBusy(document.getElementById('signup-submit'), 'Creating account…', async () => {
    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, grade }),
      });
      const data = await res.json();

      if (!res.ok) {
        errorEl.textContent = data.error || 'Something went wrong.';
        errorEl.classList.remove('hidden');
        return;
      }

      signupForm.dataset.done = 'true';
      window.location.href = 'studentstuff.html';
    } catch (err) {
      errorEl.textContent = 'Could not reach the server. Try again.';
      errorEl.classList.remove('hidden');
    }
  });
});
