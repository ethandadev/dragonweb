const $ = (id) => document.getElementById(id);

function showError(el, msg) {
  el.textContent = msg;
  el.classList.remove('hidden');
}

function row(main, sub, extra) {
  const r = document.createElement('div');
  r.className = 'dash-row';
  const text = document.createElement('div');
  text.className = 'dash-row-text';
  const strong = document.createElement('strong');
  strong.textContent = main;
  const small = document.createElement('small');
  small.textContent = sub;
  text.append(strong, small);
  r.append(text);
  if (extra) r.append(extra);
  return r;
}

function empty(msg) {
  const p = document.createElement('p');
  p.className = 'dash-empty';
  p.textContent = msg;
  return p;
}

// Shown in place of a list that failed to load, with a working retry.
function failed(message, retry) {
  const box = document.createElement('p');
  box.className = 'dash-error';
  box.setAttribute('role', 'alert');
  const retryButton = document.createElement('button');
  retryButton.className = 'nav-btn';
  retryButton.type = 'button';
  retryButton.textContent = 'Try again';
  retryButton.addEventListener('click', retry);
  box.append(`${message} `, retryButton);
  return box;
}

function holdDelete(label, path, title) {
  const button = document.createElement('button');
  button.className = 'dash-delete';
  button.type = 'button';
  button.dataset.hold = '';
  button.textContent = label;
  button.setAttribute('aria-label', `Hold to delete ${title}`);
  button.addEventListener('hold-confirm', async () => {
    const res = await fetch(path, { method: 'DELETE' }).catch(() => null);
    if (res?.ok) refresh();
    else button.textContent = 'Failed, hold to retry';
  });
  return button;
}

async function loadStats() {
  const users = $('recent-users');
  let res;
  try {
    res = await fetch('/api/admin/stats');
  } catch (err) {
    users.replaceChildren(failed('Could not load stats.', loadStats));
    return;
  }
  if (!res.ok) return showLogin();
  const s = await res.json();
  $('stat-users').textContent = s.totalUsers;
  $('stat-new').textContent = s.newUsersThisWeek;
  $('stat-ann').textContent = s.totalAnnouncements;
  $('stat-views').textContent = s.announcementViews;
  $('stat-posts').textContent = s.totalPosts;

  users.replaceChildren();
  if (!s.recentUsers.length) {
    users.append(empty('No one has signed up yet.'));
    return;
  }
  s.recentUsers.forEach((u) =>
    users.append(row(u.name, [u.email, u.grade && `Grade ${u.grade}`, new Date(u.createdAt).toLocaleDateString()].filter(Boolean).join(' · ')))
  );
}

async function loadAnnouncements() {
  const box = $('announce-list');
  let list;
  try {
    const res = await fetch('/api/admin/announcements');
    if (!res.ok) return showLogin();
    list = await res.json();
  } catch (err) {
    box.replaceChildren(failed('Could not load announcements.', loadAnnouncements));
    return;
  }
  box.replaceChildren();
  if (!list.length) {
    box.append(empty('No announcements yet. Post one with the form above.'));
    return;
  }
  list.forEach((a) => {
    const del = holdDelete('Hold to delete', `/api/admin/announcements/${a.id}`, `the announcement ${a.title}`);
    box.append(row(a.title, `${a.author} · ${new Date(a.createdAt).toLocaleDateString()}`, del));
  });
}

async function loadPosts() {
  const list = $('post-list');
  let posts;
  try {
    const response = await fetch('/api/admin/posts');
    if (!response.ok) return showLogin();
    posts = await response.json();
  } catch (err) {
    list.replaceChildren(failed('Could not load forum posts.', loadPosts));
    return;
  }
  list.replaceChildren();
  if (!posts.length) {
    list.append(empty('No forum posts yet.'));
    return;
  }

  posts.forEach((post) => {
    const deleteButton = holdDelete('Hold to delete post', `/api/admin/posts/${post.id}`, `the post ${post.title} and its replies`);
    list.append(row(post.title, `${post.author.name} · ${post.category} · ${post.replies.length} replies`, deleteButton));
  });
}

function refresh() {
  loadStats();
  loadAnnouncements();
  loadPosts();
}

function showDash() {
  $('login-section').classList.add('hidden');
  $('dash-section').classList.remove('hidden');
  refresh();
}

function showLogin() {
  $('dash-section').classList.add('hidden');
  $('login-section').classList.remove('hidden');
}

// Runs a POST for a form and returns the response, or shows why it failed.
async function post(path, body, errorEl) {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) return res;
    showError(errorEl, (await res.json().catch(() => null))?.error || 'Something went wrong.');
  } catch (err) {
    showError(errorEl, 'Could not reach the server. Try again.');
  }
  return null;
}

$('admin-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(e.target)) return;
  $('login-error').classList.add('hidden');
  await withBusy($('login-submit'), 'Logging in…', async () => {
    const res = await post('/api/admin/login', { username: $('username').value.trim(), password: $('password').value }, $('login-error'));
    if (res) {
      $('password').value = '';
      showDash();
    }
  });
});

$('announce-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm(e.target)) return;
  $('announce-error').classList.add('hidden');
  await withBusy($('announce-submit'), 'Posting…', async () => {
    const res = await post('/api/admin/announcements', {
      title: $('a-title').value.trim(),
      author: $('a-author').value.trim(),
      content: $('a-content').value.trim(),
    }, $('announce-error'));
    if (res) {
      $('a-title').value = '';
      $('a-content').value = '';
      refresh();
    }
  });
});

// Warn before leaving with an announcement half written.
window.addEventListener('beforeunload', (event) => {
  if ($('a-title').value.trim() || $('a-content').value.trim()) event.preventDefault();
});

$('admin-logout').addEventListener('click', async () => {
  await fetch('/api/admin/logout', { method: 'POST' });
  showLogin();
});

fetch('/api/admin/me').then((r) => (r.ok ? showDash() : showLogin()));
