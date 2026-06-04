// MerkurXTip Football Ticket Generator Logic

// State management
const state = {
    matches: [],
    isLoading: false,
    
    // Ticket Generator State
    activeProfile: 'sigurica',
    generatedTicket: null,
    selections: new Map() // matchId -> selectedOutcomeCode
};

// API Endpoint
const API_URL = 'https://www.merkurxtip.rs/restapi/offer/sr/sport/S/mob?annex=0&desktopVersion=2.44.3.18&locale=sr';

// Mappings for bet outcomes to human readable names
const TIPOVI_MAP = {
    '1': { code: '1', name: '1', label: 'Pobeda domaćina' },
    '2': { code: '2', name: 'X', label: 'Nerešeno' },
    '3': { code: '3', name: '2', label: 'Pobeda gosta' },
    '24': { code: '24', name: '3+', label: 'Tri ili više golova' },
    '272': { code: '272', name: 'GG', label: 'Oba tima daju gol' },
    '287': { code: '287', name: '1&3+', label: 'Domaćin i 3+' },
    '288': { code: '288', name: '2&3+', label: 'Gost i 3+' },
    '289': { code: '289', name: '1-1&3+', label: 'Poluvreme/Kraj Domaćin i 3+' },
    '290': { code: '290', name: '2-2&3+', label: 'Poluvreme/Kraj Gost i 3+' },
    '419': { code: '419', name: '1&D2+', label: 'Domaćin i Domaćin 2+' },
    '420': { code: '420', name: '2&G2+', label: 'Gost i Gost 2+' }
};

// Profiles configuration for ticket generator
const TICKET_PROFILES = {
    sigurica: {
        name: 'Sigurica',
        minOdds: 4.0,
        maxOdds: 5.0,
        minPairs: 3,
        maxPairs: 4,
        minMatchOdds: 1.2,
        maxMatchOdds: 1.85,
        codes: ['1', '3', '24', '272', '419', '420', '289', '290']
    },
    realno: {
        name: 'Realno',
        minOdds: 12.0,
        maxOdds: 15.0,
        minPairs: 4,
        maxPairs: 5,
        minMatchOdds: 1.7,
        maxMatchOdds: 2.5,
        codes: ['1', '3', '24', '272', '419', '420', '289', '290', '287', '288']
    },
    neverica: {
        name: 'Neverica',
        minOdds: 100.0,
        maxOdds: Infinity,
        minPairs: 4,
        maxPairs: 5,
        minMatchOdds: 5.0,
        maxMatchOdds: Infinity,
        codes: [] // Empty means scan all keys where value > 5.0
    }
};

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refresh-btn'),
    retryBtn: document.getElementById('retry-btn'),
    apiStatusDot: document.getElementById('api-status-dot'),
    apiStatusText: document.getElementById('api-status-text'),
    
    // Generator DOM elements
    tabButtons: document.querySelectorAll('.ticket-type-tabs .tab-btn'),
    generateBtn: document.getElementById('generate-ticket-btn'),
    emptyTicketState: document.getElementById('empty-ticket-state'),
    ticketItems: document.getElementById('ticket-items'),
    ticketSummaryPanel: document.getElementById('ticket-summary-panel'),
    stakeInput: document.getElementById('stake-input'),
    potentialWinValue: document.getElementById('potential-win-value'),
    ticketPairsCount: document.getElementById('ticket-pairs-count'),
    ticketTotalOdds: document.getElementById('ticket-total-odds'),
    copyTicketBtn: document.getElementById('copy-ticket-btn'),
    
    // Containers
    loadingContainer: document.getElementById('loading-container'),
    errorContainer: document.getElementById('error-container'),
    generatorContent: document.getElementById('generator-content')
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    fetchData();
});

// Setup Events
function setupEventListeners() {
    // Refresh button
    elements.refreshBtn.addEventListener('click', () => {
        if (!state.isLoading) fetchData();
    });

    // Retry button
    elements.retryBtn.addEventListener('click', () => {
        fetchData();
    });

    // Ticket Generator Profile Tabs
    elements.tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            elements.tabButtons.forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-selected', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
            state.activeProfile = btn.getAttribute('data-type');
        });
    });

    // Generate ticket button
    elements.generateBtn.addEventListener('click', () => {
        handleTicketGeneration();
    });

    // Stake input event listener
    elements.stakeInput.addEventListener('input', () => {
        updatePotentialWin();
    });

    // Copy Ticket Button
    elements.copyTicketBtn.addEventListener('click', () => {
        copyTicketToClipboard();
    });
}

// Fetch matches from MerkurXTip API
async function fetchData() {
    setLoading(true);
    updateStatus('Povezivanje...', 'orange');
    
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        
        // Store matches
        state.matches = data.esMatches || [];
        
        // Reset selections
        state.selections.clear();
        state.generatedTicket = null;
        resetTicketUI();
        
        const now = new Date();
        const timeString = now.toTimeString().split(' ')[0];
        updateStatus(`Ažurirano u ${timeString}`, 'green');
        setLoading(false);
    } catch (error) {
        console.error("Greška pri preuzimanju mečeva:", error);
        updateStatus('Greška pri učitavanju', 'orange');
        showError(error.message);
    }
}

// Set Loading state UI
function setLoading(loading) {
    state.isLoading = loading;
    if (loading) {
        elements.loadingContainer.style.display = 'flex';
        elements.generatorContent.style.display = 'none';
        elements.errorContainer.style.display = 'none';
        elements.refreshBtn.classList.add('loading');
        elements.generateBtn.disabled = true;
    } else {
        elements.loadingContainer.style.display = 'none';
        elements.generatorContent.style.display = 'block';
        elements.refreshBtn.classList.remove('loading');
        elements.generateBtn.disabled = false;
    }
}

// Show Error UI
function showError(msg) {
    elements.loadingContainer.style.display = 'none';
    elements.generatorContent.style.display = 'none';
    elements.errorContainer.style.display = 'flex';
    const errEl = document.getElementById('error-message');
    if (errEl) {
        errEl.textContent = `Nije moguće preuzeti podatke sa API-ja. Proverite internet konekciju. Detalji: ${msg}`;
    }
}

// Update API Status
function updateStatus(text, dotClass) {
    elements.apiStatusText.textContent = text;
    elements.apiStatusDot.className = `pulse-dot ${dotClass}`;
}

// Reset ticket UI states
function resetTicketUI() {
    elements.emptyTicketState.style.display = 'flex';
    elements.ticketItems.style.display = 'none';
    elements.ticketSummaryPanel.style.display = 'none';
}

// Handle Click on Ticket Generation
function handleTicketGeneration() {
    const textEl = elements.generateBtn.querySelector('.btn-text');
    const loaderEl = elements.generateBtn.querySelector('.btn-loader');
    
    textEl.textContent = 'GENERISANJE...';
    loaderEl.style.display = 'inline-flex';
    elements.generateBtn.disabled = true;
    
    setTimeout(() => {
        try {
            const ticket = generateTicketAlg(state.activeProfile);
            if (ticket) {
                state.generatedTicket = ticket;
                
                // Sync active selections
                state.selections.clear();
                ticket.items.forEach(item => {
                    state.selections.set(item.match.id, item.outcomeCode);
                });
                
                // Render Ticket panel contents
                renderTicketSlip(ticket);
            } else {
                alert(`Nije moguće generisati tiket tipa "${TICKET_PROFILES[state.activeProfile].name}" sa trenutnom ponudom. Pokušajte ponovo ili osvežite ponudu.`);
            }
        } catch (err) {
            console.error("Greška pri generisanju:", err);
            alert("Došlo je do greške prilikom obrade mečeva.");
        } finally {
            textEl.textContent = 'GENERIŠI TIKET';
            loaderEl.style.display = 'none';
            elements.generateBtn.disabled = false;
        }
    }, 400);
}

// Ticket Generation Core Algorithm
function generateTicketAlg(profileType) {
    const profile = TICKET_PROFILES[profileType];
    
    // Time boundaries (Today's offer extends up to 09:00 AM of the next day)
    const now = new Date();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0, 0).getTime();
    const maxTime = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 23, 59, 59, 999).getTime();
    
    // Step 1: Find eligible matches and outcomes
    const candidates = [];
    state.matches.forEach(match => {
        if (match.blocked === true) return;
        if (!match.odds) return;
        
        // Time constraint: Match must not start today, and must not start after 3 days
        const t = match.kickOffTime;
        if (t <= endOfToday || t > maxTime) return;
        
        const eligibleOutcomes = [];
        
        if (profileType === 'neverica') {
            // "Neverica" scans all odds > minMatchOdds
            Object.keys(match.odds).forEach(code => {
                const oddVal = match.odds[code];
                if (oddVal && typeof oddVal === 'number' && oddVal >= profile.minMatchOdds) {
                    const mapItem = TIPOVI_MAP[code];
                    eligibleOutcomes.push({
                        code: code,
                        name: mapItem ? mapItem.name : `Tip [Šifra ${code}]`,
                        label: mapItem ? mapItem.label : `Outcome code ${code}`,
                        odd: oddVal
                    });
                }
            });
        } else {
            // "Sigurica" and "Realno" filter by specific code list and individual bounds
            profile.codes.forEach(code => {
                const oddVal = match.odds[code];
                if (oddVal && typeof oddVal === 'number' && oddVal >= profile.minMatchOdds && oddVal <= profile.maxMatchOdds) {
                    const mapItem = TIPOVI_MAP[code];
                    eligibleOutcomes.push({
                        code: code,
                        name: mapItem ? mapItem.name : code,
                        label: mapItem ? mapItem.label : `Šifra ${code}`,
                        odd: oddVal
                    });
                }
            });
        }
        
        if (eligibleOutcomes.length > 0) {
            candidates.push({
                match: match,
                outcomes: eligibleOutcomes
            });
        }
    });
    
    // Check if candidates size is sufficient
    if (candidates.length < profile.minPairs) {
        return null;
    }
    
    let bestTicket = null;
    let attempts = 0;
    const maxAttempts = 6000;
    
    // Dynamic relaxation bounds (in case search is too tight)
    let currentMinOdds = profile.minOdds;
    let currentMaxOdds = profile.maxOdds;
    
    while (attempts < maxAttempts) {
        attempts++;
        
        // Relax search constraints slightly every 1500 failed attempts (max 3 times)
        if (attempts % 1500 === 0 && profileType !== 'neverica') {
            currentMinOdds *= 0.9;
            currentMaxOdds *= 1.1;
        }
        
        // 1. Choose a random size
        const targetPairs = Math.floor(Math.random() * (profile.maxPairs - profile.minPairs + 1)) + profile.minPairs;
        
        // 2. Shuffle candidates
        const shuffled = [...candidates].sort(() => 0.5 - Math.random());
        const selectedMatches = shuffled.slice(0, Math.min(targetPairs, shuffled.length));
        
        if (selectedMatches.length < profile.minPairs) continue;
        
        // 3. Select a random outcome for each match
        const ticketItems = [];
        let totalOdds = 1.0;
        
        selectedMatches.forEach(item => {
            const outcome = item.outcomes[Math.floor(Math.random() * item.outcomes.length)];
            ticketItems.push({
                match: item.match,
                outcomeCode: outcome.code,
                outcomeName: outcome.name,
                outcomeLabel: outcome.label,
                odd: outcome.odd
            });
            totalOdds *= outcome.odd;
        });
        
        // 4. Validate total odds boundary
        if (totalOdds >= currentMinOdds && totalOdds <= currentMaxOdds) {
            bestTicket = {
                profile: profileType,
                profileName: profile.name,
                items: ticketItems,
                totalOdds: totalOdds
            };
            break;
        }
    }
    
    console.log(`Ticket generation completed in ${attempts} iterations.`);
    return bestTicket;
}

// Render generated ticket slip
function renderTicketSlip(ticket) {
    elements.emptyTicketState.style.display = 'none';
    elements.ticketItems.style.display = 'flex';
    elements.ticketSummaryPanel.style.display = 'flex';
    
    elements.ticketItems.innerHTML = '';
    
    ticket.items.forEach(item => {
        const itemEl = document.createElement('div');
        itemEl.className = 'ticket-item-row';
        
        const leagueName = item.match.leagueName || 'Liga';
        const formattedDate = formatKickOffTime(item.match.kickOffTime);
        
        itemEl.innerHTML = `
            <div class="ticket-item-header">
                <span class="ticket-item-team" title="${item.match.home} - ${item.match.away}">
                    ${abbreviateTeamName(item.match.home)} - ${abbreviateTeamName(item.match.away)}
                </span>
                <div class="ticket-item-right" style="display: flex; align-items: center; gap: 8px;">
                    <span class="ticket-item-odds" style="font-weight: 700; color: var(--primary);">${item.odd.toFixed(2)}</span>
                    <button class="btn-replace-item" title="Zameni par" style="background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 2px; border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; transition: var(--transition-fast);">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" style="transition: transform 0.4s ease;">
                            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path>
                        </svg>
                    </button>
                </div>
            </div>
            <div class="ticket-item-body" style="display: flex; justify-content: space-between; align-items: center; font-size: 11px;">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span class="ticket-item-bet" style="color: var(--accent); font-weight: 700; background: rgba(0, 150, 255, 0.08); padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(0, 150, 255, 0.15);">${item.outcomeName}</span>
                    <span class="ticket-item-time" style="color: var(--text-dim); font-weight: 500;">${formattedDate.date} ${formattedDate.time}</span>
                </div>
                <span class="ticket-item-league" title="${leagueName}" style="color: var(--text-dim); font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 120px;">${leagueName}</span>
            </div>
        `;
        
        // Attach event listener for the replace button
        const replaceBtn = itemEl.querySelector('.btn-replace-item');
        replaceBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            replaceTicketItem(item.match.id);
        });
        
        elements.ticketItems.appendChild(itemEl);
    });
    
    // Update summary labels
    elements.ticketPairsCount.textContent = ticket.items.length;
    elements.ticketTotalOdds.textContent = ticket.totalOdds.toFixed(2);
    
    // Update potential win value
    updatePotentialWin();
}

// Replace a specific match in the generated ticket with a new one
function replaceTicketItem(matchId) {
    if (!state.generatedTicket) return;
    
    const ticket = state.generatedTicket;
    const otherItems = ticket.items.filter(item => item.match.id !== matchId);
    
    // Calculate cumulative odds of the remaining matches
    let otherOddsProduct = 1.0;
    otherItems.forEach(item => {
        otherOddsProduct *= item.odd;
    });
    
    const profileType = ticket.profile;
    const profile = TICKET_PROFILES[profileType];
    
    // Date/time constraint boundaries (Today's offer extends up to 09:00 AM of the next day)
    const now = new Date();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0, 0).getTime();
    const maxTime = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 23, 59, 59, 999).getTime();
    
    // Match IDs already in the ticket (excluding the one being replaced)
    const currentMatchIds = new Set(otherItems.map(item => item.match.id));
    
    // Collect all replacement candidates
    const candidates = [];
    state.matches.forEach(match => {
        if (match.blocked === true) return;
        if (!match.odds) return;
        if (currentMatchIds.has(match.id)) return;
        
        // Time filter: Not today, and not starting after 3 days
        const t = match.kickOffTime;
        if (t <= endOfToday || t > maxTime) return;
        
        const eligibleOutcomes = [];
        
        if (profileType === 'neverica') {
            Object.keys(match.odds).forEach(code => {
                const oddVal = match.odds[code];
                if (oddVal && typeof oddVal === 'number' && oddVal >= profile.minMatchOdds) {
                    const mapItem = TIPOVI_MAP[code];
                    eligibleOutcomes.push({
                        code: code,
                        name: mapItem ? mapItem.name : `Tip [Šifra ${code}]`,
                        label: mapItem ? mapItem.label : `Outcome code ${code}`,
                        odd: oddVal
                    });
                }
            });
        } else {
            profile.codes.forEach(code => {
                const oddVal = match.odds[code];
                if (oddVal && typeof oddVal === 'number' && oddVal >= profile.minMatchOdds && oddVal <= profile.maxMatchOdds) {
                    const mapItem = TIPOVI_MAP[code];
                    eligibleOutcomes.push({
                        code: code,
                        name: mapItem ? mapItem.name : code,
                        label: mapItem ? mapItem.label : `Šifra ${code}`,
                        odd: oddVal
                    });
                }
            });
        }
        
        if (eligibleOutcomes.length > 0) {
            candidates.push({
                match: match,
                outcomes: eligibleOutcomes
            });
        }
    });
    
    if (candidates.length === 0) {
        alert("Nije moguće pronaći slobodan meč koji ispunjava kriterijume.");
        return;
    }
    
    // Loop to find a match that also satisfies the cumulative odds range
    let bestReplacement = null;
    let currentMinOdds = profile.minOdds;
    let currentMaxOdds = profile.maxOdds;
    
    // 4 attempts of relaxation
    for (let relax = 0; relax < 4; relax++) {
        if (relax > 0 && profileType !== 'neverica') {
            currentMinOdds *= 0.9;
            currentMaxOdds *= 1.1;
        }
        
        const potentialMatches = [];
        candidates.forEach(cand => {
            cand.outcomes.forEach(outcome => {
                const newTotalOdds = otherOddsProduct * outcome.odd;
                if (newTotalOdds >= currentMinOdds && newTotalOdds <= currentMaxOdds) {
                    potentialMatches.push({
                        match: cand.match,
                        outcome: outcome
                    });
                }
            });
        });
        
        if (potentialMatches.length > 0) {
            bestReplacement = potentialMatches[Math.floor(Math.random() * potentialMatches.length)];
            break;
        }
    }
    
    if (bestReplacement) {
        // Construct replacement item
        const replacementItem = {
            match: bestReplacement.match,
            outcomeCode: bestReplacement.outcome.code,
            outcomeName: bestReplacement.outcome.name,
            outcomeLabel: bestReplacement.outcome.label,
            odd: bestReplacement.outcome.odd
        };
        
        const idx = ticket.items.findIndex(item => item.match.id === matchId);
        if (idx !== -1) {
            ticket.items[idx] = replacementItem;
            
            // Recalculate total odds
            let newTotalOdds = 1.0;
            ticket.items.forEach(item => {
                newTotalOdds *= item.odd;
            });
            ticket.totalOdds = newTotalOdds;
            
            // Update selections map
            state.selections.clear();
            ticket.items.forEach(item => {
                state.selections.set(item.match.id, item.outcomeCode);
            });
            
            // Rerender the slip
            renderTicketSlip(ticket);
        }
    } else {
        alert("Nije moguće pronaći odgovarajuću zamenu sa trenutnim kvotama da bi se očuvao opseg ukupne kvote.");
    }
}

// Abbreviate team names to fit row nicely
function abbreviateTeamName(name) {
    if (!name) return '';
    if (name.length > 30) {
        return name.slice(0, 28) + '...';
    }
    return name;
}

// Recalculate potential win from stake input
function updatePotentialWin() {
    if (!state.generatedTicket) return;
    
    let stake = parseFloat(elements.stakeInput.value);
    if (isNaN(stake) || stake < 0) {
        stake = 0;
    }
    
    const totalOdds = state.generatedTicket.totalOdds;
    const potentialWin = stake * totalOdds;
    
    elements.potentialWinValue.textContent = potentialWin.toLocaleString('sr-RS', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + ' RSD';
}

// Copy ticket details to clipboard
function copyTicketToClipboard() {
    if (!state.generatedTicket) return;
    
    const ticket = state.generatedTicket;
    let text = `=== MERKURXTIP TIKET (${ticket.profileName.toUpperCase()}) ===\n\n`;
    
    ticket.items.forEach((item, index) => {
        const formattedDate = formatKickOffTime(item.match.kickOffTime);
        text += `${index + 1}. [${formattedDate.date} ${formattedDate.time}] ${item.match.home} - ${item.match.away}\n`;
        text += `   Tip: ${item.outcomeName} (${item.outcomeLabel}) | Kvota: ${item.odd.toFixed(2)}\n`;
        text += `----------------------------------------\n`;
    });
    
    const stake = parseFloat(elements.stakeInput.value) || 100;
    const returnVal = stake * ticket.totalOdds;
    
    text += `\nUkupno parova: ${ticket.items.length}\n`;
    text += `Ukupna kvota: ${ticket.totalOdds.toFixed(2)}\n`;
    text += `Uplata: ${stake} RSD\n`;
    text += `Mogući dobitak: ${returnVal.toFixed(2)} RSD\n`;
    text += `\nGenerisano na Tiket Generatoru. Srećno! 🍀`;
    
    navigator.clipboard.writeText(text).then(() => {
        alert('Tiket je kopiran u clipboard!');
    }).catch(err => {
        console.error('Nije moguće kopirati tiket: ', err);
        const matchCodes = ticket.items.map(i => `${i.match.home}-${i.match.away}: ${i.outcomeName}`).join(', ');
        alert(`Kopiranje nije uspelo. Šifre: ${matchCodes}`);
    });
}

// Format kick-off milliseconds epoch
function formatKickOffTime(ms) {
    const d = new Date(ms);
    const now = new Date();
    
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    
    // "Danas" includes matches up to 09:00 AM of the next day
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
    const endOfDanasRange = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0, 0).getTime();
    
    const isDanasRange = ms >= startOfToday && ms <= endOfDanasRange;
                    
    const dateText = isDanasRange ? 'Danas' : `${day}.${month}.`;
    const timeText = `${hours}:${minutes}`;
    
    return {
        date: dateText,
        time: timeText
    };
}
