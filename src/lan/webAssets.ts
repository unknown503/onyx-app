// Browser UI served by the LAN server. Inlined as strings because React Native cannot read
// bundled html/css/js files at runtime. The client JS avoids backticks and `${` on purpose.

export const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Onyx</title>
<link rel="stylesheet" href="/assets/styles.css">
</head>
<body>
<div id="app"></div>
<script src="/assets/app.js"></script>
</body>
</html>
`;

export const stylesCss = `
:root {
  --bg: #141417; --elevated: #1a1a1e; --surface: #202025; --surface-alt: #292930;
  --line: #34343d; --text: #e6e6eb; --dim: #b4b4bf; --faint: #9494a0;
  --accent: #8b7ae8; --accent-soft: #b4a9f2; --on-accent: #141417; --danger: #e5707a;
}
* { box-sizing: border-box; }
html, body { margin: 0; background: var(--bg); color: var(--text);
  font: 15px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
button, input { font: inherit; color: inherit; }
.wrap { max-width: 1100px; margin: 0 auto; padding: 20px 16px 0; height: 100vh; height: 100dvh;
  display: flex; flex-direction: column; }
.top { flex: none; }
.pane { overflow-y: auto; min-height: 0; overscroll-behavior: contain; }
.back { display: none; margin-bottom: 12px; }
.eyebrow { color: var(--faint); font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; }
h1 { margin: 4px 0 16px; font-size: 28px; }
.bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 12px; }
.bar .grow { flex: 1 1 200px; }
input[type="text"], input[type="search"], input[type="password"], input[type="tel"] {
  width: 100%; background: var(--surface); border: 1px solid var(--line); border-radius: 10px;
  padding: 10px 12px; outline: none; }
input:focus { border-color: var(--accent); }
.btn { background: var(--surface-alt); border: 1px solid var(--line); border-radius: 10px;
  padding: 9px 14px; cursor: pointer; }
.btn:hover { border-color: var(--accent); }
.btn.primary { background: var(--accent); color: var(--on-accent); border-color: var(--accent); font-weight: 600; }
.btn:disabled { opacity: 0.5; cursor: default; }
.grid { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
  gap: 16px; padding-bottom: 16px; }
@media (max-width: 720px) {
  .wrap { padding: 12px 12px 0; }
  h1 { font-size: 22px; margin-bottom: 10px; }
  .grid { grid-template-columns: minmax(0, 1fr); padding-bottom: 12px; }
  .preview-col { display: none; }
  .wrap.detail .list-col { display: none; }
  .wrap.detail .preview-col { display: block; }
  .wrap.detail .top { display: none; }
  .wrap.detail .back { display: inline-block; }
}
.list { display: flex; flex-direction: column; gap: 8px; }
.item { background: var(--surface); border: 1px solid var(--line); border-radius: 12px;
  padding: 12px 14px; cursor: pointer; text-align: left; width: 100%; }
.item:hover, .item.active { border-color: var(--accent); }
.item .title { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.item .meta { color: var(--faint); font-size: 13px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.chip { background: var(--surface-alt); border-radius: 999px; padding: 1px 8px; font-size: 12px; color: var(--accent-soft); }
.preview { background: var(--elevated); border: 1px solid var(--line); border-radius: 12px; padding: 16px; min-width: 0; }
.preview h2 { margin: 0 0 4px; font-size: 20px; overflow-wrap: anywhere; }
.preview pre { white-space: pre-wrap; overflow-wrap: anywhere; margin: 12px 0; font: 14px/1.55 ui-monospace, Menlo, Consolas, monospace; color: var(--dim); }
.panel { background: var(--elevated); border: 1px solid var(--line); border-radius: 12px; padding: 14px; margin-bottom: 12px; }
.panel label { margin-right: 14px; }
.empty, .note { color: var(--faint); }
.error { color: var(--danger); }
.login { max-width: 360px; margin: 14vh auto 0; text-align: center; }
.login input { text-align: center; font-size: 28px; letter-spacing: 0.4em; margin: 16px 0; }
`;

export const appJs = String.raw`
(function () {
  'use strict';
  var TOKEN_KEY = 'onyx-token';
  var token = sessionStorage.getItem(TOKEN_KEY);
  var notes = [];
  var selectedId = null;
  var query = '';
  var refreshView = null;
  var detailOpen = false;
  var listScroll = 0;
  var app = document.getElementById('app');

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (key === 'class') node.className = value;
        else if (key === 'text') node.textContent = value;
        else if (key.slice(0, 2) === 'on') node.addEventListener(key.slice(2), value);
        else node.setAttribute(key, value);
      });
    }
    (children || []).forEach(function (child) { if (child) node.appendChild(child); });
    return node;
  }

  function mount(node) {
    app.textContent = '';
    app.appendChild(node);
  }

  function api(path, options) {
    options = options || {};
    var headers = options.headers || {};
    if (token) headers['Authorization'] = 'Bearer ' + token;
    return fetch(path, { method: options.method || 'GET', headers: headers, body: options.body })
      .then(function (res) {
        if (res.status === 401 && token) {
          lock('Session ended. Enter the PIN again.');
          throw new Error('Session ended');
        }
        return res;
      });
  }

  function lock(message) {
    token = null;
    sessionStorage.removeItem(TOKEN_KEY);
    showLogin(message);
  }

  function download(name, text, type) {
    var url = URL.createObjectURL(new Blob([text], { type: type }));
    var link = el('a', { href: url, download: name });
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function fileName(title) {
    var clean = title.replace(/[\\/:*?"<>|]+/g, '').trim();
    return (clean || 'note') + '.md';
  }

  function formatDate(iso) {
    var date = new Date(iso);
    return isNaN(date.getTime()) ? '' : date.toLocaleString();
  }

  /* ---------- login ---------- */

  function showLogin(message) {
    var status = el('div', { class: message ? 'error' : 'note', text: message || '' });
    var input = el('input', { type: 'tel', inputmode: 'numeric', maxlength: '4', autocomplete: 'off', placeholder: '----' });
    var submit = el('button', { class: 'btn primary', type: 'submit', text: 'Unlock' });
    var form = el('form', { class: 'login' }, [
      el('div', { class: 'eyebrow', text: 'Onyx · LAN sharing' }),
      el('h1', { text: 'Enter PIN' }),
      el('div', { class: 'note', text: 'The PIN is shown on your phone.' }),
      input, submit, status
    ]);
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      submit.disabled = true;
      fetch('/api/v1/auth', { method: 'POST', body: JSON.stringify({ pin: input.value.trim() }) })
        .then(function (res) {
          return res.json().then(function (data) { return { res: res, data: data }; });
        })
        .then(function (result) {
          if (result.res.ok) {
            token = result.data.token;
            sessionStorage.setItem(TOKEN_KEY, token);
            loadNotes();
            return;
          }
          var wait = result.res.headers.get('Retry-After');
          status.className = 'error';
          status.textContent = result.res.status === 429
            ? 'Too many attempts. Try again in ' + (wait || '60') + ' s.'
            : 'Wrong PIN.';
          input.value = '';
          submit.disabled = false;
        })
        .catch(function () {
          status.className = 'error';
          status.textContent = 'Cannot reach Onyx. Is sharing still on?';
          submit.disabled = false;
        });
    });
    mount(form);
    input.focus();
  }

  /* ---------- notes ---------- */

  function loadNotes() {
    api('/api/v1/notes')
      .then(function (res) { return res.json(); })
      .then(function (data) {
        notes = data;
        if (!notes.some(function (note) { return note.id === selectedId; })) selectedId = null;
        detailOpen = false;
        showNotes();
      })
      .catch(function () {});
  }

  function visibleNotes() {
    var term = query.trim().toLowerCase();
    return notes.filter(function (note) {
      return !term || note.title.toLowerCase().indexOf(term) !== -1;
    });
  }

  function showNotes() {
    var search = el('input', { type: 'search', class: 'grow', placeholder: 'Search by title', value: query });
    var listBox = el('div', { class: 'list pane list-col' });
    var previewBox = el('div', { class: 'pane preview-col' });
    var wrap = el('div', { class: 'wrap' });
    var importBox = el('div');

    function renderList() {
      listBox.textContent = '';
      var shown = visibleNotes();
      if (!shown.length) {
        listBox.appendChild(el('div', { class: 'empty', text: notes.length ? 'No notes match.' : 'No notes yet.' }));
      }
      shown.forEach(function (note) {
        var meta = el('div', { class: 'meta' }, [
          note.pinned ? el('span', { text: 'Pinned' }) : null,
          note.folderName ? el('span', { class: 'chip', text: note.folderName }) : null,
          el('span', { text: formatDate(note.updatedAt) })
        ]);
        listBox.appendChild(el('button', {
          class: 'item' + (note.id === selectedId ? ' active' : ''),
          type: 'button',
          onclick: function () { listScroll = listBox.scrollTop; selectedId = note.id; detailOpen = true; refreshView(); previewBox.scrollTop = 0; }
        }, [el('div', { class: 'title', text: note.title || 'Untitled' }), meta]));
      });
    }

    function renderPreview() {
      previewBox.textContent = '';
      var note = notes.filter(function (candidate) { return candidate.id === selectedId; })[0];
      if (!note) {
        previewBox.appendChild(el('div', { class: 'preview empty', text: 'Select a note to preview it.' }));
        return;
      }
      previewBox.appendChild(el('div', { class: 'preview' }, [
        el('button', { class: 'btn back', type: 'button', text: '\u2190 Back', onclick: function () { detailOpen = false; refreshView(); listBox.scrollTop = listScroll; } }),
        el('h2', { text: note.title || 'Untitled' }),
        el('div', { class: 'meta note', text: formatDate(note.updatedAt) + (note.folderName ? ' · ' + note.folderName : '') }),
        el('pre', { text: note.body }),
        el('button', {
          class: 'btn', type: 'button', text: 'Download .md',
          onclick: function () { download(fileName(note.title), note.body, 'text/markdown'); }
        })
      ]));
    }

    search.addEventListener('input', function () { query = search.value; renderList(); });

    var importButton = el('button', { class: 'btn', type: 'button', text: 'Import', onclick: function () {
      if (importBox.firstChild) { importBox.textContent = ''; return; }
      importBox.appendChild(buildImportPanel());
    } });
    var backupButton = el('button', { class: 'btn', type: 'button', text: 'Download backup', onclick: function () {
      api('/api/v1/backup').then(function (res) { return res.text(); }).then(function (text) {
        download('onyx-backup-' + new Date().toISOString().slice(0, 10) + '.json', text, 'application/json');
      }).catch(function () {});
    } });
    var lockButton = el('button', { class: 'btn', type: 'button', text: 'Lock', onclick: function () { lock(''); } });

    [
      el('div', { class: 'top' }, [
        el('div', { class: 'eyebrow', text: 'Onyx · LAN sharing' }),
        el('h1', { text: 'Your notes' }),
        el('div', { class: 'bar' }, [search, backupButton, importButton, lockButton]),
        importBox
      ]),
      el('div', { class: 'grid' }, [listBox, previewBox])
    ].forEach(function (child) { wrap.appendChild(child); });
    mount(wrap);
    refreshView = function () {
      wrap.classList.toggle('detail', detailOpen && selectedId !== null);
      renderList();
      renderPreview();
    };
    refreshView();
  }

  /* ---------- import ---------- */

  function buildImportPanel() {
    var files = el('input', { type: 'file', multiple: 'multiple', accept: '.md,.markdown,.txt,.json' });
    var skip = el('input', { type: 'radio', name: 'conflict', value: 'skip', checked: 'checked' });
    var copy = el('input', { type: 'radio', name: 'conflict', value: 'copy' });
    var result = el('div', { class: 'note' });
    var go = el('button', { class: 'btn primary', type: 'button', text: 'Import files' });

    function send(payload) {
      return api('/api/v1/import', { method: 'POST', body: JSON.stringify(payload) }).then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok) throw new Error(data.error || ('Error ' + res.status));
          return data;
        }, function () { throw new Error('Error ' + res.status); });
      });
    }

    go.addEventListener('click', function () {
      var chosen = Array.prototype.slice.call(files.files);
      if (!chosen.length) { result.textContent = 'Choose at least one file.'; return; }
      var onConflict = copy.checked ? 'copy' : 'skip';
      go.disabled = true;
      result.className = 'note';
      result.textContent = 'Importing...';
      Promise.all(chosen.map(function (file) {
        return file.text().then(function (text) { return { name: file.name, text: text }; });
      })).then(function (read) {
        var markdown = [];
        var jobs = [];
        read.forEach(function (file) {
          if (/\.json$/i.test(file.name)) {
            var backup;
            try { backup = JSON.parse(file.text); } catch (e) { jobs.push(Promise.reject(new Error(file.name + ': not valid JSON'))); return; }
            jobs.push(send({ onConflict: onConflict, backup: backup }));
          } else {
            markdown.push({ title: file.name.replace(/\.(md|markdown|txt)$/i, ''), body: file.text });
          }
        });
        if (markdown.length) jobs.push(send({ onConflict: onConflict, notes: markdown }));
        return Promise.all(jobs);
      }).then(function (results) {
        var added = 0, skipped = 0;
        results.forEach(function (item) { added += item.added; skipped += item.skipped; });
        result.textContent = added + ' added, ' + skipped + ' skipped.';
        files.value = '';
        loadNotesQuiet();
      }).catch(function (error) {
        result.className = 'error';
        result.textContent = error.message;
      }).then(function () { go.disabled = false; });
    });

    return el('div', { class: 'panel' }, [
      el('div', { class: 'bar' }, [files]),
      el('div', { class: 'bar' }, [
        el('label', {}, [skip, el('span', { text: ' Skip duplicates' })]),
        el('label', {}, [copy, el('span', { text: ' Import duplicates as copies' })])
      ]),
      el('div', { class: 'bar' }, [go]),
      result
    ]);
  }

  function loadNotesQuiet() {
    api('/api/v1/notes').then(function (res) { return res.json(); }).then(function (data) {
      notes = data;
      if (refreshView) refreshView();
    }).catch(function () {});
  }

  if (token) loadNotes(); else showLogin('');
})();
`;
