// Global variables
let currentData = [];
let randomizedIndices = []; // For random order
let currentItem = null;
let quizMode = 'mixed';
let selectedDataset = 'bollards'; // 'bollards' or 'poles'
let selectedContinents = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania']; // Default: all continents
let countryFilter = {}; // country name -> false = excluded. Missing/true = included (so new countries default in)
let lastShownIndex = -1; // prevents showing the same item twice in a row
let currentQuestionType = 'standard'; // 'standard' or 'choose_from_country'
let pendingNewItem = null; // new item shown but not yet acknowledged; stays "unseen" until user clicks Next
let lastGuess = null;         // text the user typed for the current review question
let lastGuessCorrect = null;  // whether that guess matched the answer
let sessionStats = {
    correct: 0,
    total: 0,
    newSeen: 0
};

// Local storage keys - now dataset-specific for stats
const STORAGE_KEYS = {
    SEEN_ITEMS: 'quiz_seen_items',
    LEARNING_DATA: 'quiz_learning_data',
    STATS: 'quiz_stats',
    SELECTED_CONTINENTS: 'quiz_continents',
    SELECTED_DATASET: 'quiz_dataset'
};

// Get dataset-specific storage keys
function getDatasetStorageKeys() {
    return {
        SEEN_ITEMS: `quiz_seen_items_${selectedDataset}`,
        LEARNING_DATA: `quiz_learning_data_${selectedDataset}`,
        STATS: `quiz_stats_${selectedDataset}`,
        SELECTED_COUNTRIES: `quiz_countries_${selectedDataset}`, // Per-dataset country filter
        SELECTED_CONTINENTS: STORAGE_KEYS.SELECTED_CONTINENTS, // Shared across datasets
        SELECTED_DATASET: STORAGE_KEYS.SELECTED_DATASET // Shared across datasets
    };
}

// Load data based on selected dataset
async function loadCurrentData() {
    try {
        const fileName = selectedDataset === 'bollards' ? 'bollards.json' : 'poles.json';
        console.log(`Loading data from ${fileName} for dataset: ${selectedDataset}`);
        
        // Add cache busting to ensure fresh data
        const response = await fetch(`${fileName}?t=${Date.now()}`);
        const data = await response.json();
        currentData = data.bollards; // Both files use 'bollards' field
        
        // Create randomized indices array
        randomizedIndices = Array.from({length: currentData.length}, (_, i) => i);
        shuffleArray(randomizedIndices);
        
        console.log(`Successfully loaded ${currentData.length} ${selectedDataset} items`);
        console.log(`First item:`, currentData[0]);
        return true;
    } catch (error) {
        console.error(`Error loading ${selectedDataset} data:`, error);
        document.getElementById('loadingScreen').innerHTML = 
            `<h3>Error loading data</h3><p>Please make sure ${selectedDataset}.json is in the same directory.</p>`;
        return false;
    }
}

// Load dataset counts for display
async function loadDatasetCounts() {
    try {
        const [bollardsResponse, polesResponse] = await Promise.all([
            fetch('bollards.json'),
            fetch('poles.json')
        ]);
        
        const bollardsData = await bollardsResponse.json();
        const polesData = await polesResponse.json();
        
        document.getElementById('bollardsCount').textContent = `${bollardsData.total_entries} items`;
        document.getElementById('polesCount').textContent = `${polesData.total_entries} items`;
    } catch (error) {
        console.error('Error loading dataset counts:', error);
        document.getElementById('bollardsCount').textContent = 'Error loading';
        document.getElementById('polesCount').textContent = 'Error loading';
    }
}

// Fisher-Yates shuffle algorithm
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// Re-randomize bollards order
function rerandomizeBollards() {
    shuffleArray(randomizedIndices);
}

// Go back to menu
function goBackToMenu() {
    // Drop any unacknowledged new item so it stays unseen.
    pendingNewItem = null;

    // Reset session stats
    sessionStats = {
        correct: 0,
        total: 0,
        newSeen: 0
    };
    
    // Show mode selection, hide quiz
    document.getElementById('modeSelection').classList.remove('hidden');
    document.getElementById('quizArea').classList.add('hidden');
    document.getElementById('backBtn').classList.add('hidden');
    
    // Update stats display
    updateStats();
}

// Dataset selection functions
function loadSelectedDataset() {
    const saved = localStorage.getItem(STORAGE_KEYS.SELECTED_DATASET);
    if (saved) {
        selectedDataset = saved;
        // Update radio button to match saved selection
        document.querySelector(`input[name="dataset"][value="${selectedDataset}"]`).checked = true;
    }
    updateDatasetUI();
}

function saveSelectedDataset() {
    localStorage.setItem(STORAGE_KEYS.SELECTED_DATASET, selectedDataset);
}

function updateSelectedDataset() {
    const selectedRadio = document.querySelector('input[name="dataset"]:checked');
    if (selectedRadio) {
        const previousDataset = selectedDataset;
        selectedDataset = selectedRadio.value;
        saveSelectedDataset();
        updateDatasetUI();
        
        // If dataset changed, clear current data to force reload
        if (previousDataset !== selectedDataset) {
            currentData = [];
            randomizedIndices = [];
            console.log(`Dataset switched to ${selectedDataset}, data cleared for reload`);
        }

        loadCountryFilter();   // each dataset has its own country filter
        buildCountryList();     // reloads data + repaints the list
        updateStats(); // Update stats to reflect new dataset
    }
}

function updateDatasetUI() {
    // Update the title based on dataset
    const title = selectedDataset === 'bollards' ? '🚧 Bollards Learning Quiz' : '⚡ Utility Poles Learning Quiz';
    document.querySelector('.header h1').textContent = title;
    
    // Update question text placeholder
    const itemName = selectedDataset === 'bollards' ? 'bollard' : 'utility pole';
    // This will be updated when questions load
}

function getItemName() {
    return selectedDataset === 'bollards' ? 'bollard' : 'utility pole';
}

function getItemNamePlural() {
    return selectedDataset === 'bollards' ? 'bollards' : 'utility poles';
}

// Continent selection functions
function loadSelectedContinents() {
    const saved = localStorage.getItem(STORAGE_KEYS.SELECTED_CONTINENTS);
    if (saved) {
        selectedContinents = JSON.parse(saved);
        // Update checkboxes to match saved selection
        document.querySelectorAll('.continent-checkbox input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked = selectedContinents.includes(checkbox.value);
        });
    }
    updateContinentStatus();
}

function saveSelectedContinents() {
    localStorage.setItem(STORAGE_KEYS.SELECTED_CONTINENTS, JSON.stringify(selectedContinents));
}

function updateSelectedContinents() {
    selectedContinents = [];
    document.querySelectorAll('.continent-checkbox input[type="checkbox"]:checked').forEach(checkbox => {
        selectedContinents.push(checkbox.value);
    });
    
    saveSelectedContinents();
    updateContinentStatus();
    buildCountryList(); // country list depends on which continents are active
    updateStats(); // Update stats to reflect new filtering
}

function selectAllContinents() {
    document.querySelectorAll('.continent-checkbox input[type="checkbox"]').forEach(checkbox => {
        checkbox.checked = true;
    });
    updateSelectedContinents();
}

function clearAllContinents() {
    document.querySelectorAll('.continent-checkbox input[type="checkbox"]').forEach(checkbox => {
        checkbox.checked = false;
    });
    updateSelectedContinents();
}

function updateContinentStatus() {
    const statusEl = document.getElementById('continentStatus');
    if (selectedContinents.length === 0) {
        statusEl.textContent = '⚠️ Please select at least one continent';
        statusEl.style.color = 'var(--hazard)';
    } else if (selectedContinents.length === 6) {
        statusEl.textContent = 'All continents selected';
        statusEl.style.color = '';
    } else {
        statusEl.textContent = `${selectedContinents.length} continent${selectedContinents.length > 1 ? 's' : ''} selected: ${selectedContinents.join(', ')}`;
        statusEl.style.color = '';
    }
}

// A country is included unless explicitly toggled off
function countryIncluded(country) {
    return countryFilter[country] !== false;
}

// An item passes the current continent + country filters
function itemPassesFilters(item) {
    return selectedContinents.includes(item.continent) && countryIncluded(item.country);
}

// Get filtered items based on selected continents and countries
function getFilteredItems() {
    if (selectedContinents.length === 0) {
        return []; // No continents selected
    }
    return currentData.filter(itemPassesFilters);
}

// Get filtered indices based on selected continents and countries
function getFilteredIndices() {
    if (selectedContinents.length === 0) {
        return []; // No continents selected
    }
    return randomizedIndices.filter(index => itemPassesFilters(currentData[index]));
}

// Country filter persistence (per dataset)
function loadCountryFilter() {
    const keys = getDatasetStorageKeys();
    const saved = localStorage.getItem(keys.SELECTED_COUNTRIES);
    countryFilter = saved ? JSON.parse(saved) : {};
}

function saveCountryFilter() {
    const keys = getDatasetStorageKeys();
    localStorage.setItem(keys.SELECTED_COUNTRIES, JSON.stringify(countryFilter));
}

// Distinct country names available within the currently selected continents
function getCountriesInSelectedContinents() {
    const set = new Set();
    currentData.forEach(item => {
        if (selectedContinents.includes(item.continent)) set.add(item.country);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
}

// Make sure currentData is available while on the menu (lazy load)
async function ensureMenuData() {
    if (currentData.length === 0) {
        await loadCurrentData();
    }
}

function buildCountryList() {
    return ensureMenuData().then(() => {
        const listEl = document.getElementById('countryList');
        if (!listEl) return;
        const search = (document.getElementById('countrySearch')?.value || '').toLowerCase().trim();
        const countries = getCountriesInSelectedContinents();
        listEl.innerHTML = '';

        countries.forEach(country => {
            if (search && !country.toLowerCase().includes(search)) return;
            const label = document.createElement('label');
            label.className = 'country-checkbox';
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.value = country;
            input.checked = countryIncluded(country);
            input.addEventListener('change', () => {
                countryFilter[country] = input.checked;
                saveCountryFilter();
                updateCountryStatus();
                updateStats();
            });
            const span = document.createElement('span');
            span.textContent = country;
            label.appendChild(input);
            label.appendChild(span);
            listEl.appendChild(label);
        });

        if (!listEl.children.length) {
            listEl.innerHTML = '<div class="country-empty">No countries match.</div>';
        }
        updateCountryStatus();
    });
}

function updateCountryStatus() {
    const el = document.getElementById('countryStatus');
    if (!el) return;
    const countries = getCountriesInSelectedContinents();
    const total = countries.length;
    const included = countries.filter(countryIncluded).length;
    if (total === 0) {
        el.textContent = 'No countries available';
    } else if (included === total) {
        el.textContent = `All ${total} countries included`;
    } else if (included === 0) {
        el.textContent = '⚠️ No countries selected — pick at least one';
    } else {
        el.textContent = `Focusing on ${included} of ${total} countries`;
    }
}

function setAllCountries(value) {
    getCountriesInSelectedContinents().forEach(country => { countryFilter[country] = value; });
    saveCountryFilter();
    buildCountryList();
    updateStats();
}

function selectAllCountries() { setAllCountries(true); }
function clearAllCountries() { setAllCountries(false); }

// Local storage utilities
function getSeenItems() {
    const keys = getDatasetStorageKeys();
    const seen = localStorage.getItem(keys.SEEN_ITEMS);
    return seen ? JSON.parse(seen) : {};
}

function markItemAsSeen(itemIndex, difficulty = 3) {
    const seen = getSeenItems();
    const now = Date.now();
    
    // Get existing item data or create new
    const existingItem = seen[itemIndex] || {
        score: 0,
        timesReviewed: 0,
        correctStreak: 0,
        wrongStreak: 0,
        firstSeen: now,
        averageTime: 0,
        totalReactions: 0
    };
    
    // Calculate score changes based on difficulty
    const scoreChanges = {
        1: -3, // Again: -3 points (major penalty)
        2: -1, // Hard: -1 point (minor penalty)
        3: +1, // Good: +1 point (small reward)
        4: +2  // Easy: +2 points (good reward)
    };
    
    // Update score. A miss (Again/Hard) caps the score at 0 or below, so the
    // item can never be one good guess away from mastery again — the streak
    // has to be rebuilt. Chronically-failed items can still go negative for
    // shorter review intervals.
    const adjusted = existingItem.score + scoreChanges[difficulty];
    const newScore = difficulty < 3
        ? Math.max(-10, Math.min(0, adjusted))
        : Math.max(-10, Math.min(20, adjusted));
    
    // Update streaks
    const newCorrectStreak = difficulty >= 3 ? (existingItem.correctStreak + 1) : 0;
    const newWrongStreak = difficulty < 3 ? (existingItem.wrongStreak + 1) : 0;
    
    // Calculate dynamic interval based on score and performance
    const nextReview = calculateNextReview(now, newScore, newCorrectStreak, newWrongStreak, existingItem.timesReviewed);
    
    seen[itemIndex] = {
        ...existingItem,
        lastSeen: now,
        nextReview: nextReview,
        difficulty: difficulty,
        score: newScore,
        timesReviewed: existingItem.timesReviewed + 1,
        correctStreak: newCorrectStreak,
        wrongStreak: newWrongStreak
    };
    
    const keys = getDatasetStorageKeys();
    localStorage.setItem(keys.SEEN_ITEMS, JSON.stringify(seen));
    
    // Debug log
    console.log(`Item ${itemIndex}: difficulty ${difficulty}, score ${existingItem.score} → ${newScore}, next review in ${Math.round((nextReview - now) / (1000 * 60 * 60 * 24))} days`);
}

// Wipe an item's progress back to zero (used when a mastered item is missed).
function resetItemProgress(itemIndex) {
    const seen = getSeenItems();
    const item = seen[itemIndex];
    if (!item) return;
    const now = Date.now();
    item.score = 0;
    item.correctStreak = 0;
    item.wrongStreak = 1;
    item.difficulty = 1;
    item.nextReview = calculateNextReview(now, 0, 0, 1, item.timesReviewed);
    seen[itemIndex] = item;
    const keys = getDatasetStorageKeys();
    localStorage.setItem(keys.SEEN_ITEMS, JSON.stringify(seen));
    console.log(`Item ${itemIndex} was mastered and missed → progress reset to 0`);
}

// Weighted selection function that favors difficult items
function weightedSelection(items, seenData, count = Math.min(10, items.length)) {
    if (items.length === 0) return [];
    
    // Calculate weights: lower scores get higher weights (more likely to be selected)
    const weights = items.map(index => {
        const itemData = seenData[index] || { score: 0 };
        const score = itemData.score;
        
        // Convert score to weight: lower scores = higher weights
        // Score range: -10 to +20, Weight range: 30 to 1
        let weight = Math.max(1, 31 + score * -1); // Invert and scale
        
        // Boost weight for items with wrong streaks
        if (itemData.wrongStreak > 0) {
            weight *= (1 + itemData.wrongStreak * 0.5);
        }
        
        // Reduce weight for items with long correct streaks
        if (itemData.correctStreak > 2) {
            weight *= Math.max(0.1, 1 - (itemData.correctStreak - 2) * 0.2);
        }
        
        return weight;
    });
    
    // Select items based on weighted probabilities
    const selectedItems = [];
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    
    for (let i = 0; i < count && selectedItems.length < items.length; i++) {
        let random = Math.random() * totalWeight;
        let selectedIndex = -1;
        
        for (let j = 0; j < items.length; j++) {
            if (selectedItems.includes(items[j])) continue; // Skip already selected
            
            random -= weights[j];
            if (random <= 0) {
                selectedIndex = j;
                break;
            }
        }
        
        if (selectedIndex >= 0) {
            selectedItems.push(items[selectedIndex]);
        }
    }
    
    return selectedItems.length > 0 ? selectedItems : [items[0]]; // Fallback
}

function calculateNextReview(now, score, correctStreak, wrongStreak, timesReviewed) {
    // Base intervals in days based on score
    let baseDays;
    
    if (score <= -5) {
        baseDays = 0.5; // 12 hours for very problematic items
    } else if (score <= -2) {
        baseDays = 1; // 1 day for problematic items
    } else if (score <= 0) {
        baseDays = 2; // 2 days for slightly problematic
    } else if (score <= 3) {
        baseDays = 4; // 4 days for decent performance
    } else if (score <= 7) {
        baseDays = 8; // 8 days for good performance
    } else if (score <= 12) {
        baseDays = 16; // 16 days for very good performance
    } else {
        baseDays = 30; // 30 days for mastered items
    }
    
    // Adjust based on correct streak (longer intervals for consistent success)
    if (correctStreak >= 5) {
        baseDays *= 2; // Double interval for 5+ correct in a row
    } else if (correctStreak >= 3) {
        baseDays *= 1.5; // 50% longer for 3+ correct
    }
    
    // Adjust based on wrong streak (shorter intervals for mistakes)
    if (wrongStreak >= 3) {
        baseDays *= 0.3; // Much shorter for 3+ wrong in a row
    } else if (wrongStreak >= 2) {
        baseDays *= 0.5; // Shorter for 2+ wrong
    }
    
    // Experience factor (items you've seen more get slightly longer intervals)
    if (timesReviewed > 10) {
        baseDays *= 1.2;
    } else if (timesReviewed > 5) {
        baseDays *= 1.1;
    }
    
    // Add some randomization to prevent all items clustering
    const randomFactor = 0.8 + (Math.random() * 0.4); // ±20% randomization
    baseDays *= randomFactor;
    
    // Convert to milliseconds and return
    return now + (baseDays * 24 * 60 * 60 * 1000);
}

function getLearningData() {
    const keys = getDatasetStorageKeys();
    const data = localStorage.getItem(keys.LEARNING_DATA);
    return data ? JSON.parse(data) : { mastered: [], learning: [], new: [] };
}

function updateLearningData(itemIndex, category) {
    const data = getLearningData();
    
    // Remove from all categories first
    data.mastered = data.mastered.filter(i => i !== itemIndex);
    data.learning = data.learning.filter(i => i !== itemIndex);
    data.new = data.new.filter(i => i !== itemIndex);
    
    // Add to appropriate category
    if (category === 'mastered') {
        data.mastered.push(itemIndex);
    } else if (category === 'learning') {
        data.learning.push(itemIndex);
    }
    
    const keys = getDatasetStorageKeys();
    localStorage.setItem(keys.LEARNING_DATA, JSON.stringify(data));
}

// Quiz logic
//
// Selection rules:
//  - Mastered items are never shown (that is the whole point of "mastered").
//  - Review items respect their nextReview schedule; not-due items are only
//    used as a last resort so practice can continue, and never the item that
//    was just shown.
//  - The same item is never shown twice in a row.
function getNextItem() {
    const seen = getSeenItems();
    const learningData = getLearningData();
    const masteredSet = new Set(learningData.mastered);
    const now = Date.now();

    const filteredIndices = getFilteredIndices();
    if (filteredIndices.length === 0) {
        return null; // No items available for selected filters
    }

    const newItems = filteredIndices.filter(index => !seen[index]);
    const notMastered = filteredIndices.filter(index => seen[index] && !masteredSet.has(index));
    const dueItems = notMastered.filter(index => seen[index].nextReview <= now);
    const notDueItems = notMastered.filter(index => seen[index].nextReview > now);

    // Mastered items resurface only once their long interval has elapsed,
    // and even then only occasionally — a light retention check.
    const masteredDue = filteredIndices.filter(index =>
        seen[index] && masteredSet.has(index) && seen[index].nextReview <= now);
    const MASTERED_SURFACE_CHANCE = 0.15;

    function maybeMastered() {
        if (masteredDue.length && Math.random() < MASTERED_SURFACE_CHANCE) {
            return pickReview(masteredDue);
        }
        return null;
    }

    // Pick a new (unseen) item at random, avoiding an immediate repeat
    function pickNew() {
        const pool = newItems.filter(i => i !== lastShownIndex);
        const use = pool.length ? pool : newItems;
        return use.length ? use[Math.floor(Math.random() * use.length)] : null;
    }

    // Pick a review item, weighted toward difficult ones, avoiding an immediate repeat
    function pickReview(pool) {
        let candidates = pool;
        if (candidates.length > 1) candidates = candidates.filter(i => i !== lastShownIndex);
        if (candidates.length === 0) return null;
        const chosen = weightedSelection(candidates, seen, Math.min(10, candidates.length));
        return chosen.length ? chosen[0] : candidates[0];
    }

    if (quizMode === 'learning') {
        return pickNew(); // null => "you've seen them all"
    }

    // Everything seen within the current filters, mastered or not
    const allSeen = filteredIndices.filter(index => seen[index]);
    const masteredAny = allSeen.filter(index => masteredSet.has(index));

    if (quizMode === 'review') {
        // Review is on-demand drilling: prefer due, then soonest, but never
        // dead-end while you still have seen cards — fall back to mastered too.
        const m = maybeMastered();
        if (m !== null) return m;
        if (dueItems.length) return pickReview(dueItems);
        if (notDueItems.length) return pickReview(notDueItems);   // seen, not mastered, not yet due
        if (masteredDue.length) return pickReview(masteredDue);
        if (masteredAny.length) return pickReview(masteredAny);   // drill mastered on request
        return null; // genuinely nothing seen yet
    }

    // mixed: ~30% new, ~70% review of seen cards. Freshly-learned cards aren't
    // "due" for days, so reviewing only due items would serve nothing but new
    // early on — review not-due cards too (due preferred) to keep the mix.
    if (quizMode === 'mixed') {
        const reviewPool = dueItems.length ? dueItems : notDueItems;

        // Don't pile new cards on a struggling user. Missed reviews get short
        // intervals, so a growing due backlog (or many shaky cards) signals
        // overload — hold new until the review load is worked down.
        const NEW_HOLD_THRESHOLD = 6;
        const shakyCount = notMastered.filter(i => seen[i].score < 3).length;
        const overwhelmed = dueItems.length >= NEW_HOLD_THRESHOLD ||
                            shakyCount >= NEW_HOLD_THRESHOLD;

        const wantNew = !overwhelmed && Math.random() < 0.3;
        if ((wantNew || reviewPool.length === 0) && newItems.length) {
            const pick = pickNew();
            if (pick !== null) return pick;
        }
        const m = maybeMastered();
        if (m !== null) return m;
        if (reviewPool.length) return pickReview(reviewPool);
        if (newItems.length) return pickNew();
        if (masteredDue.length) return pickReview(masteredDue);
        if (masteredAny.length) return pickReview(masteredAny);   // last resort: only mastered left
        return null;
    }

    return null;
}

function loadQuestion() {
    const itemIndex = getNextItem();
    
    if (itemIndex === null) {
        const itemName = getItemNamePlural();
        let message = '';
        if (quizMode === 'review') {
            message = `🎉 Great job! You've reviewed all available ${itemName} for the selected continents.<br/>Try Learning Mode to see new ${itemName}, or come back later for more reviews.`;
        } else {
            message = `🎉 Great job! You've seen all available ${itemName} for the selected continents.`;
        }
        document.getElementById('quizContent').innerHTML = 
            `<div class="question">${message}</div>` +
            '<div class="buttons"><button class="btn btn-primary" onclick="goBackToMenu()">Back to Menu</button></div>';
        return;
    }
    
    lastShownIndex = itemIndex;

    currentItem = {
        index: itemIndex,
        data: currentData[itemIndex]
    };

    const seen = getSeenItems();
    const isNew = !seen[itemIndex];
    const itemName = getItemName();

    // Multiple choice only for review of a seen item, and only when there are
    // at least 2 *other seen* countries to use as distractors.
    if (quizMode === 'review' && !isNew && Math.random() < 0.4 &&
        getSeenDistractorCountries(currentData[itemIndex].country).length >= 2) {
        currentQuestionType = 'choose_from_country';
        loadMultipleChoiceQuestion();
    } else {
        currentQuestionType = 'standard';
        loadStandardQuestion(isNew, itemName);
    }
}

// Distinct countries (other than the target) the user has already seen,
// within the current continent/country filters — the only valid MC distractors.
function getSeenDistractorCountries(targetCountry) {
    const seen = getSeenItems();
    const set = new Set();
    getFilteredIndices().forEach(index => {
        if (seen[index]) {
            const c = currentData[index].country;
            if (c !== targetCountry) set.add(c);
        }
    });
    return Array.from(set);
}

function loadStandardQuestion(isNew, itemName) {
    // Show standard question container, hide multiple choice
    document.getElementById('standardQuestion').classList.remove('hidden');
    document.getElementById('multipleChoiceQuestion').classList.add('hidden');
    
    // Update question text based on mode and whether it's new
    let questionText = "";
    let shouldAutoShow = false;
    
    if (quizMode === 'learning' && isNew) {
        questionText = `📚 New ${itemName}! Take a look and remember this country:`;
        shouldAutoShow = true;
    } else if (quizMode === 'review') {
        questionText = `🔄 What country is this ${itemName} from?`;
        shouldAutoShow = false;
    } else if (quizMode === 'mixed' && isNew) {
        questionText = `📚 New ${itemName}! Take a look and remember this country:`;
        shouldAutoShow = true;
    } else {
        questionText = `🔄 What country is this ${itemName} from?`;
        shouldAutoShow = false;
    }
    
    document.getElementById('questionText').textContent = questionText;
    document.getElementById('bollardImage').src = currentItem.data.image_url;
    document.getElementById('bollardImage').alt = `${itemName} from ${currentItem.data.country}`;
    
    // Debug: log current item details
    console.log(`Showing ${itemName} from ${currentItem.data.country}, image: ${currentItem.data.image_url}`);
    
    // Reset UI
    document.getElementById('answerSection').classList.add('hidden');
    document.getElementById('nextBtn').classList.add('hidden');
    document.getElementById('difficultyButtons').classList.add('hidden');

    // Reset guess state
    lastGuess = null;
    lastGuessCorrect = null;
    const guessSection = document.getElementById('guessSection');
    const submitGuessBtn = document.getElementById('submitGuessBtn');
    const countryInput = document.getElementById('countryInput');
    const showAnswerBtn = document.getElementById('showAnswerBtn');
    countryInput.value = '';
    countryInput.disabled = false;

    // A review question (not a new/auto-shown card): user types the country.
    const isReviewQuestion = !isNew && !shouldAutoShow;
    if (isReviewQuestion) {
        populateCountryDatalist();
        guessSection.classList.remove('hidden');
        submitGuessBtn.classList.remove('hidden');
        showAnswerBtn.textContent = "I don't know";
        showAnswerBtn.classList.remove('hidden');
        setTimeout(() => countryInput.focus(), 50);
    } else {
        guessSection.classList.add('hidden');
        submitGuessBtn.classList.add('hidden');
        showAnswerBtn.textContent = 'Show Answer';
        showAnswerBtn.classList.add('hidden');
    }

    if (shouldAutoShow) {
        // For new items in learning/mixed mode, show answer immediately
        setTimeout(() => showAnswer(true), 1000);
    }
}

// Normalize a country name for lenient guess matching: lowercase, trim,
// strip accents/punctuation, collapse spaces, drop a leading "the".
function normalizeCountry(name) {
    return (name || '')
        .toLowerCase()
        .normalize('NFD').replace(/[̀-ͯ]/g, '') // strip accents
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
        .replace(/^the /, '')
        .trim();
}

// Levenshtein edit distance between two strings.
function editDistance(a, b) {
    const m = a.length, n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    let curr = new Array(n + 1);
    for (let i = 1; i <= m; i++) {
        curr[0] = i;
        for (let j = 1; j <= n; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
        }
        [prev, curr] = [curr, prev];
    }
    return prev[n];
}

// Lenient guess match: exact after normalization, or within a small edit
// distance to tolerate typos. Tolerance scales with length and stays tight for
// short names so near-twins (Iran/Iraq, Chad/Chat, Mali) aren't confused.
function guessMatches(guess, answer) {
    const g = normalizeCountry(guess);
    const a = normalizeCountry(answer);
    if (!g) return false;
    if (g === a) return true;
    const tolerance = a.length <= 4 ? 0 : a.length <= 8 ? 1 : 2;
    return tolerance > 0 && editDistance(g, a) <= tolerance;
}

// Fill the autocomplete list with every country in the current dataset.
function populateCountryDatalist() {
    const dl = document.getElementById('countryList');
    const countries = [...new Set(currentData.map(d => d.country))].sort();
    dl.innerHTML = '';
    countries.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        dl.appendChild(opt);
    });
}

// User submitted a typed guess for the current review question.
function submitGuess() {
    const input = document.getElementById('countryInput');
    const guess = input.value.trim();
    if (!guess) {
        // Empty box: don't proceed — nudge the user to type something.
        input.classList.remove('shake');
        void input.offsetWidth; // restart the animation
        input.classList.add('shake');
        input.focus();
        return;
    }

    lastGuess = guess;
    lastGuessCorrect = guessMatches(guess, currentItem.data.country);
    input.disabled = true;
    document.getElementById('submitGuessBtn').classList.add('hidden');
    showAnswer();
}

function loadMultipleChoiceQuestion() {
    // Show multiple choice container, hide standard question
    document.getElementById('standardQuestion').classList.add('hidden');
    document.getElementById('multipleChoiceQuestion').classList.remove('hidden');
    
    const targetCountry = currentItem.data.country;
    const itemName = getItemName();

    // Distractors come ONLY from items the user has already seen.
    const seen = getSeenItems();
    const seenItems = getFilteredIndices()
        .filter(index => seen[index] && currentData[index].country !== targetCountry)
        .map(index => currentData[index]);

    // Shuffle, then take at most one per distinct country for variety
    const shuffledSeen = [...seenItems].sort(() => Math.random() - 0.5);
    const usedCountries = new Set([targetCountry]);
    const distractors = [];
    for (const item of shuffledSeen) {
        if (usedCountries.has(item.country)) continue;
        usedCountries.add(item.country);
        distractors.push(item);
        if (distractors.length === 2) break;
    }

    const choiceItems = [currentItem.data, ...distractors];

    // Shuffle the choices
    const shuffledChoices = [...choiceItems].sort(() => Math.random() - 0.5);
    
    // Update question text
    document.getElementById('mcQuestionText').textContent = 
        `🎯 Which of these ${itemName}s is from ${targetCountry}?`;
    
    // Create choice options
    const container = document.getElementById('multipleChoiceContainer');
    container.innerHTML = '';
    
    shuffledChoices.forEach((choice, index) => {
        const choiceDiv = document.createElement('div');
        choiceDiv.className = 'choice-option';
        choiceDiv.onclick = () => selectChoice(index);
        
        choiceDiv.innerHTML = `
            <img src="${choice.image_url}" alt="${itemName}" class="choice-image" />
        `;
        
        choiceDiv.dataset.country = choice.country;
        choiceDiv.dataset.isCorrect = choice.country === targetCountry;
        
        container.appendChild(choiceDiv);
    });
    
    // Reset UI state
    document.getElementById('submitAnswerBtn').classList.add('hidden');
    document.getElementById('mcNextBtn').classList.add('hidden');
    document.getElementById('difficultyButtons').classList.add('hidden');
    
    console.log(`Multiple choice question: Find ${itemName} from ${targetCountry}`);
}

let selectedChoiceIndex = -1;

function selectChoice(index) {
    // Remove previous selection
    document.querySelectorAll('.choice-option').forEach(option => {
        option.classList.remove('selected');
    });
    
    // Select new choice
    const choices = document.querySelectorAll('.choice-option');
    choices[index].classList.add('selected');
    selectedChoiceIndex = index;
    
    // Show submit button
    document.getElementById('submitAnswerBtn').classList.remove('hidden');
}

function submitMultipleChoiceAnswer() {
    if (selectedChoiceIndex === -1) return;
    
    const choices = document.querySelectorAll('.choice-option');
    const selectedChoice = choices[selectedChoiceIndex];
    const isCorrect = selectedChoice.dataset.isCorrect === 'true';
    
    // Show correct/incorrect feedback
    choices.forEach(choice => {
        if (choice.dataset.isCorrect === 'true') {
            choice.classList.add('correct');
        } else if (choice.classList.contains('selected') && choice.dataset.isCorrect === 'false') {
            choice.classList.add('incorrect');
        }
        choice.onclick = null; // Disable clicking
    });
    
    // Hide submit button, show next and difficulty buttons
    document.getElementById('submitAnswerBtn').classList.add('hidden');
    document.getElementById('mcNextBtn').classList.remove('hidden');
    document.getElementById('difficultyButtons').classList.remove('hidden');
    
    // Update session stats
    sessionStats.total++;
    if (isCorrect) {
        sessionStats.correct++;
        document.querySelector('.quiz-area').classList.add('flash-correct');
    } else {
        document.querySelector('.quiz-area').classList.add('flash-incorrect');
    }
    
    setTimeout(() => {
        document.querySelector('.quiz-area').classList.remove('flash-correct', 'flash-incorrect');
    }, 500);
    
    console.log(`Multiple choice answer: ${isCorrect ? 'Correct' : 'Incorrect'}`);
}

function showAnswer(isAutoShow = false) {
    document.getElementById('answerSection').classList.remove('hidden');
    document.getElementById('countryAnswer').textContent = currentItem.data.country;
    document.getElementById('continentInfo').textContent = `Continent: ${currentItem.data.continent}`;
    document.getElementById('mapsLink').href = currentItem.data.maps_url;

    // The guess input is done for this question.
    document.getElementById('guessSection').classList.add('hidden');
    document.getElementById('submitGuessBtn').classList.add('hidden');

    // Show whether the typed guess was right (only when the user actually guessed).
    const guessResult = document.getElementById('guessResult');
    if (lastGuess !== null) {
        guessResult.classList.remove('hidden');
        guessResult.classList.toggle('correct', lastGuessCorrect);
        guessResult.classList.toggle('incorrect', !lastGuessCorrect);
        guessResult.textContent = lastGuessCorrect
            ? `✓ Correct — you said "${lastGuess}"`
            : `✗ You said "${lastGuess}"`;
    } else {
        guessResult.classList.add('hidden');
        guessResult.classList.remove('correct', 'incorrect');
    }

    // Show current performance info
    const seen = getSeenItems();
    const itemData = seen[currentItem.index];
    if (itemData) {
        const scoreInfo = `Score: ${itemData.score} | Seen: ${itemData.timesReviewed}x | Streak: ${itemData.correctStreak}✓ ${itemData.wrongStreak}✗`;
        const existingInfo = document.getElementById('performanceInfo');
        if (existingInfo) {
            existingInfo.textContent = scoreInfo;
        } else {
            const performanceDiv = document.createElement('div');
            performanceDiv.id = 'performanceInfo';
            performanceDiv.style.cssText = 'font-size: 0.9rem; color: #888; margin-top: 10px; font-family: monospace;';
            performanceDiv.textContent = scoreInfo;
            document.getElementById('answerSection').appendChild(performanceDiv);
        }
    }
    
    document.getElementById('showAnswerBtn').classList.add('hidden');
    
    const isNew = !seen[currentItem.index];
    
    if (isNew || isAutoShow) {
        // For new items, just show next button. Defer marking as seen until the
        // user acknowledges (clicks Next). If they go back / close first, the
        // item stays "new"/unseen.
        document.getElementById('nextBtn').classList.remove('hidden');
        if (isNew) {
            pendingNewItem = currentItem.index;
        }
    } else {
        // For review items, show difficulty rating
        document.getElementById('difficultyButtons').classList.remove('hidden');
    }
}

function rateDifficulty(rating) {
    const wasMastered = getLearningData().mastered.includes(currentItem.index);

    markItemAsSeen(currentItem.index, rating);

    if (wasMastered && rating < 3) {
        // A mastered item that got missed: full reset to zero, back to learning.
        resetItemProgress(currentItem.index);
        updateLearningData(currentItem.index, 'learning');
    } else {
        const itemData = getSeenItems()[currentItem.index];
        // Mastery: a confident answer (Good/Easy) plus a solid track record.
        // Reachable in ~3 Easy ratings, after which the item stops appearing.
        if (rating >= 3 && (itemData.correctStreak >= 3 || itemData.score >= 8)) {
            updateLearningData(currentItem.index, 'mastered');
        } else {
            // Any miss (Again/Hard) or still-shaky item drops back to learning.
            updateLearningData(currentItem.index, 'learning');
        }
    }
    
    // Update session stats
    sessionStats.total++;
    if (rating >= 3) {
        sessionStats.correct++;
        document.querySelector('.quiz-area').classList.add('flash-correct');
    } else {
        document.querySelector('.quiz-area').classList.add('flash-incorrect');
    }
    
    setTimeout(() => {
        document.querySelector('.quiz-area').classList.remove('flash-correct', 'flash-incorrect');
        nextQuestion();
    }, 500);
}

function nextQuestion() {
    // Commit a pending new item now that the user acknowledged it.
    if (pendingNewItem !== null) {
        markItemAsSeen(pendingNewItem, 3); // Default to "good"
        updateLearningData(pendingNewItem, 'learning');
        sessionStats.newSeen++;
        pendingNewItem = null;
    }

    // Reset multiple choice state
    selectedChoiceIndex = -1;

    updateStats();
    loadQuestion();
}

async function updateStats() {
    const seen = getSeenItems();
    const learningData = getLearningData();
    
    // If currentData is not loaded yet, load it temporarily to calculate stats
    let dataForStats = currentData;
    if (currentData.length === 0) {
        try {
            const fileName = selectedDataset === 'bollards' ? 'bollards.json' : 'poles.json';
            const response = await fetch(`${fileName}?t=${Date.now()}`);
            const data = await response.json();
            dataForStats = data.bollards; // Both files use 'bollards' field
        } catch (error) {
            console.error('Error loading data for stats:', error);
            // Fallback to showing 0s if data can't be loaded
            document.getElementById('newCount').textContent = '0';
            document.getElementById('learningCount').textContent = '0';
            document.getElementById('masteredCount').textContent = '0';
            document.getElementById('accuracy').textContent = '--%';
            document.getElementById('progressFill').style.width = '0%';
            return;
        }
    }
    
    // Filter items by selected continents and countries
    const filteredItems = dataForStats.filter(itemPassesFilters);

    if (filteredItems.length === 0) {
        // No items available for selected continents
        document.getElementById('newCount').textContent = '0';
        document.getElementById('learningCount').textContent = '0';
        document.getElementById('masteredCount').textContent = '0';
        document.getElementById('accuracy').textContent = '--%';
        document.getElementById('progressFill').style.width = '0%';
        return;
    }
    
    // Create indices for filtered items
    const filteredIndices = [];
    for (let i = 0; i < dataForStats.length; i++) {
        if (itemPassesFilters(dataForStats[i])) {
            filteredIndices.push(i);
        }
    }
    
    // Count items in filtered set
    const seenFiltered = filteredIndices.filter(index => seen[index]);
    const newCount = filteredIndices.length - seenFiltered.length;
    
    // Count learning and mastered items from filtered set
    const learningCountFiltered = learningData.learning.filter(index => 
        filteredIndices.includes(index)).length;
    const masteredCountFiltered = learningData.mastered.filter(index => 
        filteredIndices.includes(index)).length;
    
    // Calculate accuracy
    const accuracy = sessionStats.total > 0 ? 
        Math.round((sessionStats.correct / sessionStats.total) * 100) : 0;
    
    // Update progress based on filtered items
    const totalProgress = filteredIndices.length > 0 ? 
        ((seenFiltered.length / filteredIndices.length) * 100) : 0;
    
    document.getElementById('newCount').textContent = newCount;
    document.getElementById('learningCount').textContent = learningCountFiltered;
    document.getElementById('masteredCount').textContent = masteredCountFiltered;
    document.getElementById('accuracy').textContent = `${accuracy}%`;
    document.getElementById('progressFill').style.width = `${totalProgress}%`;
}

async function startQuiz(mode) {
    // Validate continent selection
    if (selectedContinents.length === 0) {
        alert('⚠️ Please select at least one continent to study!');
        return;
    }
    
    console.log(`Starting quiz with dataset: ${selectedDataset}, mode: ${mode}`);
    
    quizMode = mode;
    document.getElementById('modeSelection').classList.add('hidden');
    document.getElementById('quizArea').classList.remove('hidden');
    document.getElementById('backBtn').classList.remove('hidden');
    
    // Load data if not already loaded
    if (currentData.length === 0) {
        const success = await loadCurrentData();
        if (!success) return;
    } else {
        // Re-randomize order for each new session
        rerandomizeBollards();
    }

    // Make sure the continent + country filters leave something to study
    if (getFilteredIndices().length === 0) {
        alert('⚠️ No items match your filters. Select at least one country (and continent) to study.');
        goBackToMenu();
        return;
    }

    document.getElementById('loadingScreen').classList.add('hidden');
    document.getElementById('quizContent').classList.remove('hidden');
    
    updateStats();
    loadQuestion();
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    // Add event listeners for dataset selection
    document.querySelectorAll('input[name="dataset"]').forEach(radio => {
        radio.addEventListener('change', updateSelectedDataset);
    });
    
    // Add event listeners for continent selection
    document.querySelectorAll('.continent-checkbox input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', updateSelectedContinents);
    });

    // Live-filter the country list as the user types
    const countrySearch = document.getElementById('countrySearch');
    if (countrySearch) {
        countrySearch.addEventListener('input', buildCountryList);
    }

    loadSelectedDataset();
    loadSelectedContinents();
    loadCountryFilter();
    loadDatasetCounts();
    await buildCountryList();
    await updateStats();
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        const showBtn = document.getElementById('showAnswerBtn');
        const nextBtn = document.getElementById('nextBtn');
        const mcNextBtn = document.getElementById('mcNextBtn');
        const submitBtn = document.getElementById('submitAnswerBtn');
        
        if (!showBtn.classList.contains('hidden')) {
            showAnswer();
        } else if (!submitBtn.classList.contains('hidden')) {
            submitMultipleChoiceAnswer();
        } else if (!nextBtn.classList.contains('hidden')) {
            nextQuestion();
        } else if (!mcNextBtn.classList.contains('hidden')) {
            nextQuestion();
        }
    } else if (e.code === 'Escape') {
        const backBtn = document.getElementById('backBtn');
        if (!backBtn.classList.contains('hidden')) {
            goBackToMenu();
        }
    } else if (e.code === 'KeyA') {
        // Select first choice in multiple choice
        if (currentQuestionType === 'choose_from_country' && selectedChoiceIndex === -1) {
            selectChoice(0);
        }
    } else if (e.code === 'KeyB') {
        // Select second choice in multiple choice
        if (currentQuestionType === 'choose_from_country' && selectedChoiceIndex === -1) {
            selectChoice(1);
        }
    } else if (e.code === 'KeyC') {
        // Select third choice in multiple choice
        if (currentQuestionType === 'choose_from_country' && selectedChoiceIndex === -1) {
            selectChoice(2);
        }
    } else if (e.code === 'Digit1' || e.code === 'Numpad1') {
        const diffButtons = document.getElementById('difficultyButtons');
        if (!diffButtons.classList.contains('hidden')) {
            rateDifficulty(1);
        } else if (currentQuestionType === 'choose_from_country' && selectedChoiceIndex === -1) {
            selectChoice(0);
        }
    } else if (e.code === 'Digit2' || e.code === 'Numpad2') {
        const diffButtons = document.getElementById('difficultyButtons');
        if (!diffButtons.classList.contains('hidden')) {
            rateDifficulty(2);
        } else if (currentQuestionType === 'choose_from_country' && selectedChoiceIndex === -1) {
            selectChoice(1);
        }
    } else if (e.code === 'Digit3' || e.code === 'Numpad3') {
        const diffButtons = document.getElementById('difficultyButtons');
        if (!diffButtons.classList.contains('hidden')) {
            rateDifficulty(3);
        } else if (currentQuestionType === 'choose_from_country' && selectedChoiceIndex === -1) {
            selectChoice(2);
        }
    } else if (e.code === 'Digit4' || e.code === 'Numpad4') {
        const diffButtons = document.getElementById('difficultyButtons');
        if (!diffButtons.classList.contains('hidden')) {
            rateDifficulty(4);
        }
    }
});
