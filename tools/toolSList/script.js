/**
 * Dev Toolbox: search and filters for the tools directory
 */
const PAGE_SIZE = 30;
const VISIBLE_TAGS = 2;
const FAVORITES_KEY = 'lida_favorites';
const MATCH_SCORES = { exactName: 100, nameStart: 60, name: 40, tag: 25, category: 15, description: 5 };

const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const categoryList = document.getElementById('categoryList');
const favoritesToggle = document.getElementById('favoritesToggle');
const favoritesCount = document.getElementById('favoritesCount');
const toolsGrid = document.getElementById('toolsGrid');
const resultsCount = document.getElementById('resultsCount');
const emptyState = document.getElementById('emptyState');
const clearFiltersButton = document.getElementById('clearFiltersBtn');
const showMoreButton = document.getElementById('showMore');

let allTools = [];
let matchingTools = [];
let visibleCount = PAGE_SIZE;
let favorites = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');

const getCheckedValues = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((input) => input.value);

function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

function prepareTool(tool) {
    const isLida = !tool.url.startsWith('http');
    return {
        ...tool,
        // Saved favorites use this name-based id
        id: tool.name.replace(/\s+/g, '-').toLowerCase(),
        isLida,
        source: isLida ? 'LiDa Software' : new URL(tool.url).hostname.replace(/^www\./, ''),
    };
}

function scoreTool(tool, query) {
    const name = tool.name.toLowerCase();
    if (name === query) return MATCH_SCORES.exactName;
    if (name.startsWith(query)) return MATCH_SCORES.nameStart;
    if (name.includes(query)) return MATCH_SCORES.name;
    if (tool.tags.some((tag) => tag.toLowerCase().includes(query))) return MATCH_SCORES.tag;
    if (tool.category.toLowerCase().includes(query)) return MATCH_SCORES.category;
    if (`${tool.description} ${tool.useCase || ''}`.toLowerCase().includes(query)) return MATCH_SCORES.description;
    return 0;
}

function applyFilters() {
    const query = searchInput.value.trim().toLowerCase();
    const owner = getCheckedValues('owner')[0];
    const pricing = getCheckedValues('pricing');
    const categories = getCheckedValues('category');

    matchingTools = allTools.filter((tool) => (
        (!query || scoreTool(tool, query) > 0)
        && (owner === 'all' || tool.isLida === (owner === 'lida'))
        && (!pricing.length || pricing.includes(tool.pricing))
        && (!categories.length || categories.includes(tool.category))
        && (!favoritesToggle.checked || favorites.includes(tool.id))
    ));
    if (sortSelect.value === 'name') {
        matchingTools.sort((first, second) => first.name.localeCompare(second.name));
    } else if (query) {
        matchingTools.sort((first, second) => scoreTool(second, query) - scoreTool(first, query));
    }

    const hasFilters = Boolean(query || owner !== 'all' || pricing.length || categories.length || favoritesToggle.checked);
    clearFiltersButton.hidden = !hasFilters;
    visibleCount = PAGE_SIZE;
    renderTools();
}

function createFavoriteButton(tool) {
    const isFavorite = favorites.includes(tool.id);
    const button = createElement('button', 'text-button', isFavorite ? 'Saved' : 'Save');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(isFavorite));
    button.setAttribute('aria-label', `Save ${tool.name}`);
    button.addEventListener('click', () => toggleFavorite(tool.id, button));
    return button;
}

function createToolCard(tool) {
    const card = createElement('li', 'tool-card');
    const heading = createElement('h3');
    const link = createElement('a', '', tool.isLida ? tool.name : `${tool.name} ↗`);
    link.href = tool.url;
    if (!tool.isLida) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', `${tool.name}, opens ${tool.source} in a new tab`);
    }
    heading.append(link);

    const labels = createElement('p', 'tool-labels');
    labels.append(createElement('span', 'tool-pricing', tool.pricing));
    tool.tags.slice(0, VISIBLE_TAGS).forEach((tag) => labels.append(createElement('span', '', tag)));

    const footer = createElement('div', 'tool-footer');
    const isVerified = tool.verificationStatus === 'verified';
    footer.append(
        createElement('span', '', isVerified ? `Checked ${tool.lastVerified}` : 'Details not verified'),
        createFavoriteButton(tool),
    );

    card.append(
        heading,
        createElement('p', tool.isLida ? 'tool-source tool-source-lida' : 'tool-source', `${tool.source}, ${tool.category}`),
        createElement('p', 'tool-description', tool.description),
        labels,
        footer,
    );
    return card;
}

function renderTools() {
    const visibleTools = matchingTools.slice(0, visibleCount);
    toolsGrid.replaceChildren(...visibleTools.map(createToolCard));
    emptyState.hidden = matchingTools.length > 0;
    showMoreButton.hidden = visibleTools.length === matchingTools.length;
    resultsCount.textContent = `Showing ${visibleTools.length} of ${matchingTools.length} tools`;
}

function renderCategories() {
    const counts = new Map();
    allTools.forEach((tool) => counts.set(tool.category, (counts.get(tool.category) || 0) + 1));
    const labels = [...counts.keys()].sort().map((category) => {
        const label = createElement('label');
        const checkbox = createElement('input');
        checkbox.type = 'checkbox';
        checkbox.name = 'category';
        checkbox.value = category;
        label.append(checkbox, ` ${category} (${counts.get(category)})`);
        return label;
    });
    categoryList.replaceChildren(...labels);
    document.getElementById('statTotalTools').textContent = allTools.length;
    document.getElementById('statTotalCats').textContent = counts.size;
}

function toggleFavorite(toolId, button) {
    const isFavorite = favorites.includes(toolId);
    favorites = isFavorite ? favorites.filter((id) => id !== toolId) : [...favorites, toolId];
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    button.textContent = isFavorite ? 'Save' : 'Saved';
    button.setAttribute('aria-pressed', String(!isFavorite));
    favoritesCount.textContent = favorites.length;
}

function clearFilters() {
    searchInput.value = '';
    favoritesToggle.checked = false;
    document.querySelectorAll('input[name="pricing"], input[name="category"]').forEach((input) => { input.checked = false; });
    document.querySelector('input[name="owner"][value="all"]').checked = true;
    applyFilters();
    searchInput.focus();
}

async function loadTools() {
    favoritesCount.textContent = favorites.length;
    document.getElementById('filters').open = window.matchMedia('(min-width: 1000px)').matches;
    try {
        const response = await fetch('/tools/toolSList/tools.json');
        if (!response.ok) throw new Error(`The tools list returned HTTP ${response.status}`);
        allTools = (await response.json()).map(prepareTool);
    } catch (error) {
        console.error('Could not load the tools directory', error);
        resultsCount.textContent = 'The directory could not be loaded. Reload the page to try again.';
        return;
    }
    renderCategories();
    searchInput.value = new URLSearchParams(window.location.search).get('q') || '';
    applyFilters();
}

searchInput.addEventListener('input', applyFilters);
sortSelect.addEventListener('change', applyFilters);
document.getElementById('filters').addEventListener('change', applyFilters);
clearFiltersButton.addEventListener('click', clearFilters);
document.getElementById('resetFiltersMain').addEventListener('click', clearFilters);
showMoreButton.addEventListener('click', () => {
    const firstNewIndex = visibleCount;
    visibleCount += PAGE_SIZE;
    renderTools();
    toolsGrid.children[firstNewIndex].querySelector('a').focus();
});
document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInput.focus();
    }
});

loadTools();
