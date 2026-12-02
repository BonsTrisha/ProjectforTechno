
(function () {
  'use strict';

  var picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = '.txt,.md,text/plain,text/markdown';
  picker.className = 'hidden';
  document.body.appendChild(picker);

  function acct() { return window.RealmAccount || null; }

  function start() {
    var A = acct();
    if (!A || !A.current()) { toast('Log in to upload a reviewer.'); if (A) A.openAccount(); return; }
    if (!editorCat || !getCategory(editorCat)) { toast('Pick a category first.'); return; }
    if (A.uploadsLeft() <= 0) { toast('No uploads left. Get an upload pack in the store (₱49).'); A.openStore('uploads'); return; }
    picker.value = '';
    picker.click();
  }

  picker.addEventListener('change', function () {
    var file = picker.files && picker.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) { toast('That file is too big (max 500 KB of text).'); return; }
    var reader = new FileReader();
    reader.onload = function () { preview(file.name, String(reader.result || '')); };
    reader.onerror = function () { toast('Could not read that file.'); };
    reader.readAsText(file);
  });

  function preview(name, text) {
    var cat = getCategory(editorCat), A = acct();
    var res = parsePastedQuestions(text);
    var body = el('div', 'form');
    var box = el('div', 'reviewer-preview');
    box.appendChild(el('p', 'reviewer-count', res.out.length + ' question' + (res.out.length === 1 ? '' : 's') + ' found in ' + name));
    if (res.errors.length) {
      box.appendChild(el('p', null, res.errors.length + ' skipped:'));
      res.errors.slice(0, 5).forEach(function (e) { box.appendChild(el('p', 'microcopy', e)); });
    }
    body.append(el('p', null, 'Adding to "' + (cat.fullName || cat.name) + '". Uploads left: ' + A.uploadsLeft() + ' (this will use 1).'), box);

    if (!res.out.length) {
      body.appendChild(el('p', null, 'Nothing usable. Use the PASTE MANY format: question, options A-D, then "Answer:". Separate questions with a blank line. PDF files are not supported; copy the text into a .txt file.'));
      openModal('Upload reviewer', body, [{ label: 'OK', primary: true }]);
      return;
    }
    openModal('Upload reviewer', body, [
      {
        label: 'ADD ' + res.out.length + ' (USE 1 UPLOAD)', primary: true,
        onClick: function () {
          if (!A.useUpload()) { toast('No uploads left.'); return; }
          res.out.forEach(function (q) { saveQuestion(Object.assign({}, q, { cat: cat.id })); });
          renderEditor();
          toast('Added ' + res.out.length + ' questions. Uploads left: ' + A.uploadsLeft());
        }
      },
      { label: 'CANCEL' }
    ]);
  }

  document.querySelectorAll('.upload-reviewer').forEach(function (b) { b.addEventListener('click', start); });
})();
