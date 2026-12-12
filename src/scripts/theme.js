// SPDX-FileCopyrightText: Copyright 2025 The Minder Authors
// SPDX-License-Identifier: Apache-2.0

/*
 * Theme toggle.
 *
 * The initial theme is applied by an inline script in <head> so the page never
 * flashes the wrong colours. This code only handles user interaction.
 */
(function () {
  const root = document.documentElement;
  const toggle = document.getElementById('theme-toggle');

  if (!toggle) {
    return;
  }

  const label = (theme) => (theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');

  function setTheme(theme) {
    root.dataset.theme = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch (e) {
      /* storage may be unavailable */
    }
    toggle.setAttribute('aria-label', label(theme));
    toggle.setAttribute('title', label(theme));
  }

  setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');

  toggle.addEventListener('click', function () {
    setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  });
})();

/*
 * Interactive terminal demo in the hero.
 *
 * It auto-types a short demo, accepts typed commands, and can be replayed.
 */
(function () {
  const body = document.getElementById('term-body');
  const input = document.getElementById('term-input');
  const replay = document.getElementById('term-replay');

  if (!body || !input || !replay) {
    return;
  }

  let demoToken = 0;

  const esc = (s) =>
    s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const scrollBottom = () => {
    body.scrollTop = body.scrollHeight;
  };

  function line(html, cls) {
    const el = document.createElement('div');
    el.className = 'term-line' + (cls ? ' ' + cls : '');
    el.innerHTML = html;
    body.appendChild(el);
    scrollBottom();
    return el;
  }

  const lineText = (text, cls) => line(esc(text), cls);
  const printCommand = (cmd) => line('<span class="prompt">❯</span> <span class="cmd">' + esc(cmd) + '</span>');

  const commands = {
    help() {
      lineText('Available commands:', 'accent');
      lineText('  minder status                 policy status for connected repositories');
      lineText('  minder repo list              list repositories in the project');
      lineText('  minder profile list           list profiles');
      lineText('  minder profile apply [name]   apply a profile');
      lineText('  theme <light|dark>            switch the page theme');
      lineText('  clear                         clear the terminal');
      lineText('  help                          show this message', 'dim');
    },
    'minder status'() {
      lineText('PROJECT          REPOSITORIES   COMPLIANT   PENDING');
      lineText('github/acme      128            125         3', 'white');
      lineText('artifacts        42             42          -', 'white');
      line('', 'gap');
      line('<span class="ok">✔</span> Policy evaluation complete in 1.2s · 3 remediations queued');
    },
    'minder repo list'() {
      lineText('NAME                       PROVIDER   STATUS');
      lineText('acme/api                   github     ✔ compliant', 'white');
      lineText('acme/frontend              github     ✔ compliant', 'white');
      lineText('acme/payments              github     ⚠ 2 pending', 'warn');
      lineText('acme/infra                 github     ✔ compliant', 'white');
      line('', 'gap');
      line('<span class="dim">Showing 4 of 170 repositories</span>');
    },
    'minder profile list'() {
      lineText('NAME                         ENTITIES');
      lineText('github/security-baseline     repository, artifact', 'white');
      lineText('github/branch-protection     repository', 'white');
      lineText('github/scorecard             repository', 'white');
    },
    'minder profile apply'() {
      lineText('usage: minder profile apply <name>', 'warn');
      lineText('try: minder profile apply security-baseline', 'dim');
    },
    'minder version'() {
      lineText('minder version dev (demo)', 'dim');
    },
  };

  function setTheme(next) {
    const toggle = document.getElementById('theme-toggle');
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch (e) {
      /* storage may be unavailable */
    }
    if (toggle) {
      const text = next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
      toggle.setAttribute('aria-label', text);
      toggle.setAttribute('title', text);
    }
  }

  function run(raw) {
    const cmd = raw.trim();
    if (!cmd) {
      return;
    }
    printCommand(cmd);
    if (cmd === 'clear') {
      body.innerHTML = '';
      return;
    }
    if (cmd.indexOf('theme ') === 0) {
      const theme = cmd.slice(6).trim();
      if (theme === 'light' || theme === 'dark') {
        setTheme(theme);
        lineText('theme set to ' + theme, 'ok');
      } else {
        lineText('usage: theme <light|dark>', 'warn');
      }
      return;
    }
    if (cmd.indexOf('minder profile apply ') === 0) {
      const name = cmd.slice('minder profile apply '.length).trim();
      if (!name) {
        commands['minder profile apply']();
        return;
      }
      lineText('Applying profile "' + name + '"...', 'dim');
      line('<span class="ok">✔</span> Profile applied to 128 repositories');
      line('<span class="ok">✔</span> 3 remediations scheduled');
      return;
    }
    const fn = commands[cmd];
    if (fn) {
      fn();
      return;
    }
    lineText('zsh: command not found: ' + cmd, 'err');
    lineText("type 'help' for available commands", 'dim');
  }

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function typeAndRun(cmd, token) {
    for (let i = 0; i < cmd.length; i++) {
      if (token !== demoToken) {
        return false;
      }
      input.value = cmd.slice(0, i + 1);
      await sleep(34 + Math.random() * 26);
    }
    if (token !== demoToken) {
      return false;
    }
    await sleep(260);
    if (token !== demoToken) {
      return false;
    }
    input.value = '';
    run(cmd);
    return true;
  }

  async function demo() {
    const token = ++demoToken;
    input.blur();
    await sleep(700);
    if (!(await typeAndRun('minder status', token))) {
      return;
    }
    await sleep(1300);
    if (!(await typeAndRun('minder profile apply security-baseline', token))) {
      return;
    }
    scrollBottom();
  }

  function stopDemo() {
    demoToken++;
  }

  input.addEventListener('focus', stopDemo);

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      stopDemo();
      const value = input.value;
      input.value = '';
      run(value);
    }
  });

  replay.addEventListener('click', function () {
    stopDemo();
    body.innerHTML = '';
    line('<span class="dim">Minder demo shell. Type <span class="accent">help</span> to see commands.</span>');
    line('', 'gap');
    demo();
  });

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) {
    setTimeout(demo, 400);
  }
})();

/*
 * Integration marquee.
 *
 * The track needs two identical groups so the CSS translate(-50%) loop is seamless.
 * The second group is cloned here so the markup stays in one place.
 */
(function () {
  const track = document.querySelector('.marquee-track');
  const group = track && track.querySelector('.marquee-group');

  if (!track || !group || track.children.length > 1) {
    return;
  }

  const clone = group.cloneNode(true);
  clone.setAttribute('aria-hidden', 'true');
  track.appendChild(clone);
  track.classList.add('is-ready');
})();
