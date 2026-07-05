var API_BASE = 'https://rickandmortyapi.com/api/character';

var getAllBtn = document.getElementById('getAllBtn');
var filterForm = document.getElementById('filterForm');
var statusMessage = document.getElementById('statusMessage');
var resultsMeta = document.getElementById('resultsMeta');
var resultsGrid = document.getElementById('resultsGrid');
var loadMoreBtn = document.getElementById('loadMoreBtn');

var nextPageUrl = null;

// ---------- UI helpers ----------

function showStatus(message, type) {
  statusMessage.textContent = message;
  statusMessage.hidden = false;
  statusMessage.classList.remove('is-error', 'is-loading');
  if (type) {
    statusMessage.classList.add(type);
  }
}

function hideStatus() {
  statusMessage.hidden = true;
  statusMessage.classList.remove('is-error', 'is-loading');
}

function showMeta(text) {
  resultsMeta.textContent = text;
  resultsMeta.hidden = false;
}

function hideMeta() {
  resultsMeta.hidden = true;
}

function clearResults() {
  resultsGrid.innerHTML = '';
}

function statusClass(status) {
  var normalized = (status || '').toLowerCase();
  if (normalized === 'alive') {
    return 'alive';
  }
  if (normalized === 'dead') {
    return 'dead';
  }
  return 'unknown';
}

function getOrDefault(obj, key, fallback) {
  if (obj && obj[key]) {
    return obj[key];
  }
  return fallback;
}

function renderCharacters(characters, append) {
  if (!append) {
    clearResults();
  }

  var fragment = document.createDocumentFragment();

  for (var i = 0; i < characters.length; i++) {
    var character = characters[i];
    var card = document.createElement('article');
    card.className = 'char-card';

    var originName = getOrDefault(character.origin, 'name', 'Desconocido');
    var locationName = getOrDefault(character.location, 'name', 'Desconocida');

    card.innerHTML =
      '<img src="' + character.image + '" alt="' + character.name + '" loading="lazy">' +
      '<div class="char-card-body">' +
      '<h3 class="char-name">' + character.name + '</h3>' +
      '<div class="char-status">' +
      '<span class="status-dot ' + statusClass(character.status) + '"></span>' +
      character.status + ' \u00B7 ' + character.species +
      '</div>' +
      '<p class="char-meta">' +
      '<strong>G\u00E9nero:</strong> ' + character.gender + '<br>' +
      '<strong>Origen:</strong> ' + originName + '<br>' +
      '<strong>\u00DAltima ubicaci\u00F3n:</strong> ' + locationName +
      '</p>' +
      '</div>';

    fragment.appendChild(card);
  }

  resultsGrid.appendChild(fragment);
}

// ---------- API calls ----------

function fetchCharacters(url) {
  return fetch(url).then(function (response) {
    if (!response.ok) {
      return response.json()
        .catch(function () {
          return null;
        })
        .then(function (errorBody) {
          var message = (errorBody && errorBody.error) || ('Error ' + response.status + ' al consultar la API');
          throw new Error(message);
        });
    }
    return response.json();
  });
}

function handleGetAll() {
  hideMeta();
  loadMoreBtn.hidden = true;
  showStatus('Abriendo un portal hacia la base de datos', 'is-loading');

  fetchCharacters(API_BASE)
    .then(function (data) {
      hideStatus();
      renderCharacters(data.results, false);
      showMeta('Mostrando ' + data.results.length + ' de ' + data.info.count + ' personajes');
      nextPageUrl = data.info.next;
      loadMoreBtn.hidden = !nextPageUrl;
    })
    .catch(function (error) {
      clearResults();
      hideMeta();
      loadMoreBtn.hidden = true;
      showStatus('No se pudo conectar con la dimensi\u00F3n C-137: ' + error.message, 'is-error');
    });
}

function handleLoadMore() {
  if (!nextPageUrl) {
    return;
  }

  var originalLabel = loadMoreBtn.textContent;
  loadMoreBtn.textContent = 'Cargando';
  loadMoreBtn.disabled = true;

  fetchCharacters(nextPageUrl)
    .then(function (data) {
      renderCharacters(data.results, true);
      nextPageUrl = data.info.next;
      loadMoreBtn.hidden = !nextPageUrl;
      showMeta('Mostrando ' + resultsGrid.children.length + ' de ' + data.info.count + ' personajes');
    })
    .catch(function (error) {
      showStatus('Ocurri\u00F3 un error al cargar m\u00E1s personajes: ' + error.message, 'is-error');
    })
    .then(function () {
      loadMoreBtn.textContent = originalLabel;
      loadMoreBtn.disabled = false;
    });
}

function handleFilterSubmit(event) {
  event.preventDefault();

  var formData = new FormData(filterForm);
  var params = [];

  formData.forEach(function (value, key) {
    var trimmed = value.replace(/^\s+|\s+$/g, '');
    if (trimmed !== '') {
      params.push(encodeURIComponent(key) + '=' + encodeURIComponent(trimmed));
    }
  });

  if (params.length === 0) {
    showStatus('Escribe al menos un filtro antes de buscar.', 'is-error');
    return;
  }

  loadMoreBtn.hidden = true;
  hideMeta();
  showStatus('Escaneando dimensiones en busca de coincidencias', 'is-loading');

  var queryString = params.join('&');

  fetchCharacters(API_BASE + '/?' + queryString)
    .then(function (data) {
      hideStatus();
      renderCharacters(data.results, false);
      showMeta('Se encontraron ' + data.info.count + ' personajes con esos filtros');
      nextPageUrl = data.info.next;
      loadMoreBtn.hidden = !nextPageUrl;
    })
    .catch(function (error) {
      clearResults();
      hideMeta();
      showStatus('No se encontraron personajes: ' + error.message, 'is-error');
    });
}

getAllBtn.addEventListener('click', handleGetAll);
filterForm.addEventListener('submit', handleFilterSubmit);
loadMoreBtn.addEventListener('click', handleLoadMore);
