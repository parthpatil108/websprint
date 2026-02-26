/**
 * THE THRESHOLD — Main JavaScript
 * ─────────────────────────────────────────────────────────────────────────────
 * Pages:   index.html    → Dynamic leaderboard (static seed + localStorage)
 *          register.html → Form validation + saves new team to localStorage
 *
 * Features
 *   • localStorage key: "threshold_teams"
 *   • Registered teams merged with static seed data, sorted by score desc
 *   • Duplicate team names (case-insensitive) are rejected on registration
 *   • Leaderboard never breaks when localStorage is empty or unavailable
 *   • "Clear Registered Teams" dev button injected on index.html
 *   • XSS-safe: all user strings escaped before being written to the DOM
 *   • Shared: scroll animations, mobile menu, smooth scroll, ripple, tilt
 *
 * Vanilla JavaScript — zero dependencies, zero frameworks.
 * ─────────────────────────────────────────────────────────────────────────────
 */

'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

/** Key used to persist registered teams in localStorage. */
const STORAGE_KEY = 'threshold_teams';

// ─────────────────────────────────────────────────────────────────────────────
// STATIC SEED DATA
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Hard-coded teams always present in the leaderboard.
 * These are never written to localStorage; they are merged at render time.
 *
 * @typedef {Object} TeamEntry
 * @property {string}  teamName            - Display name (used as unique key)
 * @property {string}  members             - Comma-separated member names
 * @property {number}  score               - Numeric score (higher = better rank)
 * @property {number}  challengesCompleted - Integer 1–4
 * @property {string}  status              - "Active" | "Recovering" | "Eliminated"
 * @property {boolean} [isNew]             - Present on freshly-registered teams
 */
const STATIC_TEAMS = [
    { teamName: "Frost Breakers",     members: "Alex Chen, Maya Rodriguez, James Park",              score: 9850, challengesCompleted: 4, status: "Active"     },
    { teamName: "Deep Dive Squad",    members: "Sarah Johnson, Mike Thompson",                        score: 9620, challengesCompleted: 4, status: "Active"     },
    { teamName: "Shadow Navigators",  members: "Jordan Lee, Taylor Swift, Casey Morgan, Riley Davis", score: 9420, challengesCompleted: 3, status: "Active"     },
    { teamName: "Ground Zero",        members: "Chris Martinez, Sam Wilson, Alex Turner",             score: 8950, challengesCompleted: 3, status: "Active"     },
    { teamName: "Arctic Wolves",      members: "Emma Stone, Ryan Cooper",                             score: 8740, challengesCompleted: 3, status: "Active"     },
    { teamName: "Pressure Kings",     members: "Michael Brown, Jessica White, David Lee",             score: 8520, challengesCompleted: 2, status: "Active"     },
    { teamName: "Void Walkers",       members: "Ashley Green, Brian Clark, Michelle Adams",           score: 8210, challengesCompleted: 2, status: "Recovering" },
    { teamName: "Fault Line Crew",    members: "Robert King, Laura Martinez, Tom Harris, Nina Patel", score: 7890, challengesCompleted: 2, status: "Active"     },
    { teamName: "Ice Breakers Elite", members: "Kevin Zhang, Sophie Anderson",                        score: 7650, challengesCompleted: 2, status: "Active"     },
    { teamName: "Abyss Explorers",    members: "Marcus Johnson, Emily Chen, Daniel Kim",              score: 7320, challengesCompleted: 1, status: "Active"     },
];

// ─────────────────────────────────────────────────────────────────────────────
// LOCALSTORAGE HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Safely read registered teams from localStorage.
 * Returns an empty array on any error (missing key, parse failure, wrong type).
 * @returns {TeamEntry[]}
 */
function getStoredTeams() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
        console.warn('Could not read localStorage teams:', err);
        return [];
    }
}

/**
 * Safely write the teams array to localStorage.
 * @param {TeamEntry[]} teamsArray
 * @returns {boolean} true if the write succeeded
 */
function saveStoredTeams(teamsArray) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(teamsArray));
        return true;
    } catch (err) {
        console.warn('Could not write to localStorage:', err);
        return false;
    }
}

/**
 * Delete all registered teams from localStorage and re-render the leaderboard.
 * Called by the optional dev "Clear" button on index.html.
 */
function clearStoredTeams() {
    try {
        localStorage.removeItem(STORAGE_KEY);
        console.log('Stored teams cleared.');
    } catch (err) {
        console.warn('Could not clear localStorage:', err);
    }
    populateLeaderboard();
}

/**
 * Check whether a team name already exists — in either the static seed data
 * or the localStorage store — using a case-insensitive comparison.
 * @param {string} teamName
 * @returns {boolean} true if a duplicate is found
 */
function isDuplicateTeam(teamName) {
    const n = teamName.trim().toLowerCase();
    return (
        STATIC_TEAMS.some(t => t.teamName.toLowerCase() === n) ||
        getStoredTeams().some(t => t.teamName.toLowerCase() === n)
    );
}

/**
 * Build a new TeamEntry from registration form values, persist it, and return
 * a result object indicating success or failure.
 *
 * @param {string} teamName
 * @param {string} firstName
 * @param {string} lastName
 * @returns {{ success: boolean, team?: TeamEntry, reason?: string }}
 */
function registerTeam(teamName, firstName, lastName) {
    const name       = teamName.trim();
    const memberName = `${firstName.trim()} ${lastName.trim()}`;

    if (isDuplicateTeam(name)) {
        return {
            success: false,
            reason:  `Team name "${name}" is already registered. Please choose a different name.`,
        };
    }

    /** @type {TeamEntry} */
    const newTeam = {
        teamName:            name,
        members:             memberName,
        score:               Math.floor(Math.random() * (10000 - 5000 + 1)) + 5000, // 5 000 – 10 000
        challengesCompleted: Math.floor(Math.random() * 4) + 1,                     // 1 – 4
        status:              'Active',
        isNew:               true,
    };

    const existing = getStoredTeams();
    existing.push(newTeam);

    if (!saveStoredTeams(existing)) {
        return { success: false, reason: 'Registration could not be saved. Please try again.' };
    }

    console.log(`Team registered: "${name}" | score ${newTeam.score}`);
    return { success: true, team: newTeam };
}

// ─────────────────────────────────────────────────────────────────────────────
// LEADERBOARD RENDERING  (index.html only)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Merge static seed teams with localStorage teams and sort by score descending.
 * Stored entries that collide with a static name are silently dropped to prevent
 * duplicates from corrupted/legacy data.
 * @returns {TeamEntry[]}
 */
function buildMergedTeams() {
    const stored      = getStoredTeams();
    const staticNames = new Set(STATIC_TEAMS.map(t => t.teamName.toLowerCase()));
    const safeStored  = stored.filter(t => !staticNames.has(t.teamName.toLowerCase()));

    return [...STATIC_TEAMS, ...safeStored].sort((a, b) => b.score - a.score);
}

/**
 * Format a numeric score with thousand separators.
 * e.g. 9850 → "9,850"
 * @param {number} score
 * @returns {string}
 */
function formatScore(score) {
    return Number(score).toLocaleString('en-US');
}

/**
 * Return a styled HTML badge for a team's status.
 * @param {string} status
 * @returns {string} HTML string
 */
function getStatusBadge(status) {
    const styles = {
        'Active':     'bg-neon-cyan/20  text-neon-cyan  border border-neon-cyan/40',
        'Recovering': 'bg-neon-amber/20 text-neon-amber border border-neon-amber/40',
        'Eliminated': 'bg-neon-red/20   text-neon-red   border border-neon-red/40',
    };
    const cls = styles[status] || 'bg-gray-500/20 text-gray-400 border border-gray-500/40';
    return `<span class="px-3 py-1 rounded-full text-xs font-mono ${cls}">${status}</span>`;
}

/**
 * Return a styled rank cell — medals for top 3.
 * @param {number} rank  1-based position
 * @returns {string} HTML string
 */
function getRankBadge(rank) {
    const medals  = { 1: '🥇', 2: '🥈', 3: '🥉' };
    const classes = {
        1: 'text-neon-cyan font-black text-xl',
        2: 'text-neon-amber font-bold text-lg',
        3: 'text-neon-red   font-bold text-lg',
    };
    const medal = medals[rank]  || '';
    const cls   = classes[rank] || 'text-text-secondary font-bold';
    return `<span class="${cls}">${medal} #${rank}</span>`;
}

/**
 * Return 4 dot icons showing challenge completion progress.
 * @param {number} completed  0–4
 * @returns {string} HTML string
 */
function generateChallengeIcons(completed) {
    const safe = Math.min(Math.max(Number(completed) || 0, 0), 4);
    let html = '';
    for (let i = 0; i < safe; i++) html += '<span class="w-3 h-3 rounded-full bg-neon-cyan inline-block" title="Completed"></span>';
    for (let i = safe; i < 4;  i++) html += '<span class="w-3 h-3 rounded-full border-2 border-surface-dark inline-block" title="Remaining"></span>';
    return html;
}

/**
 * Build a fully-populated <tr> element for a single team.
 * @param {TeamEntry} team
 * @param {number}    rank  1-based position
 * @returns {HTMLTableRowElement}
 */
function createTeamRow(team, rank) {
    const row = document.createElement('tr');

    const accentRow = {
        1: ' bg-neon-cyan/5  border-l-4 border-neon-cyan',
        2: ' bg-neon-amber/5 border-l-4 border-neon-amber',
        3: ' bg-neon-red/5   border-l-4 border-neon-red',
    };
    row.className = 'hover:bg-surface-dark transition-all duration-300' + (accentRow[rank] || '');

    // "NEW" badge for freshly-registered teams
    const newBadge = team.isNew
        ? '<span class="ml-2 px-2 py-0.5 text-xs font-mono rounded bg-neon-amber/20 text-neon-amber border border-neon-amber/40 align-middle">NEW</span>'
        : '';

    const scoreClass = rank === 1 ? 'text-neon-cyan text-lg' : 'text-neon-amber';
    const nameClass  = rank === 1 ? 'text-neon-cyan text-lg' : 'text-text-primary';

    row.innerHTML = `
        <td class="px-4 py-5 text-left font-mono">${getRankBadge(rank)}</td>
        <td class="px-4 py-5 text-left">
            <span class="font-bold ${nameClass}">${escapeHTML(team.teamName)}</span>${newBadge}
        </td>
        <td class="px-4 py-5 text-left text-sm text-text-secondary">${escapeHTML(team.members)}</td>
        <td class="px-4 py-5 text-left">
            <span class="font-mono font-bold ${scoreClass}">${formatScore(team.score)}</span>
        </td>
        <td class="px-4 py-5 text-left">
            <div class="flex items-center space-x-2">
                <div class="flex space-x-1">${generateChallengeIcons(team.challengesCompleted)}</div>
                <span class="text-sm text-text-secondary">${team.challengesCompleted}/4</span>
            </div>
        </td>
        <td class="px-4 py-5 text-left">${getStatusBadge(team.status)}</td>
    `;
    return row;
}

/**
 * Fetch merged teams, clear the table, render all rows, animate them in,
 * and update any stat badges on the page.
 * Safe to call multiple times — each call does a full clean re-render.
 */
function populateLeaderboard() {
    const tbody = document.getElementById('leaderboard-data');
    if (!tbody) return; // Guard: not on index.html

    const merged = buildMergedTeams();
    tbody.innerHTML = '';

    if (merged.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="px-4 py-12 text-center text-text-secondary">
                    <div class="flex flex-col items-center space-y-4">
                        <span class="text-5xl">📊</span>
                        <p class="text-lg">No teams found.</p>
                    </div>
                </td>
            </tr>`;
        return;
    }

    merged.forEach((team, i) => tbody.appendChild(createTeamRow(team, i + 1)));
    animateLeaderboardRows();

    // Update the CTA team-count badge if it exists
    const badge = document.getElementById('team-count-badge');
    if (badge) badge.textContent = merged.length + '+';

    const registered = merged.length - STATIC_TEAMS.length;
    console.log(`Leaderboard: ${merged.length} teams (${registered} registered).`);
}

/**
 * Stagger-animate table rows with a cascading fade-in effect.
 */
function animateLeaderboardRows() {
    document.querySelectorAll('#leaderboard-data tr').forEach((row, i) => {
        row.style.opacity   = '0';
        row.style.transform = 'translateY(20px)';
        setTimeout(() => {
            row.style.transition = 'opacity 0.5s ease-out, transform 0.5s ease-out';
            row.style.opacity    = '1';
            row.style.transform  = 'translateY(0)';
        }, i * 80);
    });
}

/**
 * Wire up filter tab buttons — re-renders the leaderboard on each click.
 * (Extend the click handler to apply per-challenge filtering when needed.)
 */
function setupFilterButtons() {
    const buttons = document.querySelectorAll('.filter-btn');
    if (!buttons.length) return;

    buttons.forEach(btn => {
        btn.addEventListener('click', function () {
            buttons.forEach(b => {
                b.classList.remove('active', 'bg-neon-cyan', 'text-primary-dark', 'shadow-neon-cyan/30');
                b.classList.add('bg-surface-dark', 'text-text-primary', 'border-surface-dark');
            });
            this.classList.add('active', 'bg-neon-cyan', 'text-primary-dark', 'shadow-lg', 'shadow-neon-cyan/30');
            this.classList.remove('bg-surface-dark', 'border-surface-dark');
            populateLeaderboard();
        });
    });
}

/**
 * Inject a subtle "Clear Registered Teams (Dev)" button beneath the leaderboard
 * table — useful for resetting localStorage during testing without DevTools.
 */
function injectClearButton() {
    const section = document.getElementById('leaderboard');
    if (!section) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'flex justify-center mt-8';
    wrapper.innerHTML = `
        <button
            id="clear-leaderboard-btn"
            class="px-5 py-2 text-xs font-mono border border-neon-red/30 text-neon-red/50
                   rounded-lg hover:border-neon-red hover:text-neon-red hover:bg-neon-red/10
                   transition-all duration-300"
            title="Removes only user-registered teams. Static seed data is kept."
        >
            🗑️  Clear Registered Teams (Dev)
        </button>
    `;
    section.appendChild(wrapper);

    document.getElementById('clear-leaderboard-btn').addEventListener('click', () => {
        if (confirm('Remove all registered teams from the leaderboard?\n(Static seed data will remain.)')) {
            clearStoredTeams();
        }
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// FORM VALIDATION  (register.html only)
// ─────────────────────────────────────────────────────────────────────────────

/** @returns {{ isValid: boolean, message: string }} */
function validateName(value) {
    const v = (value || '').trim();
    if (!v)           return { isValid: false, message: 'This field is required' };
    if (v.length < 2) return { isValid: false, message: 'Must be at least 2 characters' };
    if (!/^[a-zA-Z\s'\-]+$/.test(v))
        return { isValid: false, message: 'Only letters, spaces, hyphens, and apostrophes are allowed' };
    return { isValid: true, message: '' };
}

/** @returns {{ isValid: boolean, message: string }} */
function validateEmail(value) {
    const v = (value || '').trim();
    if (!v) return { isValid: false, message: 'Email is required' };
    if (!/^[a-zA-Z0-9._\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(v))
        return { isValid: false, message: 'Enter a valid email (e.g. name@university.edu)' };
    return { isValid: true, message: '' };
}

/** @returns {{ isValid: boolean, message: string }} */
function validatePhone(value) {
    const digits = (value || '').replace(/\D/g, '');
    if (!digits)           return { isValid: false, message: 'Phone number is required' };
    if (digits.length < 10) return { isValid: false, message: 'Must be at least 10 digits' };
    return { isValid: true, message: '' };
}

/** @returns {{ isValid: boolean, message: string }} */
function validateStudentId(value) {
    const v = (value || '').trim();
    if (!v)           return { isValid: false, message: 'Student ID is required' };
    if (v.length < 3) return { isValid: false, message: 'Must be at least 3 characters' };
    return { isValid: true, message: '' };
}

/**
 * Append a shake-animated red error message below a field.
 * Removes any existing error for the same field first.
 * @param {HTMLElement} inputEl
 * @param {string}      message
 */
function showFieldError(inputEl, message) {
    clearFieldError(inputEl);

    const err = document.createElement('div');
    err.className = 'error-message text-neon-red text-sm mt-2 flex items-center space-x-2 animate-shake';
    err.innerHTML = `
        <svg class="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1
                   0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clip-rule="evenodd"/>
        </svg>
        <span>${escapeHTML(message)}</span>
    `;

    inputEl.classList.add('border-neon-red', 'focus:border-neon-red', 'focus:ring-neon-red/20');
    inputEl.classList.remove('border-surface-dark', 'focus:border-neon-cyan');

    const group = inputEl.closest('.form-group');
    if (group) group.appendChild(err);
}

/**
 * Remove error state from a field (border colour + error message element).
 * @param {HTMLElement} inputEl
 */
function clearFieldError(inputEl) {
    inputEl.classList.remove('border-neon-red', 'focus:border-neon-red', 'focus:ring-neon-red/20');
    inputEl.classList.add('border-surface-dark', 'focus:border-neon-cyan');

    const group = inputEl.closest('.form-group');
    if (group) {
        const prev = group.querySelector('.error-message');
        if (prev) prev.remove();
    }
}

/**
 * Validate a single input by matching its id to the correct validator.
 * Used for real-time blur validation.
 * @param {HTMLInputElement} input
 */
function validateSingleField(input) {
    const map = {
        'team-name':         validateName,
        'leader-first-name': validateName,
        'leader-last-name':  validateName,
        'university':        validateName,
        'emergency-contact': validateName,
        'leader-email':      validateEmail,
        'leader-phone':      validatePhone,
        'emergency-phone':   validatePhone,
        'student-id':        validateStudentId,
    };
    const fn = map[input.id];
    if (!fn) return;

    const result = fn(input.value);
    result.isValid ? clearFieldError(input) : showFieldError(input, result.message);
}

/**
 * Display a full-width error banner at the top of the form.
 * Used for errors that aren't tied to a specific field (e.g. duplicate name).
 * @param {HTMLFormElement} form
 * @param {string}          message
 */
function showFormBanner(form, message) {
    const prev = form.querySelector('.form-banner');
    if (prev) prev.remove();

    const banner = document.createElement('div');
    banner.className = 'form-banner flex items-start space-x-3 p-4 rounded-lg border border-neon-red/50 bg-neon-red/10 animate-shake';
    banner.innerHTML = `
        <svg class="w-5 h-5 text-neon-red flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1
                   0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clip-rule="evenodd"/>
        </svg>
        <p class="text-neon-red text-sm font-medium">${escapeHTML(message)}</p>
    `;

    form.insertBefore(banner, form.firstChild);
    banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/**
 * Show the animated success modal after a valid form submission.
 * Includes a "View Leaderboard" link back to index.html.
 */
function showSuccessModal() {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 z-50 flex items-center justify-center bg-primary-dark/90 backdrop-blur-sm animate-fade-in';
    modal.innerHTML = `
        <div class="bg-secondary-dark border-2 border-neon-cyan rounded-xl p-8 max-w-md w-full mx-4
                    shadow-2xl shadow-neon-cyan/50 animate-scale-up">
            <div class="text-center">
                <svg class="w-20 h-20 mx-auto mb-6 text-neon-cyan" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <h3 class="text-2xl font-heading font-bold text-neon-cyan mb-3">Registration Successful!</h3>
                <p class="text-text-secondary mb-7">
                    Welcome to <strong class="text-text-primary">THE THRESHOLD</strong>!
                    Your team has been entered and will appear on the leaderboard.
                </p>
                <div class="flex flex-col sm:flex-row gap-3 justify-center">
                    <button id="modal-close-btn"
                            class="px-7 py-3 bg-neon-cyan text-primary-dark font-bold rounded-lg
                                   hover:bg-neon-amber transition-all duration-300">
                        Got it!
                    </button>
                    <a href="index.html"
                       class="px-7 py-3 border-2 border-neon-cyan text-neon-cyan font-bold rounded-lg
                              hover:bg-neon-cyan hover:text-primary-dark transition-all duration-300 text-center">
                        View Leaderboard →
                    </a>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    const close = () => {
        modal.classList.add('animate-fade-out');
        setTimeout(() => modal.remove(), 300);
    };

    document.getElementById('modal-close-btn').addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
}

/**
 * Attach all validation listeners and the submit handler to the registration
 * form. Only called when the form element is present on the page.
 */
function setupFormValidation() {
    const form = document.getElementById('registration-form');
    if (!form) return;

    // ── Real-time blur + input feedback ──────────────────────────────────────
    form.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"]')
        .forEach(input => {
            input.addEventListener('blur',  () => validateSingleField(input));
            input.addEventListener('input', () => {
                if (input.classList.contains('border-neon-red')) clearFieldError(input);
            });
        });

    // Restore checkbox label colour when the user checks a previously-flagged box
    form.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.addEventListener('change', () => {
            if (cb.checked) {
                const label = cb.closest('.form-group')?.querySelector('.checkbox-label');
                if (label) label.classList.remove('text-neon-red');
            }
        });
    });

    // ── Submit handler ────────────────────────────────────────────────────────
    form.addEventListener('submit', function (e) {
        e.preventDefault();

        // Clear any previous form-level banner
        const prevBanner = form.querySelector('.form-banner');
        if (prevBanner) prevBanner.remove();

        let isValid = true;

        // Field-level validation rules
        const fieldRules = [
            { id: 'team-name',          fn: validateName,      label: 'Team name is required'               },
            { id: 'university',         fn: validateName,      label: 'University / College name is required' },
            { id: 'leader-first-name',  fn: validateName,      label: null },
            { id: 'leader-last-name',   fn: validateName,      label: null },
            { id: 'leader-email',       fn: validateEmail,     label: null },
            { id: 'leader-phone',       fn: validatePhone,     label: null },
            { id: 'student-id',         fn: validateStudentId, label: null },
            { id: 'emergency-contact',  fn: validateName,      label: 'Emergency contact name is required'  },
            { id: 'emergency-phone',    fn: validatePhone,     label: null },
        ];

        fieldRules.forEach(({ id, fn, label }) => {
            const el = document.getElementById(id);
            if (!el) return;
            const result = fn(el.value);
            if (!result.isValid) {
                showFieldError(el, label || result.message);
                isValid = false;
            }
        });

        // Required checkbox validation
        ['agreeTerms', 'agreeWaiver'].forEach(name => {
            const cb = form.querySelector(`input[name="${name}"]`);
            if (cb && !cb.checked) {
                const label = cb.closest('.form-group')?.querySelector('.checkbox-label');
                if (label) label.classList.add('text-neon-red');
                isValid = false;
            }
        });

        if (!isValid) {
            // Scroll to the first visible error and shake the submit button
            const firstError = form.querySelector('.error-message');
            if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });

            const submitBtn = form.querySelector('.btn-submit');
            if (submitBtn) {
                submitBtn.classList.add('animate-shake');
                setTimeout(() => submitBtn.classList.remove('animate-shake'), 500);
            }
            return;
        }

        // ── All fields valid — attempt to register the team ──────────────────
        const teamNameEl  = document.getElementById('team-name');
        const firstNameEl = document.getElementById('leader-first-name');
        const lastNameEl  = document.getElementById('leader-last-name');

        const result = registerTeam(
            teamNameEl.value,
            firstNameEl.value,
            lastNameEl.value
        );

        if (!result.success) {
            // Show form banner and highlight the team name field for duplicate errors
            showFormBanner(form, result.reason);
            if (result.reason.includes('already registered') && teamNameEl) {
                showFieldError(teamNameEl, 'This team name is already taken');
            }
            return;
        }

        // Registration succeeded
        showSuccessModal();
        setTimeout(() => form.reset(), 800);
    });

    console.log('Form validation ready.');
}

// ─────────────────────────────────────────────────────────────────────────────
// SHARED UI FEATURES  (both pages)
// ─────────────────────────────────────────────────────────────────────────────

/** Fade-in-on-scroll for all <section> elements via IntersectionObserver. */
function setupScrollAnimations() {
    document.querySelectorAll('section').forEach(s => s.classList.add('fade-in-section'));

    const observer = new IntersectionObserver(
        entries => entries.forEach(entry => {
            if (entry.isIntersecting) entry.target.classList.add('fade-in-visible');
        }),
        { threshold: 0.1, rootMargin: '0px 0px -100px 0px' }
    );

    document.querySelectorAll('.fade-in-section').forEach(el => observer.observe(el));
}

/** Parallax scroll + fade-out on the hero section (index.html only). */
function setupParallaxEffect() {
    const hero = document.querySelector('.hero-section');
    if (!hero) return;

    window.addEventListener('scroll', () => {
        const y = window.pageYOffset;
        if (y < window.innerHeight) {
            hero.style.transform = `translateY(${y * 0.5}px)`;
            hero.style.opacity   = String(1 - y / window.innerHeight);
        }
    }, { passive: true });
}

/** Full-screen mobile menu overlay with staggered link animations. */
function setupMobileMenu() {
    const toggle   = document.querySelector('.mobile-menu-toggle');
    const navLinks = document.querySelector('.nav-links');
    if (!toggle || !navLinks) return;

    const overlay = document.createElement('div');
    overlay.className = 'mobile-menu-overlay fixed inset-0 bg-primary-dark/95 backdrop-blur-md z-40 hidden';
    overlay.innerHTML = `<div class="flex flex-col items-center justify-center h-full space-y-8">${navLinks.innerHTML}</div>`;
    document.body.appendChild(overlay);

    overlay.querySelectorAll('a').forEach(a => {
        a.classList.add('text-3xl', 'font-heading', 'font-bold',
                        'text-text-primary', 'hover:text-neon-cyan',
                        'transition-colors', 'duration-300');
    });

    const closeMenu = () => {
        toggle.classList.remove('active');
        overlay.classList.add('animate-fade-out');
        setTimeout(() => {
            overlay.classList.add('hidden');
            overlay.classList.remove('animate-fade-out');
            document.body.style.overflow = '';
        }, 300);
    };

    toggle.addEventListener('click', function () {
        this.classList.toggle('active');
        if (overlay.classList.contains('hidden')) {
            overlay.classList.remove('hidden');
            overlay.classList.add('animate-fade-in');
            document.body.style.overflow = 'hidden';
        } else {
            closeMenu();
        }
    });

    overlay.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
    overlay.addEventListener('click', e => { if (e.target === overlay) closeMenu(); });
}

/** Smooth-scroll all in-page anchor links (accounts for fixed navbar height). */
function setupSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href === '#') { e.preventDefault(); return; }
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                window.scrollTo({ top: target.offsetTop - 80, behavior: 'smooth' });
            }
        });
    });
}

/** Ripple click animation on all buttons and CTA anchor elements. */
function setupButtonEffects() {
    document.querySelectorAll('button, .btn-primary, .btn-secondary').forEach(btn => {
        btn.addEventListener('click', function (e) {
            const ripple = document.createElement('span');
            const rect   = this.getBoundingClientRect();
            const size   = Math.max(rect.width, rect.height);
            ripple.style.cssText = `
                width:${size}px; height:${size}px;
                left:${e.clientX - rect.left - size / 2}px;
                top:${e.clientY - rect.top  - size / 2}px;
            `;
            ripple.classList.add('ripple-effect');
            this.style.position = 'relative';
            this.style.overflow = 'hidden';
            this.appendChild(ripple);
            setTimeout(() => ripple.remove(), 600);
        });
    });
}

/** 3-D perspective tilt on game cards (index.html challenges section). */
function setupCardTiltEffect() {
    document.querySelectorAll('.game-card').forEach(card => {
        card.addEventListener('mousemove', function (e) {
            const rect    = this.getBoundingClientRect();
            const rotateX = (e.clientY - rect.top  - rect.height / 2) / 20;
            const rotateY = (rect.width / 2 - (e.clientX - rect.left)) / 20;
            this.style.transform =
                `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`;
        });
        card.addEventListener('mouseleave', function () {
            this.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale(1)';
        });
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// UTILITY
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Escape a user-supplied string before inserting it as HTML.
 * Prevents XSS via team names, member names, etc.
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
    return String(str)
        .replace(/&/g,  '&amp;')
        .replace(/</g,  '&lt;')
        .replace(/>/g,  '&gt;')
        .replace(/"/g,  '&quot;')
        .replace(/'/g,  '&#39;');
}

// ─────────────────────────────────────────────────────────────────────────────
// INITIALISATION
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Boot sequence — detects which page is loaded, activates the right features.
 *
 *   index.html    → leaderboard (static + localStorage) + filter buttons
 *                   + parallax + card tilt + dev clear button
 *   register.html → form validation + localStorage save on success
 *   Both pages    → scroll animations, mobile menu, smooth scroll,
 *                   button ripple effects
 */
function init() {
    console.log('THE THRESHOLD — booting...');

    // Shared (both pages)
    setupScrollAnimations();
    setupMobileMenu();
    setupSmoothScroll();
    setupButtonEffects();

    // index.html
    if (document.getElementById('leaderboard-data')) {
        populateLeaderboard();
        setupFilterButtons();
        setupParallaxEffect();
        setupCardTiltEffect();
        injectClearButton();
    }

    // register.html
    if (document.getElementById('registration-form')) {
        setupFormValidation();
    }

    console.log('All systems ready.');
}

// Wait for the DOM to be fully parsed before running
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
