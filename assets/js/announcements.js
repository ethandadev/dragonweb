function renderAnnouncement(a) {
  const card = document.createElement('div');
  card.className = 'announcement-card';

  const profile = document.createElement('div');
  profile.className = 'profile-container';
  const avatar = document.createElement('span');
  avatar.className = 'avatar';
  avatar.textContent = a.author.trim().charAt(0).toUpperCase();
  const author = document.createElement('strong');
  author.textContent = a.author;
  const date = document.createElement('span');
  date.className = 'announcement-date';
  date.textContent = new Date(a.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  profile.append(avatar, author, date);

  const title = document.createElement('p');
  title.className = 'announcement-message-title';
  title.textContent = a.title;
  const content = document.createElement('p');
  content.className = 'announcement-message-content';
  content.textContent = a.content;

  card.append(profile, title, content);
  return card;
}

async function loadAnnouncements() {
  const container = document.getElementById('announcementscards');
  const status = document.getElementById('announcements-empty');
  status.replaceChildren('Loading announcements…');
  try {
    const res = await fetch('/api/announcements');
    if (!res.ok) throw new Error('bad status');
    const list = await res.json();
    if (!list.length) {
      status.textContent = 'No announcements yet. New ones will show up here when they are posted.';
      return;
    }
    status.remove();
    list.forEach((a) => container.appendChild(renderAnnouncement(a)));
  } catch (err) {
    const retry = document.createElement('button');
    retry.className = 'cta-button';
    retry.type = 'button';
    retry.textContent = 'Try again';
    retry.addEventListener('click', loadAnnouncements);
    status.replaceChildren('Could not load announcements.', document.createElement('br'), retry);
  }
}

document.addEventListener('DOMContentLoaded', loadAnnouncements);
