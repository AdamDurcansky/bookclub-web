const sampleBooks = [
  {
    title: "Hobit",
    author: "J. R. R. Tolkien",
    genre: "fantasy",
    label: "Fantasy",
    rating: "9,6",
    date: "Jeseň 2024",
    note: "Malá výprava, ktorá nás zaviedla oveľa ďalej, než sme čakali. Najviac sme si užili svet plný hádaniek a nečakaných priateľstiev.",
    cover: "cover-a",
    coverTitle: "HOBIT",
  },
  {
    title: "Malý princ",
    author: "Antoine de Saint-Exupéry",
    genre: "klasika",
    label: "Klasika",
    rating: "9,2",
    date: "Zima 2024",
    note: "Príbeh, ku ktorému sa dá vrátiť v každom veku. Rozprávali sme sa o priateľstve, zodpovednosti a o tom, čo je naozaj dôležité.",
    cover: "cover-b",
    coverTitle: "MALÝ\nPRINC",
  },
  {
    title: "Volanie divočiny",
    author: "Jack London",
    genre: "dobrodružstvo",
    label: "Dobrodružstvo",
    rating: "8,6",
    date: "Jar 2025",
    note: "Divoká cesta za slobodou, odvahou a vlastným miestom vo svete. Po dočítaní sme mali chuť vyraziť von.",
    cover: "cover-c",
    coverTitle: "VOLANIE\nDIVOČINY",
  },
  {
    title: "Tajomná záhrada",
    author: "Frances Hodgson Burnett",
    genre: "klasika",
    label: "Klasika",
    rating: "8,8",
    date: "Leto 2025",
    note: "Jemný príbeh o tom, ako starostlivosť a dobrá spoločnosť dokážu meniť ľudí — aj záhrady.",
    cover: "cover-d",
    coverTitle: "TAJOMNÁ\nZÁHRADA",
  },
  {
    title: "Cesta do stredu Zeme",
    author: "Jules Verne",
    genre: "dobrodružstvo",
    label: "Dobrodružstvo",
    rating: "9",
    date: "Jeseň 2025",
    note: "Dobrodružná klasika plná objavovania. Každá kapitola priniesla novú otázku a dôvod otočiť ešte jednu stranu.",
    cover: "cover-e",
    coverTitle: "CESTA DO\nSTREDU ZEME",
  },
  {
    title: "Momo",
    author: "Michael Ende",
    genre: "fantasy",
    label: "Fantasy",
    rating: "9,4",
    date: "Zima 2025",
    note: "Fantastický príbeh, ktorý nás prinútil zamyslieť sa nad časom, pozornosťou a tým, ako dobre počúvame jeden druhého.",
    cover: "cover-f",
    coverTitle: "MOMO",
  },
];

const starterSuggestions = [
  { title: "Tajomný ostrov", author: "Jules Verne", reason: "Dobrodružstvo, vynaliezavosť a ostrov, ktorý treba preskúmať." },
  { title: "Meno vetra", author: "Patrick Rothfuss", reason: "Fantasy príbeh pre tých, čo majú radi legendy a hudbu." },
  { title: "Svet podľa Garpa", author: "John Irving", reason: "Ukážkový tip na spoločnú debatu." },
];

const storageKeys = {
  votes: "knizny-kompas-votes",
  suggestions: "knizny-kompas-suggestions",
};

const genreLabels = {
  dobrodružstvo: "Dobrodružstvo",
  fantasy: "Fantasy",
  klasika: "Klasika",
  "iné": "Iné",
};

const coverClasses = ["cover-a", "cover-b", "cover-c", "cover-d", "cover-e", "cover-f"];
const grid = document.querySelector("#book-grid");
const searchInput = document.querySelector("#book-search");
const emptyState = document.querySelector("#empty-state");
const countLabel = document.querySelector("#book-count");
const suggestionList = document.querySelector("#suggestion-list");
const suggestionDialog = document.querySelector("#suggestion-dialog");
const suggestionForm = document.querySelector("#suggestion-form");
const loginDialog = document.querySelector("#login-dialog");
const loginForm = document.querySelector("#login-form");
const passwordDialog = document.querySelector("#password-dialog");
const passwordForm = document.querySelector("#password-form");
const bookFormDialog = document.querySelector("#book-form-dialog");
const bookForm = document.querySelector("#book-form");
const bookFormTitle = document.querySelector("#book-form-title");
const bookSubmitButton = document.querySelector("#book-submit");
const coverSearchButton = document.querySelector("#search-book-covers");
const coverSearchStatus = document.querySelector("#cover-search-status");
const coverSearchResults = document.querySelector("#cover-search-results");
const bookCoverUrlInput = document.querySelector("#book-cover-url");
const bookIsbnInput = document.querySelector("#book-isbn");
const bookDialog = document.querySelector("#book-dialog");
const bookDialogContent = document.querySelector("#book-dialog-content");
const appStatus = document.querySelector("#app-status");
const memberStatus = document.querySelector("#member-status");
const addBookButton = document.querySelector("#add-book");
const authButton = document.querySelector("#auth-button");

const supabaseConfig = window.BOOKCLUB_SUPABASE || {};
const supabaseClient = window.supabase?.createClient && supabaseConfig.url && supabaseConfig.anonKey
  ? window.supabase.createClient(supabaseConfig.url, supabaseConfig.anonKey)
  : null;
let books = [...sampleBooks];
let activeFilter = "all";
let currentSession = null;
let currentUser = null;
let isEditor = false;
let liveMode = false;
let editingBookId = null;
let coverCandidates = [];
let activeCoverSearch = null;

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Keep the current page usable when browser storage is unavailable.
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function safeImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function setStatus(message, isError = false) {
  appStatus.textContent = message;
  appStatus.classList.toggle("error", isError);
  appStatus.hidden = !message;
}

function formatReadDate(date) {
  if (!date) return "Dátum neuvedený";
  return new Date(`${date}T00:00:00`).toLocaleDateString("sk-SK", { month: "long", year: "numeric" });
}

function getRating(book) {
  if (!liveMode) return { average: book.rating, count: null };
  if (book.club_rating != null) {
    return {
      average: Number(book.club_rating).toLocaleString("sk-SK", { maximumFractionDigits: 3 }),
      count: null,
      historical: true,
    };
  }
  if (book.rating_average == null) return { average: "—", count: 0 };
  return {
    average: Number(book.rating_average).toLocaleString("sk-SK", { maximumFractionDigits: 1 }),
    count: Number(book.rating_count),
  };
}

function renderBooks() {
  const query = searchInput.value.trim().toLocaleLowerCase("sk");
  const visibleBooks = books.filter((book) => {
    const matchesGenre = activeFilter === "all" || book.genre === activeFilter;
    const matchesQuery = `${book.title} ${book.author}`.toLocaleLowerCase("sk").includes(query);
    return matchesGenre && matchesQuery;
  });

  grid.innerHTML = visibleBooks.map((book) => {
    const rating = getRating(book);
    const ratingLabel = rating.count === 0
      ? "Zatiaľ bez hodnotenia"
      : `${rating.historical ? "Historický klubový priemer" : "Priemer"} ${rating.average} z 10${rating.count === null ? "" : `, ${rating.count} hodnotení`}`;
    const coverUrl = safeImageUrl(book.cover_url);
    return `
      <article class="book-card">
        <button class="book-card-button" type="button" data-book="${escapeHtml(book.id ?? book.title)}" aria-label="Podrobnosti o knihe ${escapeHtml(book.title)}">
          <div class="cover ${escapeHtml(book.cover)}">
            <span class="cover-topline">KNIŽNÝ KOMPAS · ZÁZNAM</span>
              ${coverUrl
                ? `<img class="cover-image" src="${escapeHtml(coverUrl)}" alt="Obálka knihy ${escapeHtml(book.title)}" data-fallback-title="${escapeHtml(book.coverTitle)}" loading="lazy" />`
                : `<span class="cover-art">${escapeHtml(book.coverTitle).replaceAll("\n", "<br />")}</span>`}
          </div>
          <div class="card-body">
            <div class="card-meta"><span class="genre-tag">${escapeHtml(book.label)}</span><span class="rating" aria-label="${escapeHtml(ratingLabel)}">★<strong>${rating.average}</strong></span></div>
            <h3 class="card-title">${escapeHtml(book.title)}</h3>
            <p class="card-author">${escapeHtml(book.author)}</p>
            <p class="card-note">${escapeHtml(book.note || "Klubová poznámka zatiaľ chýba.")}</p>
            <span class="card-date">${escapeHtml(book.date)}</span>
          </div>
        </button>
      </article>
    `;
  }).join("");

  grid.querySelectorAll(".cover-image").forEach((image) => {
    image.addEventListener("error", () => {
      const fallback = document.createElement("span");
      fallback.className = "cover-art";
      fallback.textContent = image.dataset.fallbackTitle;
      image.replaceWith(fallback);
    }, { once: true });
  });

  emptyState.hidden = visibleBooks.length > 0;
  countLabel.textContent = `${visibleBooks.length} ${visibleBooks.length === 1 ? "kniha" : visibleBooks.length > 1 && visibleBooks.length < 5 ? "knihy" : "kníh"}`;
}

function renderSuggestions() {
  const suggestions = [...starterSuggestions, ...readStorage(storageKeys.suggestions, [])];
  const votes = readStorage(storageKeys.votes, []);
  suggestionList.innerHTML = suggestions.map((suggestion, index) => {
    const voted = votes.includes(index);
    return `
      <article class="suggestion-card">
        <div class="suggestion-copy">
          <h3>${escapeHtml(suggestion.title)}</h3>
          <p>${escapeHtml(suggestion.author || "Autor neuveden")}${suggestion.reason ? ` · ${escapeHtml(suggestion.reason)}` : ""}</p>
        </div>
        <button class="vote-button${voted ? " voted" : ""}" type="button" data-vote="${index}" aria-pressed="${voted}" aria-label="${voted ? "Zrušiť hlas" : "Hlasovať"} za ${escapeHtml(suggestion.title)}">↑<span>${voted ? "1" : "0"}</span></button>
      </article>
    `;
  }).join("");
}

function renderMemberControls() {
  authButton.textContent = currentUser ? "Odhlásiť sa" : "Prihlásiť sa";
  addBookButton.hidden = !liveMode || !isEditor;
  if (!liveMode) {
    memberStatus.textContent = "Ukážkový obsah";
  } else if (isEditor) {
    memberStatus.textContent = "Prihlásený člen s právami na úpravy";
  } else if (currentUser) {
    memberStatus.textContent = "Prihlásený účet bez práv na úpravy";
  } else {
    memberStatus.textContent = "Verejný náhľad";
  }
}

function renderBookDetail(book) {
  const rating = getRating(book);
  const ownReview = book.reviews?.find((review) => review.user_id === currentUser?.id);
  const ratingForm = liveMode && isEditor && !rating.historical
    ? `
      <form class="rating-form" id="rating-form">
        <h3>${ownReview ? "Upraviť tvoje hodnotenie" : "Pridať tvoje hodnotenie"}</h3>
        <label for="member-rating">Tvoje hodnotenie</label>
        <select id="member-rating" name="rating" required>
          <option value="">Vyber hodnotenie</option>
          ${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((value) => `<option value="${value}"${ownReview?.rating === value ? " selected" : ""}>${value} z 10</option>`).join("")}
        </select>
        <button class="button button-dark" type="submit">Uložiť hodnotenie <span aria-hidden="true">→</span></button>
        <p class="dialog-feedback" id="rating-feedback" role="status"></p>
      </form>
    `
    : "";

  bookDialogContent.innerHTML = `
    <p class="eyebrow">${escapeHtml(book.label)} · ${escapeHtml(book.date)}</p>
    <h2 id="book-dialog-title">${escapeHtml(book.title)}</h2>
    <p class="dialog-author">${escapeHtml(book.author)}</p>
    <p class="dialog-rating" aria-label="Priemerné hodnotenie ${rating.average} z 10">★ ${rating.average} / 10${rating.count === null ? "" : ` · ${rating.count} hodnotení`}</p>
    <p class="dialog-notes">${escapeHtml(book.note || "Klub zatiaľ nepridal spoločnú poznámku k tejto knihe.")}</p>
    ${liveMode && isEditor ? '<button class="button button-outline" id="edit-book-entry" type="button">Upraviť knihu</button>' : ""}
    ${liveMode && rating.count === 0 ? '<p class="sample-note">Zatiaľ nikto z klubu túto knihu neohodnotil.</p>' : ""}
    ${!liveMode ? '<p class="sample-note">Ukážkový záznam — nahraďte skutočným hodnotením klubu.</p>' : ""}
    ${ratingForm}
  `;

  const form = bookDialogContent.querySelector("#rating-form");
  if (form) form.addEventListener("submit", (event) => saveReview(event, book.id));

  const editBookButton = bookDialogContent.querySelector("#edit-book-entry");
  if (editBookButton) editBookButton.addEventListener("click", () => {
    bookDialog.close();
    bookForm.reset();
    clearCoverSearch(book.cover_url ? "Súčasná obálka zostane, ak nevyberieš inú." : "");
    editingBookId = book.id;
    bookFormTitle.innerHTML = "Upraviť <em>knihu</em>";
    bookSubmitButton.textContent = "Uložiť zmeny";
    bookForm.elements.title.value = book.title;
    bookForm.elements.author.value = book.author;
    bookForm.elements.genre.value = book.genre;
    bookForm.elements.read_on.value = book.read_on || "";
    bookForm.elements.club_notes.value = book.club_notes || "";
    bookCoverUrlInput.value = book.cover_url || "";
    bookIsbnInput.value = book.isbn || "";
    document.querySelector("#book-feedback").textContent = "";
    bookFormDialog.showModal();
  });
}

async function loadLiveBooks() {
  const ownReviewsRequest = currentUser && isEditor
    ? supabaseClient.from("book_reviews").select("id,book_id,user_id,rating")
    : Promise.resolve({ data: [], error: null });
  const [bookResult, ratingResult, reviewResult] = await Promise.all([
    supabaseClient.from("books").select("id,title,author,genre,club_notes,club_rating,cover_url,isbn,read_on,created_at").order("read_on", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }),
    supabaseClient.rpc("get_book_rating_averages"),
    ownReviewsRequest,
  ]);
  if (bookResult.error) throw new Error(`Knihy sa nepodarilo načítať: ${bookResult.error.message}`);
  if (ratingResult.error) throw new Error(`Priemerné hodnotenia sa nepodarilo načítať: ${ratingResult.error.message}`);
  if (reviewResult.error) throw new Error(`Hodnotenia sa nepodarilo načítať: ${reviewResult.error.message}`);

  const ratingsByBook = new Map(ratingResult.data.map((rating) => [rating.book_id, rating]));
  const reviewsByBook = new Map();
  for (const review of reviewResult.data) {
    const reviews = reviewsByBook.get(review.book_id) || [];
    reviews.push(review);
    reviewsByBook.set(review.book_id, reviews);
  }

  books = bookResult.data.map((book, index) => ({
    ...book,
    genre: book.genre.toLocaleLowerCase("sk"),
    label: genreLabels[book.genre.toLocaleLowerCase("sk")] || book.genre,
    note: book.club_notes || "",
    date: formatReadDate(book.read_on),
    cover: coverClasses[index % coverClasses.length],
    coverTitle: book.title.toLocaleUpperCase("sk"),
    cover_url: safeImageUrl(book.cover_url),
    reviews: reviewsByBook.get(book.id) || [],
    rating_average: ratingsByBook.get(book.id)?.average_rating ?? null,
    rating_count: ratingsByBook.get(book.id)?.rating_count ?? 0,
  }));
  renderBooks();
}

async function updateSession(session) {
  currentSession = session;
  currentUser = session?.user || null;
  isEditor = false;
  if (currentUser) {
    const email = currentUser.email?.toLocaleLowerCase("en-US");
    if (!email) throw new Error("Prihlásený účet nemá e-mailovú adresu na overenie členstva.");
    const { data, error } = await supabaseClient
      .from("club_members")
      .select("role")
      .eq("email", email)
      .maybeSingle();
    if (error) throw new Error(`Prihlásenie funguje, ale nepodarilo sa overiť oprávnenia: ${error.message}`);
    isEditor = data?.role === "editor" || data?.role === "admin";
  }
  renderMemberControls();
}

async function saveReview(event, bookId) {
  event.preventDefault();
  const form = event.currentTarget;
  const feedback = form.querySelector("#rating-feedback");
  if (!form.reportValidity() || !currentUser || !isEditor) return;
  const formData = new FormData(form);
  try {
    const { error } = await supabaseClient.from("book_reviews").upsert({
      book_id: bookId,
      user_id: currentUser.id,
      rating: Number(formData.get("rating")),
      updated_at: new Date().toISOString(),
    }, { onConflict: "book_id,user_id" });
    if (error) {
      feedback.textContent = `Hodnotenie sa nepodarilo uložiť: ${error.message}`;
      return;
    }
    await loadLiveBooks();
    const updatedBook = books.find((book) => book.id === bookId);
    if (updatedBook) renderBookDetail(updatedBook);
  } catch (error) {
    feedback.textContent = `Hodnotenie sa nepodarilo uložiť: ${error.message}`;
  }
}

document.querySelectorAll(".filter-button").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll(".filter-button").forEach((filterButton) => {
      const selected = filterButton === button;
      filterButton.classList.toggle("active", selected);
      filterButton.setAttribute("aria-pressed", String(selected));
    });
    renderBooks();
  });
});

searchInput.addEventListener("input", renderBooks);

grid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-book]");
  if (!button) return;
  const book = books.find((item) => String(item.id ?? item.title) === button.dataset.book);
  if (!book) return;
  renderBookDetail(book);
  bookDialog.showModal();
});

document.querySelector("#close-book").addEventListener("click", () => bookDialog.close());
bookDialog.addEventListener("click", (event) => {
  if (event.target === bookDialog) bookDialog.close();
});

suggestionList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-vote]");
  if (!button) return;
  const index = Number(button.dataset.vote);
  const votes = readStorage(storageKeys.votes, []);
  const nextVotes = votes.includes(index) ? votes.filter((vote) => vote !== index) : [...votes, index];
  saveStorage(storageKeys.votes, nextVotes);
  renderSuggestions();
});

document.querySelector("#open-suggestion").addEventListener("click", () => suggestionDialog.showModal());
document.querySelector("#close-suggestion").addEventListener("click", () => suggestionDialog.close());
suggestionDialog.addEventListener("click", (event) => {
  if (event.target === suggestionDialog) suggestionDialog.close();
});

suggestionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!suggestionForm.reportValidity()) return;

  const formData = new FormData(suggestionForm);
  const suggestions = readStorage(storageKeys.suggestions, []);
  suggestions.push({
    title: formData.get("title").trim(),
    author: formData.get("author").trim(),
    reason: formData.get("reason").trim(),
  });
  saveStorage(storageKeys.suggestions, suggestions);
  suggestionForm.reset();
  suggestionDialog.close();
  renderSuggestions();
});

authButton.addEventListener("click", async () => {
  if (!supabaseClient) {
    setStatus("Prihlasovanie ešte nie je nastavené. Doplňte URL a anon key v supabase-config.js.", true);
    return;
  }
  if (currentSession) {
    try {
      const { error } = await supabaseClient.auth.signOut();
      if (error) setStatus(`Odhlásenie sa nepodarilo: ${error.message}`, true);
    } catch (error) {
      setStatus(`Odhlásenie sa nepodarilo: ${error.message}`, true);
    }
    return;
  }
  const feedback = document.querySelector("#login-feedback");
  feedback.classList.remove("error");
  feedback.textContent = "";
  loginDialog.showModal();
});

document.querySelector("#close-login").addEventListener("click", () => loginDialog.close());
loginDialog.addEventListener("click", (event) => {
  if (event.target === loginDialog) loginDialog.close();
});

document.querySelector("#forgot-password").addEventListener("click", async () => {
  const feedback = document.querySelector("#login-feedback");
  const email = loginForm.elements.email.value.trim().toLocaleLowerCase("en-US");
  if (!email) {
    loginForm.elements.email.focus();
    feedback.classList.add("error");
    feedback.textContent = "Najprv zadaj svoj e-mail.";
    return;
  }

  feedback.classList.remove("error");
  feedback.textContent = "Posielam odkaz na nastavenie hesla…";
  try {
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.href.split("#")[0],
    });
    feedback.classList.toggle("error", Boolean(error));
    feedback.textContent = error
      ? `Odkaz na nastavenie hesla sa nepodarilo poslať: ${error.message}`
      : "Ak je e-mail registrovaný, poslali sme naň odkaz na nastavenie hesla. Po otvorení odkazu si zvolíš heslo.";
  } catch (error) {
    feedback.classList.add("error");
    feedback.textContent = `Odkaz na nastavenie hesla sa nepodarilo poslať: ${error.message}`;
  }
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient || !loginForm.reportValidity()) return;
  const feedback = document.querySelector("#login-feedback");
  const formData = new FormData(loginForm);
  const email = formData.get("email").trim().toLocaleLowerCase("en-US");
  const password = formData.get("password");
  try {
    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    feedback.classList.toggle("error", Boolean(error));
    feedback.textContent = error
      ? "Prihlásenie sa nepodarilo. Skontroluj e-mail a heslo, prípadne si nastav nové heslo."
      : "Prihlásenie úspešné.";
    if (!error) {
      loginForm.reset();
      loginDialog.close();
    }
  } catch (error) {
    feedback.classList.add("error");
    feedback.textContent = `Prihlásenie sa nepodarilo: ${error.message}`;
  }
});

document.querySelector("#close-password").addEventListener("click", () => passwordDialog.close());
passwordDialog.addEventListener("click", (event) => {
  if (event.target === passwordDialog) passwordDialog.close();
});

passwordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient || !passwordForm.reportValidity()) return;
  const feedback = document.querySelector("#password-feedback");
  const formData = new FormData(passwordForm);
  const password = formData.get("password");
  if (password !== formData.get("confirm_password")) {
    feedback.classList.add("error");
    feedback.textContent = "Zadané heslá sa nezhodujú.";
    return;
  }

  feedback.classList.remove("error");
  feedback.textContent = "Ukladám nové heslo…";
  try {
    const { error } = await supabaseClient.auth.updateUser({ password });
    if (error) throw new Error(error.message);
    passwordForm.reset();
    passwordDialog.close();
    loginDialog.close();
    setStatus("Heslo je nastavené. Nabudúce sa prihlás e-mailom a heslom.");
  } catch (error) {
    feedback.classList.add("error");
    feedback.textContent = `Heslo sa nepodarilo uložiť: ${error.message}`;
  }
});

document.querySelector("#close-book-form").addEventListener("click", () => bookFormDialog.close());
document.querySelector("#add-book").addEventListener("click", () => {
  editingBookId = null;
  bookForm.reset();
  clearCoverSearch();
  bookFormTitle.innerHTML = "Pridať <em>prečítanú knihu</em>";
  bookSubmitButton.innerHTML = 'Uložiť knihu <span aria-hidden="true">→</span>';
  document.querySelector("#book-feedback").textContent = "";
  bookFormDialog.showModal();
});
bookFormDialog.addEventListener("click", (event) => {
  if (event.target === bookFormDialog) bookFormDialog.close();
});

function clearCoverSearch(message = "") {
  activeCoverSearch?.abort();
  activeCoverSearch = null;
  coverCandidates = [];
  coverSearchButton.disabled = false;
  coverSearchStatus.classList.remove("error");
  coverSearchStatus.textContent = message;
  coverSearchResults.replaceChildren();
  bookCoverUrlInput.value = "";
  bookIsbnInput.value = "";
}

function renderCoverCandidates(container, candidates) {
  container.innerHTML = candidates.map((candidate, index) => `
    <button class="cover-option" type="button" data-cover-index="${index}" aria-pressed="false">
      <img src="${escapeHtml(candidate.imageUrl)}" alt="" loading="lazy" />
      <span class="cover-option-copy">
        <strong>${escapeHtml(candidate.title)}</strong>
        <span>${escapeHtml(candidate.authors)}</span>
        ${candidate.isbn ? `<span>ISBN ${escapeHtml(candidate.isbn)}</span>` : ""}
      </span>
    </button>
  `).join("");
}

async function fetchBookCoverCandidates(title, author, signal) {
  const query = new URLSearchParams({
    q: `intitle:${title} inauthor:${author}`,
    maxResults: "8",
    printType: "books",
  });
  const response = await fetch(`https://www.googleapis.com/books/v1/volumes?${query}`, { signal });
  if (!response.ok) throw new Error(`Vyhľadávanie zlyhalo (HTTP ${response.status}).`);

  const result = await response.json();
  return (result.items || []).flatMap((item) => {
    const volume = item.volumeInfo || {};
    const imageUrl = safeImageUrl(volume.imageLinks?.thumbnail || volume.imageLinks?.smallThumbnail);
    if (!imageUrl) return [];
    const identifiers = volume.industryIdentifiers || [];
    return [{
      title: volume.title || title,
      authors: (volume.authors || [author]).join(", "),
      imageUrl,
      isbn: identifiers.find((identifier) => identifier.type === "ISBN_13")?.identifier
        || identifiers.find((identifier) => identifier.type === "ISBN_10")?.identifier
        || "",
    }];
  });
}

async function searchBookCovers() {
  const title = bookForm.elements.title.value.trim();
  const author = bookForm.elements.author.value.trim();
  if (!title || !author) {
    coverSearchStatus.classList.add("error");
    coverSearchStatus.textContent = "Najprv zadaj názov knihy aj autora.";
    return;
  }

  clearCoverSearch();
  coverSearchButton.disabled = true;
  coverSearchStatus.textContent = "Hľadám obálky…";
  const controller = new AbortController();
  activeCoverSearch = controller;
  const timeoutId = window.setTimeout(() => controller.abort(), 12000);

  try {
    if (activeCoverSearch !== controller) return;
    coverCandidates = await fetchBookCoverCandidates(title, author, controller.signal);
    if (activeCoverSearch !== controller) return;

    if (!coverCandidates.length) {
      coverSearchStatus.textContent = "Nenašiel som obálku. Knihu môžeš uložiť aj bez nej.";
      return;
    }

    renderCoverCandidates(coverSearchResults, coverCandidates);
    coverSearchStatus.textContent = "Vyber správne vydanie knihy:";
  } catch (error) {
    if (error.name === "AbortError" && activeCoverSearch !== controller) return;
    coverSearchStatus.classList.add("error");
    coverSearchStatus.textContent = error.name === "AbortError"
      ? "Vyhľadávanie trvalo príliš dlho. Knihu môžeš uložiť aj bez obálky."
      : `${error.message} Knihu môžeš uložiť aj bez obálky.`;
  } finally {
    window.clearTimeout(timeoutId);
    if (activeCoverSearch === controller) {
      activeCoverSearch = null;
      coverSearchButton.disabled = false;
    }
  }
}

coverSearchButton.addEventListener("click", searchBookCovers);
coverSearchResults.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cover-index]");
  if (!button) return;
  const candidate = coverCandidates[Number(button.dataset.coverIndex)];
  if (!candidate) return;

  coverSearchResults.querySelectorAll(".cover-option").forEach((option) => {
    const selected = option === button;
    option.classList.toggle("selected", selected);
    option.setAttribute("aria-pressed", String(selected));
  });
  bookCoverUrlInput.value = candidate.imageUrl;
  bookIsbnInput.value = candidate.isbn;
  coverSearchStatus.textContent = `Vybraná obálka: ${candidate.title}`;
});

["title", "author"].forEach((field) => {
  bookForm.elements[field].addEventListener("input", () => {
    if (activeCoverSearch || coverCandidates.length || bookCoverUrlInput.value) {
      clearCoverSearch("Názov alebo autor sa zmenil. Vyhľadaj obálku znova.");
    }
  });
});

bookForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const feedback = document.querySelector("#book-feedback");
  if (!bookForm.reportValidity() || !isEditor) return;
  const formData = new FormData(bookForm);
  const payload = {
    title: formData.get("title").trim(),
    author: formData.get("author").trim(),
    genre: formData.get("genre"),
    cover_url: formData.get("cover_url") || null,
    isbn: formData.get("isbn") || null,
    read_on: formData.get("read_on") || null,
    club_notes: formData.get("club_notes").trim() || null,
  };
  const savedBookId = editingBookId;
  try {
    const request = savedBookId
      ? supabaseClient.from("books").update(payload).eq("id", savedBookId)
      : supabaseClient.from("books").insert(payload);
    const { error } = await request;
    if (error) {
      feedback.textContent = `Knihu sa nepodarilo ${savedBookId ? "upraviť" : "uložiť"}: ${error.message}`;
      return;
    }
    editingBookId = null;
    bookForm.reset();
    clearCoverSearch();
    bookFormDialog.close();
    try {
      await loadLiveBooks();
      const updatedBook = savedBookId ? books.find((book) => book.id === savedBookId) : null;
      if (updatedBook) {
        renderBookDetail(updatedBook);
        bookDialog.showModal();
      }
    } catch (error) {
      setStatus(`Kniha je ${savedBookId ? "upravená" : "uložená"}, ale zoznam sa nepodarilo obnoviť: ${error.message}`, true);
    }
  } catch (error) {
    feedback.textContent = `Knihu sa nepodarilo ${savedBookId ? "upraviť" : "uložiť"}: ${error.message}`;
  }
});

async function initialize() {
  if (!supabaseClient) {
    setStatus("Ukážkový režim: po nastavení Supabase budú knihy a hodnotenia zdieľané medzi členmi.");
    renderMemberControls();
    renderBooks();
    renderSuggestions();
    return;
  }

  liveMode = true;
  setStatus("Pripájam sa k databáze klubu…");
  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === "INITIAL_SESSION") return;
    window.setTimeout(() => {
      void (async () => {
        try {
          await updateSession(session);
          await loadLiveBooks();
          if (event === "PASSWORD_RECOVERY") {
            passwordForm.reset();
            document.querySelector("#password-feedback").textContent = "";
            if (!passwordDialog.open) passwordDialog.showModal();
          } else if (session?.user && isEditor) {
            setStatus("Prihlásený člen môže pridávať a upravovať knihy aj hodnotenia.");
          } else if (session?.user) {
            setStatus("Prihlásený účet zatiaľ nemá práva na úpravy.");
          } else {
            setStatus("Verejný náhľad — prihlás sa ako oprávnený člen a pridávaj knihy či hodnotenia.");
          }
        } catch (error) {
          setStatus(error.message, true);
        }
      })();
    }, 0);
  });

  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw new Error(`Prihlásenie sa nepodarilo načítať: ${error.message}`);
    await updateSession(data.session);
    await loadLiveBooks();
    if (!isEditor && currentUser) {
      setStatus("Prihlásený účet zatiaľ nemá práva na úpravy. Verejné knihy a hodnotenia si môžeš prezerať.");
    } else if (!currentUser) {
      setStatus("Verejný náhľad — prihlás sa ako oprávnený člen a pridávaj knihy či hodnotenia.");
    } else {
      setStatus("Prihlásený člen môže pridávať a upravovať knihy aj hodnotenia.");
    }
  } catch (error) {
    books = [];
    renderBooks();
    setStatus(error.message, true);
  }

  renderSuggestions();
}

void initialize();
