// Client-side interactive state & rendering for HireWise AI static frontend
(function () {
  const STORAGE_KEY = 'hirewise_demo_v1';

  const DEFAULT_DATA = {
    recruiter: { name: 'Demo Recruiter', email: 'recruiter@hirewise.ai', loggedIn: true },
    jobs: [
      {
        id: 1,
        title: 'Python Developer',
        required_skills: 'python, flask, sql, git, html, rest api',
        qualifications: 'B.Tech / B.E. in Computer Science or equivalent',
        description: 'Build backend web services with Python and Flask, design SQL schemas, integrate REST APIs, and collaborate using Git.'
      },
      {
        id: 2,
        title: 'Frontend Developer',
        required_skills: 'html, css, javascript, bootstrap, git, rest api',
        qualifications: 'Any Bachelor degree with strong web UI portfolio',
        description: 'Develop responsive web pages with HTML5, CSS3, Bootstrap 5, and JavaScript consuming REST APIs.'
      }
    ],
    candidates: [
      {
        id: 1,
        name: 'Aarav Sharma',
        filename: 'Aarav_Sharma.docx',
        email: 'aarav.sharma@example.com',
        phone: '+91 98765 43210',
        education: 'B.Tech in Computer Science (2024) - 8.6 CGPA',
        experience: 'Python & Flask Intern at TechNova (6 months)\nBuilt REST APIs and SQLite dashboards.',
        skills: 'python, flask, sql, git, html, rest api, bootstrap',
        rawText: 'Python Flask SQL Git HTML REST API Bootstrap backend web services database schema integration.'
      },
      {
        id: 2,
        name: 'Ananya Singh',
        filename: 'Ananya_Singh.pdf',
        email: 'ananya.singh@example.com',
        phone: '+91 98111 22334',
        education: 'B.E. in Information Technology (2023) - 8.9 CGPA',
        experience: 'Junior Software Engineer at CloudCraft (1 year)\nDeveloped Python APIs and PostgreSQL queries.',
        skills: 'python, django, flask, sql, git, rest api',
        rawText: 'Python Django Flask SQL PostgreSQL Git REST API backend engineering software development.'
      },
      {
        id: 3,
        name: 'Priya Reddy',
        filename: 'Priya_Reddy.pdf',
        email: 'priya.reddy@example.com',
        phone: '+91 97000 11223',
        education: 'B.Tech in Computer Science (2024) - 8.4 CGPA',
        experience: 'Web Development Intern at PixelWorks (4 months)\nCreated responsive UI using HTML, CSS, Bootstrap, and JavaScript.',
        skills: 'html, css, javascript, bootstrap, git, python',
        rawText: 'HTML CSS Bootstrap JavaScript Git Python responsive web design frontend UI.'
      },
      {
        id: 4,
        name: 'Karthik Naidu',
        filename: 'Karthik_Naidu.docx',
        email: 'karthik.naidu@example.com',
        phone: '+91 99445 66778',
        education: 'MCA (2023) - 8.2 CGPA',
        experience: 'Software Trainee at DataBridge (8 months)\nWorked on SQL reporting and Python automation scripts.',
        skills: 'python, sql, git, excel',
        rawText: 'Python SQL Git Excel data reporting automation scripts backend queries.'
      },
      {
        id: 5,
        name: 'Rohan Mehta',
        filename: 'Rohan_Mehta.docx',
        email: 'rohan.mehta@example.com',
        phone: '+91 98223 44556',
        education: 'B.Sc. in Computer Applications (2023)',
        experience: 'Frontend Freelancer (1 year)\nBuilt landing pages and dashboards with HTML5, CSS3, JS, Bootstrap.',
        skills: 'html, css, javascript, bootstrap, rest api, git',
        rawText: 'HTML CSS JavaScript Bootstrap REST API Git responsive landing pages dashboards frontend.'
      },
      {
        id: 6,
        name: 'Sneha Iyer',
        filename: 'Sneha_Iyer.pdf',
        email: 'sneha.iyer@example.com',
        phone: '+91 97654 32109',
        education: 'B.Tech in Electronics & Communication (2024)',
        experience: 'Campus Project Lead\nImplemented embedded C and basic Python tools.',
        skills: 'c, python, html',
        rawText: 'Embedded C Python HTML campus electronics engineering tools.'
      }
    ],
    statuses: {
      '1_1': 'Shortlisted',
      '1_2': 'Pending',
      '1_3': 'Pending',
      '1_4': 'Pending',
      '1_5': 'Pending',
      '1_6': 'Rejected',
      '2_3': 'Shortlisted',
      '2_5': 'Shortlisted'
    }
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const initial = clone(DEFAULT_DATA);
    saveState(initial);
    return initial;
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function splitSkills(text) {
    const items = (text || '')
      .split(/[,\n;]+/)
      .map(s => s.trim().toLowerCase())
      .filter(Boolean);
    return Array.from(new Set(items));
  }

  function tokenize(text) {
    return (text || '')
      .toLowerCase()
      .replace(/[^a-z0-9+#]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(w => w.length > 1);
  }

  function cosineSimilarity(textA, textB) {
    const tokensA = tokenize(textA);
    const tokensB = tokenize(textB);
    if (!tokensA.length || !tokensB.length) return 0;
    const freqA = {};
    const freqB = {};
    tokensA.forEach(t => { freqA[t] = (freqA[t] || 0) + 1; });
    tokensB.forEach(t => { freqB[t] = (freqB[t] || 0) + 1; });
    let dot = 0, magA = 0, magB = 0;
    for (const k in freqA) {
      magA += freqA[k] * freqA[k];
      if (freqB[k]) dot += freqA[k] * freqB[k];
    }
    for (const k in freqB) magB += freqB[k] * freqB[k];
    if (!magA || !magB) return 0;
    return (dot / (Math.sqrt(magA) * Math.sqrt(magB))) * 100;
  }

  function labelFor(score) {
    if (score >= 75) return 'Strong match';
    if (score >= 50) return 'Moderate match';
    return 'Low match';
  }

  function scoreClass(score) {
    if (score >= 75) return 'success';
    if (score >= 50) return 'warning';
    return 'danger';
  }

  function screenCandidate(cand, job) {
    const required = splitSkills(job.required_skills);
    const candText = (cand.skills + ' ' + cand.rawText + ' ' + cand.experience + ' ' + cand.education).toLowerCase();
    const matched = required.filter(skill => {
      const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp('(^|[^a-z0-9+#])' + escaped + '($|[^a-z0-9+#])', 'i');
      return rx.test(candText);
    });
    const missing = required.filter(s => !matched.includes(s));
    const skillScore = required.length ? (100 * matched.length) / required.length : 0;
    const jobText = [job.title, job.description, job.qualifications, required.join(' ')].join(' ');
    const textScore = cosineSimilarity(candText, jobText);
    const finalScore = Math.min(100, Math.round((required.length ? (0.6 * skillScore + 0.4 * textScore) : textScore) * 10) / 10);
    let summary = `${labelFor(finalScore)}: matches ${matched.length} of ${required.length} required skills (${Math.round(skillScore)}%). Text similarity with the job description is ${Math.round(textScore)}%. `;
    if (missing.length) summary += `Missing skills: ${missing.join(', ')}. `;
    summary += 'This score is only a guide - the final decision is yours.';
    return {
      score: finalScore,
      skill_score: Math.round(skillScore * 10) / 10,
      tfidf_score: Math.round(textScore * 10) / 10,
      matched,
      missing,
      summary
    };
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showFlash(message, category = 'info') {
    const box = document.getElementById('flash-container');
    if (!box) return;
    box.innerHTML = `
      <div class="alert alert-${esc(category)} alert-dismissible fade show" role="alert">
        ${esc(message)}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
      </div>`;
  }

  function renderNavbar(state) {
    const navList = document.getElementById('nav-links');
    if (!navList) return;
    const r = state.recruiter;
    const loggedInLinks = `
      <li class="nav-item"><a class="nav-link" href="dashboard.html">Dashboard</a></li>
      <li class="nav-item"><a class="nav-link" href="jobs.html">Jobs</a></li>
      <li class="nav-item"><a class="nav-link" href="upload.html">Upload Resumes</a></li>
      <li class="nav-item"><a class="nav-link" href="results.html">Results</a></li>`;
    if (r && r.loggedIn) {
      navList.innerHTML = loggedInLinks + `
        <li class="nav-item"><span class="nav-link text-white-50">Hi, ${esc(r.name)}</span></li>
        <li class="nav-item"><button id="logout-btn" class="btn btn-light btn-sm ms-lg-2">Logout</button></li>`;
      document.getElementById('logout-btn').addEventListener('click', () => {
        state.recruiter.loggedIn = false;
        saveState(state);
        window.location.href = 'login.html';
      });
    } else {
      navList.innerHTML = loggedInLinks + `
        <li class="nav-item"><a class="nav-link" href="login.html">Login</a></li>
        <li class="nav-item"><a class="btn btn-light btn-sm ms-lg-2" href="register.html">Register</a></li>`;
    }
  }

  function getStatus(state, jobId, candId) {
    return state.statuses[`${jobId}_${candId}`] || 'Pending';
  }

  function statusBadgeClass(status) {
    if (status === 'Shortlisted') return 'success';
    if (status === 'Rejected') return 'danger';
    return 'secondary';
  }

  function renderIndex(state) {
    const cta = document.getElementById('hero-cta');
    if (!cta) return;
    if (state.recruiter && state.recruiter.loggedIn) {
      cta.innerHTML = `
        <a href="dashboard.html" class="btn btn-light btn-lg me-2">Go to Dashboard</a>
        <a href="results.html" class="btn btn-outline-light btn-lg">View Rankings</a>`;
    } else {
      cta.innerHTML = `
        <a href="register.html" class="btn btn-light btn-lg me-2">Get Started</a>
        <a href="login.html" class="btn btn-outline-light btn-lg">Login</a>`;
    }
  }

  function renderLogin(state) {
    const form = document.getElementById('login-form');
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const email = form.email.value.trim();
      state.recruiter = {
        name: email.split('@')[0] || 'Recruiter',
        email,
        loggedIn: true
      };
      saveState(state);
      window.location.href = 'dashboard.html';
    });
  }

  function renderRegister(state) {
    const form = document.getElementById('register-form');
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = form.name.value.trim();
      const email = form.email.value.trim();
      const pw = form.password.value;
      const cf = form.confirm.value;
      if (pw !== cf) {
        showFlash('Passwords do not match.', 'danger');
        return;
      }
      state.recruiter = { name, email, loggedIn: true };
      saveState(state);
      window.location.href = 'dashboard.html';
    });
  }

  function renderDashboard(state) {
    const statsBox = document.getElementById('dashboard-stats');
    const topBox = document.getElementById('top-candidates');
    const jobsBox = document.getElementById('recent-jobs');
    if (!statsBox) return;

    const allScreenings = [];
    let shortlisted = 0;
    state.jobs.forEach(job => {
      state.candidates.forEach(cand => {
        const scr = screenCandidate(cand, job);
        const st = getStatus(state, job.id, cand.id);
        if (st === 'Shortlisted') shortlisted++;
        allScreenings.push({ cand, job, scr, status: st });
      });
    });

    const cards = [
      ['Uploaded Resumes', state.candidates.length, 'file-earmark-person'],
      ['Job Descriptions', state.jobs.length, 'briefcase'],
      ['Screened Candidates', allScreenings.length, 'check2-circle'],
      ['Shortlisted by You', shortlisted, 'star']
    ];
    statsBox.innerHTML = cards.map(([label, val, icon]) => `
      <div class="col-6 col-lg-3"><div class="card stat-card p-3 h-100">
        <div class="d-flex justify-content-between">
          <div><div class="text-muted">${esc(label)}</div><div class="stat-number">${val}</div></div>
          <i class="bi bi-${icon} stat-icon text-primary"></i>
        </div></div></div>`).join('');

    allScreenings.sort((a, b) => b.scr.score - a.scr.score);
    const top = allScreenings.slice(0, 6);
    if (top.length) {
      topBox.innerHTML = `
        <div class="table-responsive"><table class="table align-middle mb-0">
          <thead><tr><th>Candidate</th><th>Job</th><th>Match</th><th></th></tr></thead><tbody>
          ${top.map(item => `
            <tr>
              <td>${esc(item.cand.name)}</td>
              <td>${esc(item.job.title)}</td>
              <td><span class="badge bg-${scoreClass(item.scr.score)}">${item.scr.score}%</span></td>
              <td><a class="btn btn-sm btn-outline-primary" href="candidate.html?cid=${item.cand.id}&job_id=${item.job.id}">View</a></td>
            </tr>`).join('')}
          </tbody></table></div>`;
    } else {
      topBox.innerHTML = '<p class="text-muted mb-0">No candidates screened yet. Add a job and upload resumes to begin.</p>';
    }

    if (state.jobs.length) {
      jobsBox.innerHTML = state.jobs.map(j => `
        <div class="d-flex justify-content-between border-bottom py-2">
          <span>${esc(j.title)}</span>
          <a href="results.html?job_id=${j.id}">Results &rarr;</a>
        </div>`).join('');
    } else {
      jobsBox.innerHTML = '<p class="text-muted mb-0">No jobs yet.</p>';
    }

    const resetBtn = document.getElementById('reset-demo-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        localStorage.removeItem(STORAGE_KEY);
        window.location.reload();
      });
    }
  }

  function renderJobs(state) {
    const form = document.getElementById('job-form');
    const listBox = document.getElementById('jobs-table-wrap');
    if (!form || !listBox) return;

    function drawTable() {
      if (!state.jobs.length) {
        listBox.innerHTML = '<p class="text-muted mb-0">No jobs yet. Add your first job on the left.</p>';
        return;
      }
      listBox.innerHTML = `
        <div class="table-responsive"><table class="table align-middle">
          <thead><tr><th>Title</th><th>Skills</th><th>Screened</th><th></th></tr></thead><tbody>
          ${state.jobs.map(j => `
            <tr>
              <td>${esc(j.title)}</td>
              <td>${splitSkills(j.required_skills).map(s => `<span class="badge bg-light text-primary border skill-badge">${esc(s)}</span>`).join('')}</td>
              <td>${state.candidates.length}</td>
              <td class="text-nowrap">
                <a class="btn btn-sm btn-outline-primary" href="results.html?job_id=${j.id}">Results</a>
                <button class="btn btn-sm btn-outline-danger delete-job-btn" data-id="${j.id}">Delete</button>
              </td>
            </tr>`).join('')}
          </tbody></table></div>`;
      listBox.querySelectorAll('.delete-job-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (!confirm('Delete this job and its screening results?')) return;
          const id = Number(btn.getAttribute('data-id'));
          state.jobs = state.jobs.filter(j => j.id !== id);
          saveState(state);
          drawTable();
          showFlash('Job deleted.', 'info');
        });
      });
    }

    form.addEventListener('submit', e => {
      e.preventDefault();
      const nextId = state.jobs.reduce((m, j) => Math.max(m, j.id), 0) + 1;
      state.jobs.unshift({
        id: nextId,
        title: form.title.value.trim(),
        required_skills: form.required_skills.value.trim(),
        qualifications: form.qualifications.value.trim(),
        description: form.description.value.trim()
      });
      saveState(state);
      form.reset();
      drawTable();
      showFlash('Job saved! All candidates have been scored against it.', 'success');
    });

    drawTable();
  }

  function renderUpload(state) {
    const wrap = document.getElementById('upload-wrap');
    if (!wrap) return;
    if (!state.jobs.length) {
      wrap.innerHTML = '<div class="alert alert-warning mb-0">You need a job first. <a href="jobs.html">Add a job description</a>.</div>';
      return;
    }
    wrap.innerHTML = `
      <form id="upload-form">
        <div class="mb-3"><label class="form-label">Screen against job</label>
          <select name="job_id" class="form-select" required>
            ${state.jobs.map(j => `<option value="${j.id}">${esc(j.title)}</option>`).join('')}
          </select></div>
        <div class="mb-3"><label class="form-label">Resume files (PDF or DOCX, max 5 MB each)</label>
          <input type="file" id="resumes" name="resumes" class="form-control" accept=".pdf,.docx" multiple required></div>
        <div id="file-warning" class="alert alert-danger d-none"></div>
        <button class="btn btn-primary w-100"><i class="bi bi-cloud-upload"></i> Upload &amp; Screen</button>
      </form>
      <p class="text-muted small mt-3 mb-0"><i class="bi bi-lock"></i> Static preview mode: selected files are simulated locally in your browser.</p>`;

    const fileInput = document.getElementById('resumes');
    const warnBox = document.getElementById('file-warning');
    fileInput.addEventListener('change', () => {
      const bad = [];
      Array.from(fileInput.files).forEach(f => {
        const ok = /\.(pdf|docx)$/i.test(f.name) && f.size <= 5 * 1024 * 1024;
        if (!ok) bad.push(f.name);
      });
      if (bad.length) {
        warnBox.textContent = 'These files are not allowed (PDF/DOCX up to 5 MB only): ' + bad.join(', ');
        warnBox.classList.remove('d-none');
      } else {
        warnBox.classList.add('d-none');
      }
    });

    document.getElementById('upload-form').addEventListener('submit', e => {
      e.preventDefault();
      if (!warnBox.classList.contains('d-none')) return;
      const jobId = Number(e.target.job_id.value);
      const job = state.jobs.find(j => j.id === jobId) || state.jobs[0];
      const reqSkills = splitSkills(job.required_skills);
      let nextId = state.candidates.reduce((m, c) => Math.max(m, c.id), 0) + 1;
      Array.from(fileInput.files).forEach(f => {
        const baseName = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'New Candidate';
        const sampleSkills = reqSkills.slice(0, Math.max(1, Math.ceil(reqSkills.length * 0.7)));
        state.candidates.push({
          id: nextId++,
          name: baseName.replace(/\b\w/g, ch => ch.toUpperCase()),
          filename: f.name,
          email: baseName.toLowerCase().replace(/\s+/g, '.') + '@example.com',
          phone: '+91 98000 00000',
          education: 'Extracted from uploaded file (preview mode)',
          experience: 'Uploaded via static frontend demo',
          skills: sampleSkills.join(', '),
          rawText: sampleSkills.join(' ') + ' ' + job.title
        });
      });
      saveState(state);
      window.location.href = `results.html?job_id=${jobId}`;
    });
  }

  function renderResults(state) {
    const titleEl = document.getElementById('results-job-title');
    const switchEl = document.getElementById('job-switch');
    const skillsEl = document.getElementById('results-req-skills');
    const tableWrap = document.getElementById('results-table-wrap');
    const rescreenBtn = document.getElementById('rescreen-btn');
    if (!titleEl || !tableWrap) return;

    if (!state.jobs.length) {
      tableWrap.innerHTML = '<p class="text-muted mb-0">No jobs found. <a href="jobs.html">Add a job description</a>.</p>';
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const requestedId = Number(params.get('job_id'));
    const job = state.jobs.find(j => j.id === requestedId) || state.jobs[0];

    titleEl.textContent = job.title;
    switchEl.innerHTML = state.jobs.map(j => `<option value="results.html?job_id=${j.id}" ${j.id === job.id ? 'selected' : ''}>${esc(j.title)}</option>`).join('');
    switchEl.addEventListener('change', () => { window.location.href = switchEl.value; });

    skillsEl.innerHTML = 'Required skills: ' + splitSkills(job.required_skills).map(s => `<span class="badge bg-primary skill-badge">${esc(s)}</span>`).join('');

    function drawRanking() {
      const ranked = state.candidates.map(cand => ({
        cand,
        scr: screenCandidate(cand, job),
        status: getStatus(state, job.id, cand.id)
      })).sort((a, b) => b.scr.score - a.scr.score);

      if (!ranked.length) {
        tableWrap.innerHTML = '<p class="text-muted mb-0">No candidates yet. <a href="upload.html">Upload resumes</a>.</p>';
        return;
      }

      tableWrap.innerHTML = `
        <div class="table-responsive"><table class="table align-middle mb-0">
          <thead><tr><th>#</th><th>Candidate</th><th>Contact</th><th style="width:22%">Match</th><th>Skills</th><th>Your decision</th><th></th></tr></thead><tbody>
          ${ranked.map((r, idx) => `
            <tr>
              <td><span class="rank-badge">${idx + 1}</span></td>
              <td><b>${esc(r.cand.name)}</b></td>
              <td class="small">${esc(r.cand.email)}<br>${esc(r.cand.phone)}</td>
              <td>
                <div class="d-flex align-items-center gap-2">
                  <div class="progress score-bar flex-grow-1"><div class="progress-bar bg-${scoreClass(r.scr.score)}" style="width:${r.scr.score}%"></div></div>
                  <b>${r.scr.score}%</b>
                </div>
                <small class="text-muted">${esc(labelFor(r.scr.score))}</small>
              </td>
              <td class="small">${r.scr.matched.length} matched / ${r.scr.missing.length} missing</td>
              <td><span class="badge bg-${statusBadgeClass(r.status)}">${esc(r.status)}</span></td>
              <td><a class="btn btn-sm btn-primary" href="candidate.html?cid=${r.cand.id}&job_id=${job.id}">Report</a></td>
            </tr>`).join('')}
          </tbody></table></div>`;
    }

    if (rescreenBtn) {
      rescreenBtn.addEventListener('click', () => {
        drawRanking();
        showFlash('All candidates re-screened against ' + job.title + '.', 'success');
      });
    }

    drawRanking();
  }

  function renderCandidate(state) {
    const wrap = document.getElementById('candidate-report-wrap');
    if (!wrap) return;
    const params = new URLSearchParams(window.location.search);
    const cid = Number(params.get('cid'));
    const jobId = Number(params.get('job_id'));
    const cand = state.candidates.find(c => c.id === cid) || state.candidates[0];
    const job = state.jobs.find(j => j.id === jobId) || state.jobs[0];

    if (!cand || !job) {
      wrap.innerHTML = '<div class="alert alert-warning">Candidate or job not found. <a href="dashboard.html">Return to dashboard</a>.</div>';
      return;
    }

    const ranked = state.candidates
      .map(c => ({ id: c.id, score: screenCandidate(c, job).score }))
      .sort((a, b) => b.score - a.score);
    const rank = ranked.findIndex(x => x.id === cand.id) + 1;
    const scr = screenCandidate(cand, job);
    const currentStatus = getStatus(state, job.id, cand.id);

    wrap.innerHTML = `
      <a href="results.html?job_id=${job.id}" class="text-decoration-none">&larr; Back to ranking</a>
      <div class="row g-4 mt-1">
        <div class="col-lg-5"><div class="card p-4 h-100">
          <h4>${esc(cand.name)}</h4>
          <p class="text-muted">${esc(cand.filename)}</p>
          <dl class="mb-0">
            <dt>Email</dt><dd>${esc(cand.email || 'Not found')}</dd>
            <dt>Phone</dt><dd>${esc(cand.phone || 'Not found')}</dd>
            <dt>Education</dt><dd>${esc(cand.education || 'Not found').replace(/\n/g, '<br>')}</dd>
            <dt>Experience</dt><dd>${esc(cand.experience || 'Not found').replace(/\n/g, '<br>')}</dd>
            <dt>Skills found</dt><dd>${splitSkills(cand.skills).map(s => `<span class="badge bg-light text-primary border skill-badge">${esc(s)}</span>`).join('') || 'Not found'}</dd>
          </dl>
        </div></div>
        <div class="col-lg-7"><div class="card p-4 h-100">
          <h5>Screening Report - ${esc(job.title)}</h5>
          <div class="d-flex align-items-center gap-3 my-2">
            <div class="display-5 fw-bold text-${scoreClass(scr.score)}">${scr.score}%</div>
            <div><span class="badge bg-${scoreClass(scr.score)}">${esc(labelFor(scr.score))}</span><br><span class="text-muted">Rank #${rank}</span></div>
          </div>
          <div class="small text-muted mb-3">Skill match ${scr.skill_score}% (60% weight) &middot; Text similarity ${scr.tfidf_score}% (40% weight)</div>
          <h6>Matched skills</h6>
          <p>${scr.matched.map(s => `<span class="badge bg-success skill-badge">${esc(s)}</span>`).join('') || '<span class="text-muted">None</span>'}</p>
          <h6>Missing skills</h6>
          <p>${scr.missing.map(s => `<span class="badge bg-danger skill-badge">${esc(s)}</span>`).join('') || '<span class="text-muted">None - all required skills found</span>'}</p>
          <h6>Summary</h6><p>${esc(scr.summary)}</p>
          <hr>
          <h6>Your decision: <span id="decision-badge" class="badge bg-${statusBadgeClass(currentStatus)}">${esc(currentStatus)}</span></h6>
          <div class="d-flex flex-wrap gap-2">
            <button data-status="Shortlisted" class="btn btn-success decision-btn">Shortlist</button>
            <button data-status="Pending" class="btn btn-outline-secondary decision-btn">Keep pending</button>
            <button data-status="Rejected" class="btn btn-outline-danger decision-btn">Reject</button>
          </div>
          <div class="mt-3">
            <button id="delete-cand-btn" class="btn btn-link text-danger p-0 small">Delete candidate data</button>
          </div>
        </div></div>
      </div>`;

    wrap.querySelectorAll('.decision-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const st = btn.getAttribute('data-status');
        state.statuses[`${job.id}_${cand.id}`] = st;
        saveState(state);
        const badge = document.getElementById('decision-badge');
        badge.className = 'badge bg-' + statusBadgeClass(st);
        badge.textContent = st;
        showFlash(`Candidate status updated to ${st}.`, 'success');
      });
    });

    document.getElementById('delete-cand-btn').addEventListener('click', () => {
      if (!confirm('Permanently delete this candidate and the resume file?')) return;
      state.candidates = state.candidates.filter(c => c.id !== cand.id);
      saveState(state);
      window.location.href = `results.html?job_id=${job.id}`;
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const state = loadState();
    renderNavbar(state);
    const page = document.body.getAttribute('data-page');
    if (page === 'index') renderIndex(state);
    if (page === 'login') renderLogin(state);
    if (page === 'register') renderRegister(state);
    if (page === 'dashboard') renderDashboard(state);
    if (page === 'jobs') renderJobs(state);
    if (page === 'upload') renderUpload(state);
    if (page === 'results') renderResults(state);
    if (page === 'candidate') renderCandidate(state);
  });
})();
