document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');
    const yearInput = document.getElementById('year-input');
    const typeSelect = document.getElementById('type-select');
    const resultsGrid = document.getElementById('results-grid');
    const loader = document.getElementById('loader');
    const errorMessage = document.getElementById('error-message');
    const pagination = document.getElementById('pagination');
    const themeToggle = document.getElementById('theme-toggle');
    const showFavoritesBtn = document.getElementById('show-favorites-btn');

    // --- State ---
    const API_KEY = 'f3a61b02'; // <-- 🛑 PASTE YOUR API KEY HERE
    const BASE_URL = `https://www.omdbapi.com/?apikey=${API_KEY}`;
    let currentPage = 1;
    let currentSearchTerm = '';
    let currentYear = '';
    let currentType = '';
    let totalResults = 0;
    let favorites = JSON.parse(localStorage.getItem('movieFavorites')) || [];
    let showingFavorites = false;

    // --- API Fetching ---
    async function fetchMovies(term, year, type, page) {
        if (!term && !showingFavorites) return;

        loader.classList.remove('hidden');
        errorMessage.classList.add('hidden');
        if (!showingFavorites) resultsGrid.innerHTML = '';
        pagination.classList.add('hidden');

        try {
            let url = `${BASE_URL}&s=${encodeURIComponent(term)}&page=${page}`;
            if (year) url += `&y=${year}`;
            if (type) url += `&type=${type}`;

            const response = await fetch(url);
            const data = await response.json();

            if (data.Response === "True") {
                displayResults(data.Search);
                totalResults = parseInt(data.totalResults);
                renderPagination();
            } else {
                showError(data.Error);
            }
        } catch (error) {
            showError("An unexpected error occurred. Please check your connection.");
        } finally {
            loader.classList.add('hidden');
        }
    }

    // --- Rendering ---
    function displayResults(movies) {
        resultsGrid.innerHTML = '';
        if (!movies) {
            showError("No results found.");
            return;
        }
        movies.forEach(movie => {
            const isFavorited = favorites.some(fav => fav.imdbID === movie.imdbID);
            const movieCard = document.createElement('div');
            movieCard.className = 'movie-card';
            movieCard.innerHTML = `
                <img src="${movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/240x360.png?text=No+Image'}" alt="${movie.Title} Poster">
                <div class="info">
                    <h3>${movie.Title}</h3>
                    <p>${movie.Year} &bull; ${movie.Type}</p>
                </div>
                <button class="favorite-btn ${isFavorited ? 'favorited' : ''}" data-imdbid="${movie.imdbID}">
                    ${isFavorited ? '❤️' : '🤍'}
                </button>
            `;
            resultsGrid.appendChild(movieCard);
        });
    }

    function renderPagination() {
        pagination.innerHTML = '';
        if (totalResults <= 10) {
            pagination.classList.add('hidden');
            return;
        }

        pagination.classList.remove('hidden');
        const totalPages = Math.ceil(totalResults / 10);

        const prevButton = document.createElement('button');
        prevButton.textContent = 'Previous';
        prevButton.disabled = currentPage === 1;
        prevButton.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                fetchMovies(currentSearchTerm, currentYear, currentType, currentPage);
            }
        });

        const pageInfo = document.createElement('span');
        pageInfo.id = 'page-info';
        pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;

        const nextButton = document.createElement('button');
        nextButton.textContent = 'Next';
        nextButton.disabled = currentPage === totalPages;
        nextButton.addEventListener('click', () => {
            if (currentPage < totalPages) {
                currentPage++;
                fetchMovies(currentSearchTerm, currentYear, currentType, currentPage);
            }
        });

        pagination.appendChild(prevButton);
        pagination.appendChild(pageInfo);
        pagination.appendChild(nextButton);
    }
    
    // --- Error Handling ---
    function showError(message) {
        resultsGrid.innerHTML = '';
        errorMessage.textContent = message;
        errorMessage.classList.remove('hidden');
        pagination.classList.add('hidden');
    }

    // --- Favorites Logic ---
    function toggleFavorite(imdbID) {
        const movieIndex = favorites.findIndex(movie => movie.imdbID === imdbID);
        if (movieIndex > -1) {
            favorites.splice(movieIndex, 1);
        } else {
            const movieCard = document.querySelector(`[data-imdbid='${imdbID}']`).closest('.movie-card');
            const title = movieCard.querySelector('h3').textContent;
            const year = movieCard.querySelector('p').textContent.split(' • ')[0];
            const type = movieCard.querySelector('p').textContent.split(' • ')[1];
            const poster = movieCard.querySelector('img').src;
            favorites.push({ imdbID, Title: title, Year: year, Poster: poster, Type: type });
        }
        saveFavorites();
        updateFavoriteButtons();
        if (showingFavorites) displayFavorites();
    }

    function saveFavorites() {
        localStorage.setItem('movieFavorites', JSON.stringify(favorites));
    }

    function updateFavoriteButtons() {
        document.querySelectorAll('.favorite-btn').forEach(button => {
            const imdbID = button.dataset.imdbid;
            const isFavorited = favorites.some(fav => fav.imdbID === imdbID);
            button.innerHTML = isFavorited ? '❤️' : '🤍';
            button.classList.toggle('favorited', isFavorited);
        });
    }

    function displayFavorites() {
        showingFavorites = true;
        showFavoritesBtn.textContent = 'Back to Search';
        resultsGrid.innerHTML = '';
        pagination.classList.add('hidden');
        loader.classList.add('hidden');

        if (favorites.length === 0) {
            showError("You haven't added any favorites yet.");
            return;
        }
        errorMessage.classList.add('hidden');
        displayResults(favorites);
    }

    // --- Event Listeners ---
    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        showingFavorites = false;
        showFavoritesBtn.textContent = 'Show Favorites ❤️';
        currentSearchTerm = searchInput.value.trim();
        currentYear = yearInput.value.trim();
        currentType = typeSelect.value;
        currentPage = 1;
        if (currentSearchTerm) {
            fetchMovies(currentSearchTerm, currentYear, currentType, currentPage);
        } else {
            showError("Please enter a search term.");
        }
    });

    resultsGrid.addEventListener('click', (e) => {
        if (e.target.closest('.favorite-btn')) {
            const imdbID = e.target.closest('.favorite-btn').dataset.imdbid;
            toggleFavorite(imdbID);
        }
    });

    showFavoritesBtn.addEventListener('click', () => {
        if (showingFavorites) {
            showingFavorites = false;
            showFavoritesBtn.textContent = 'Show Favorites ❤️';
            errorMessage.classList.add('hidden');
            if (currentSearchTerm) {
                fetchMovies(currentSearchTerm, currentYear, currentType, currentPage);
            } else {
                resultsGrid.innerHTML = '';
            }
        } else {
            displayFavorites();
        }
    });

    // --- Theme Switcher ---
    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        if (currentTheme === 'dark') {
            document.documentElement.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
        }
    });
    
    // --- Initialization ---
    function init() {
        // Set theme on initial load
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            // Default to light theme if no preference is saved
            document.documentElement.removeAttribute('data-theme');
        }
        
        showError("Welcome to MediaShelf! Search for movies, series, and more.");
    }

    init();
});