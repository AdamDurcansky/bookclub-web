const sampleBooks = [
  {
    title: "Hobit",
    author: "J. R. R. Tolkien",
    genre: "fantasy",
    label: "Fantasy",
    rating: "4,8",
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
    rating: "4,6",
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
    rating: "4,3",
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
    rating: "4,4",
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
    rating: "4,5",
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
    rating: "4,7",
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
const bookFormDialog = document.querySelector("#book-form-dialog");
const bookForm = document.querySelector("#book-form");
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
  if (!book.reviews.length) return { average: "—", count: 0 };
  const average = book.reviews.reduce((sum, review) => sum + Number(review.rating), 0) / book.reviews.length;
  return { average: average.toFixed(1).replace(".", ","), count: book.reviews.length };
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
      : `Priemer ${rating.average} z 5${rating.count === null ? "" : `, ${rating.count} hodnotení`}`;
    return `
      <article class="book-card">
        <button class="book-card-button" type="button" data-book="${escapeHtml(book.id ?? book.title)}" aria-label="Podrobnosti o knihe ${escapeHtml(book.title)}">
          <div class="cover ${escapeHtml(book.cover)}">
            <span class="cover-topline">KNIŽNÝ KOMPAS · ZÁZNAM</span>
            <span class="cover-art">${escapeHtml(book.coverTitle).replaceAll("\n", "<br />")}</span>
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
  const reviewList = liveMode
    ? book.reviews.map((review) => review.note?.trim()
      ? `<li><span class="review-stars" aria-label="Hodnotenie ${review.rating} z 5">${"★".repeat(review.rating)}</span><p>${escapeHtml(review.note)}</p></li>`
      : "").join("")
    : "";
  const ratingForm = liveMode && isEditor
    ? `
      <form class="rating-form" id="rating-form">
        <h3>${ownReview ? "Upraviť tvoje hodnotenie" : "Pridať tvoje hodnotenie"}</h3>
        <label for="member-rating">Tvoje hodnotenie</label>
        <select id="member-rating" name="rating" required>
          <option value="">Vyber počet hviezdičiek</option>
          ${[5, 4, 3, 2, 1].map((value) => `<option value="${value}"${ownReview?.rating === value ? " selected" : ""}>${value} z 5</option>`).join("")}
        </select>
        <label for="member-review">Poznámka <span>(nepovinné, verejné)</span></label>
        <textarea id="member-review" name="note" maxlength="1000" rows="3">${escapeHtml(ownReview?.note || "")}</textarea>
        <button class="button button-dark" type="submit">Uložiť hodnotenie <span aria-hidden="true">→</span></button>
        <p class="dialog-feedback" id="rating-feedback" role="status"></p>
      </form>
    `
    : "";

  bookDialogContent.innerHTML = `
    <p class="eyebrow">${escapeHtml(book.label)} · ${escapeHtml(book.date)}</p>
    <h2 id="book-dialog-title">${escapeHtml(book.title)}</h2>
    <p class="dialog-author">${escapeHtml(book.author)}</p>
    <p class="dialog-rating" aria-label="Priemerné hodnotenie ${rating.average} z 5">★ ${rating.average} / 5${rating.count === null ? "" : ` · ${rating.count} hodnotení`}</p>
    <p class="dialog-notes">${escapeHtml(book.note || "Klub zatiaľ nepridal spoločnú poznámku k tejto knihe.")}</p>
    ${reviewList ? `<ul class="review-list">${reviewList}</ul>` : ""}
    ${liveMode && !book.reviews.length ? '<p class="sample-note">Zatiaľ nikto z klubu túto knihu neohodnotil.</p>' : ""}
    ${!liveMode ? '<p class="sample-note">Ukážkový záznam — nahraďte skutočným hodnotením klubu.</p>' : ""}
    ${ratingForm}
  `;

  const form = bookDialogContent.querySelector("#rating-form");
  if (form) form.addEventListener("submit", (event) => saveReview(event, book.id));
}

async function loadLiveBooks() {
  const [bookResult, reviewResult] = await Promise.all([
    supabaseClient.from("books").select("id,title,author,genre,club_notes,read_on,created_at").order("read_on", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }),
    supabaseClient.from("book_reviews").select("id,book_id,user_id,rating,note,created_at"),
  ]);
  if (bookResult.error) throw new Error(`Knihy sa nepodarilo načítať: ${bookResult.error.message}`);
  if (reviewResult.error) throw new Error(`Hodnotenia sa nepodarilo načítať: ${reviewResult.error.message}`);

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
    reviews: reviewsByBook.get(book.id) || [],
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
      note: formData.get("note").trim() || null,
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
  document.querySelector("#login-feedback").textContent = "";
  loginDialog.showModal();
});

document.querySelector("#close-login").addEventListener("click", () => loginDialog.close());
loginDialog.addEventListener("click", (event) => {
  if (event.target === loginDialog) loginDialog.close();
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient || !loginForm.reportValidity()) return;
  const feedback = document.querySelector("#login-feedback");
  const email = new FormData(loginForm).get("email").trim().toLocaleLowerCase("en-US");
  try {
    const { error } = await supabaseClient.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.href.split("#")[0], shouldCreateUser: false },
    });
    feedback.textContent = error
      ? `Prihlasovací odkaz sa nepodarilo poslať: ${error.message}`
      : "Prihlasovací odkaz sme poslali na tvoj e-mail. Po otvorení odkazu sa vráť na túto stránku.";
  } catch (error) {
    feedback.textContent = `Prihlasovací odkaz sa nepodarilo poslať: ${error.message}`;
  }
});

document.querySelector("#close-book-form").addEventListener("click", () => bookFormDialog.close());
document.querySelector("#add-book").addEventListener("click", () => {
  document.querySelector("#book-feedback").textContent = "";
  bookFormDialog.showModal();
});
bookFormDialog.addEventListener("click", (event) => {
  if (event.target === bookFormDialog) bookFormDialog.close();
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
    read_on: formData.get("read_on") || null,
    club_notes: formData.get("club_notes").trim() || null,
  };
  try {
    const { error } = await supabaseClient.from("books").insert(payload);
    if (error) {
      feedback.textContent = `Knihu sa nepodarilo uložiť: ${error.message}`;
      return;
    }
    bookForm.reset();
    bookFormDialog.close();
    try {
      await loadLiveBooks();
    } catch (error) {
      setStatus(`Kniha je uložená, ale zoznam sa nepodarilo obnoviť: ${error.message}`, true);
    }
  } catch (error) {
    feedback.textContent = `Knihu sa nepodarilo uložiť: ${error.message}`;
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
      setStatus("Prihlásený člen môže pridávať knihy a hodnotenia.");
    }
  } catch (error) {
    books = [];
    renderBooks();
    setStatus(error.message, true);
  }

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    window.setTimeout(() => {
      void (async () => {
      try {
        await updateSession(session);
        await loadLiveBooks();
        if (session?.user && isEditor) {
          setStatus("Prihlásený člen môže pridávať knihy a hodnotenia.");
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

  renderSuggestions();
}

void initialize();
