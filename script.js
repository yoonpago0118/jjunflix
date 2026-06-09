const API_KEY = '631d62c760100ad0976a1261d4831526';
const API_BASE = `https://api.themoviedb.org/3/movie/now_playing?api_key=${API_KEY}&region=KR&page=1`;
const POSTER_BASE_URL = 'https://image.tmdb.org/t/p/w500';

const PHONETIC_MARKERS = [
  ' 오브 ', ' 앤 ', ' 앤드 ', ' 더 ', ' 마스터즈', ' 디스클로저', ' 리마인더스',
  ' 스페이스', ' 퍼니셔', ' 유니버스', ' 타임', ' 로맨스', ' 킬러', ' 워 ',
];
const loadingEl = document.getElementById('loading');
const errorEl = document.getElementById('error');
const movieGridEl = document.getElementById('movie-grid');
const headerEl = document.querySelector('.header');

function getPosterUrl(posterPath) {
  if (!posterPath) return null;
  return `${POSTER_BASE_URL}${posterPath}`;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isLatinTitle(text) {
  return /^[A-Za-z0-9\s:'.!?,&\-–—]+$/.test(text);
}

function hasHangul(text) {
  return /[가-힣]/.test(text);
}

function isPhoneticKoreanTitle(title, originalTitle) {
  if (!hasHangul(title) || !isLatinTitle(originalTitle)) {
    return false;
  }

  const normalized = ` ${title} `;
  return PHONETIC_MARKERS.some((marker) => normalized.includes(marker));
}

function getDisplayTitle(movie, englishTitle) {
  const { title, original_title: originalTitle } = movie;
  const fallbackEnglish = englishTitle || originalTitle || title;

  if (title.length > 45) {
    return fallbackEnglish;
  }

  if (!hasHangul(title)) {
    return isLatinTitle(title) ? title : fallbackEnglish;
  }

  if (isPhoneticKoreanTitle(title, originalTitle)) {
    return fallbackEnglish;
  }

  return title;
}

function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function createMovieCard(movie) {
  const card = document.createElement('article');
  card.className = 'movie-card';

  const posterUrl = getPosterUrl(movie.poster_path);
  const rating = movie.vote_average ? movie.vote_average.toFixed(1) : '-';
  const displayTitle = escapeHtml(movie.displayTitle);

  card.innerHTML = `
    <div class="movie-card__poster-wrap">
      ${
        posterUrl
          ? `<img class="movie-card__poster" src="${posterUrl}" alt="${displayTitle} 포스터" loading="lazy">`
          : `<div class="movie-card__poster movie-card__poster--placeholder">포스터 없음</div>`
      }
      <span class="movie-card__rating">★ ${rating}</span>
      <div class="movie-card__overlay">
        <p class="movie-card__title">${displayTitle}</p>
      </div>
    </div>
    <div class="movie-card__info">
      <h3 class="movie-card__title">${displayTitle}</h3>
      <p class="movie-card__date">${formatDate(movie.release_date)}</p>
    </div>
  `;

  return card;
}
function showError(message) {
  loadingEl.hidden = true;
  errorEl.hidden = false;
  errorEl.textContent = message;
}

function renderMovies(movies) {
  loadingEl.hidden = true;
  movieGridEl.innerHTML = '';

  if (!movies.length) {
    showError('표시할 영화가 없습니다.');
    return;
  }

  movies.forEach((movie) => {
    movieGridEl.appendChild(createMovieCard(movie));
  });
}

async function fetchNowPlayingMovies() {
  try {
    const [koResponse, enResponse] = await Promise.all([
      fetch(`${API_BASE}&language=ko-KR`),
      fetch(`${API_BASE}&language=en-US`),
    ]);

    if (!koResponse.ok) {
      throw new Error(`API 요청 실패 (${koResponse.status})`);
    }

    const koData = await koResponse.json();
    const enData = enResponse.ok ? await enResponse.json() : { results: [] };

    const englishTitleById = new Map(
      (enData.results || []).map((movie) => [movie.id, movie.title])
    );

    const movies = (koData.results || []).map((movie) => ({
      ...movie,
      displayTitle: getDisplayTitle(movie, englishTitleById.get(movie.id)),
    }));

    renderMovies(movies);
  } catch (error) {
    showError(`영화를 불러오지 못했습니다. ${error.message}`);
    console.error(error);
  }
}
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    headerEl.classList.add('header--scrolled');
  } else {
    headerEl.classList.remove('header--scrolled');
  }
});

fetchNowPlayingMovies();
