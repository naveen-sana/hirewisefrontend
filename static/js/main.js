// Small helper scripts for HireWise AI

// 1) Hide success/info alerts after 6 seconds
document.querySelectorAll('.alert-success, .alert-info').forEach(function (el) {
  setTimeout(function () { bootstrap.Alert.getOrCreateInstance(el).close(); }, 6000);
});

// 2) Ask "Are you sure?" before dangerous actions (buttons with data-confirm="message")
document.querySelectorAll('[data-confirm]').forEach(function (el) {
  el.addEventListener('click', function (e) {
    if (!confirm(el.getAttribute('data-confirm'))) e.preventDefault();
  });
});

// 3) Check files in the browser before uploading (the server checks again for safety)
var fileInput = document.getElementById('resumes');
if (fileInput) {
  fileInput.addEventListener('change', function () {
    var bad = [];
    Array.from(fileInput.files).forEach(function (f) {
      var ok = /\.(pdf|docx)$/i.test(f.name) && f.size <= 5 * 1024 * 1024;
      if (!ok) bad.push(f.name);
    });
    var box = document.getElementById('file-warning');
    if (bad.length) { box.textContent = 'These files are not allowed (PDF/DOCX up to 5 MB only): ' + bad.join(', '); box.classList.remove('d-none'); }
    else { box.classList.add('d-none'); }
  });
}

// 4) Job drop-down on the results page: go to the chosen job
var jobSelect = document.getElementById('job-switch');
if (jobSelect) { jobSelect.addEventListener('change', function () { window.location = jobSelect.value; }); }
