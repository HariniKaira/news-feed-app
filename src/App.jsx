import React, { useEffect, useState, useRef } from "react";

/**
 * News Feed App
 * - Uses Mediastack API (VITE_MEDIASTACK_KEY)
 * - Category filters, search (client side), dark mode, infinite scroll
 */

const LIMIT = 10; // items per request

function App() {
  const API_KEY = import.meta.env.VITE_MEDIASTACK_KEY;

  const [news, setNews] = useState([]);
  const [category, setCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0); // page 0 => offset = 0
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  // track last category to reset when it changes
  const lastCategoryRef = useRef(category);

  // Fetch function
  useEffect(() => {
    // If category changed, reset the listing
    if (lastCategoryRef.current !== category) {
      setNews([]);
      setPage(0);
      setHasMore(true);
      lastCategoryRef.current = category;
    }

    const controller = new AbortController();
    const fetchNews = async () => {
      try {
        setLoading(true);
        setError(null);

        const offset = page * LIMIT;
        let url = `http://api.mediastack.com/v1/news?access_key=${API_KEY}&countries=in&limit=${LIMIT}&offset=${offset}&sort=published_desc`;

        if (category !== "all") {
          url += `&categories=${category}`;
        }

        const res = await fetch(url, { signal: controller.signal });
        const data = await res.json();

        // Mediastack returns data in data.data
        if (data && data.data) {
          if (page === 0) {
            setNews(data.data);
          } else {
            // append
            setNews((prev) => [...prev, ...data.data]);
          }

          // if less than limit returned, no more pages
          if (data.data.length < LIMIT) {
            setHasMore(false);
          } else {
            setHasMore(true);
          }
        } else {
          // When API returns no data property
          if (page === 0) setNews([]);
          setHasMore(false);
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setError("Failed to fetch news. Try again.");
        }
      } finally {
        setLoading(false);
      }
    };

    // Only fetch if API key present
    if (!API_KEY || API_KEY === "YOUR_KEY_HERE") {
      setError("API key not set. Add VITE_MEDIASTACK_KEY in .env.");
      setLoading(false);
      return;
    }

    fetchNews();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, page, API_KEY]);

  // Infinite scroll handler
  useEffect(() => {
    const onScroll = () => {
      if (loading || !hasMore) return;

      const scrollPosition =
        window.innerHeight + document.documentElement.scrollTop;
      const threshold = document.documentElement.offsetHeight - 300; // 300px from bottom

      if (scrollPosition >= threshold) {
        setPage((p) => p + 1);
      }
    };

    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [loading, hasMore]);

  // Filter client side based on searchQuery
  const filteredNews = news.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const title = (item.title || "").toLowerCase();
    const desc = (item.description || "").toLowerCase();
    return title.includes(q) || desc.includes(q);
  });

  const categories = [
    "all",
    "technology",
    "business",
    "sports",
    "health",
    "entertainment",
  ];

  // UI
  return (
    <div className={darkMode ? "dark" : ""}>
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 dark:text-white transition-colors duration-200">
        {/* NAVBAR */}
        <nav className="bg-blue-600 dark:bg-gray-800 text-white p-4 shadow-md">
          <div className="max-w-6xl mx-auto flex items-center gap-4">
            {/* Title */}
            <div className="flex-1">
              <h1 className="text-xl font-bold">News Feed App</h1>
            </div>

            {/* Search (in navbar per your choice C) */}
            <div className="flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search news..."
                className="w-full max-w-md px-3 py-2 rounded-lg text-gray-800 focus:outline-none"
              />
            </div>

            {/* Categories (scrollable if small screen) */}
            <div className="hidden md:flex gap-2 items-center">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setCategory(cat);
                    setPage(0);
                    lastCategoryRef.current = cat;
                  }}
                  className={`px-3 py-1 rounded-md text-sm font-medium transition ${
                    cat === category
                      ? "bg-white text-blue-600"
                      : "bg-blue-500 bg-opacity-80 text-white hover:bg-blue-400"
                  }`}
                >
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
              ))}
            </div>

            {/* Dark Mode toggle */}
            <div className="ml-3">
              <button
                onClick={() => setDarkMode((d) => !d)}
                className="bg-white text-blue-600 dark:bg-gray-700 dark:text-yellow-300 px-3 py-2 rounded-md shadow-sm"
              >
                {darkMode ? "☀️ Light" : "🌙 Dark"}
              </button>
            </div>
          </div>

          {/* Mobile categories (below navbar on small screens) */}
          <div className="md:hidden mt-3 flex gap-2 overflow-x-auto px-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setCategory(cat);
                  setPage(0);
                  lastCategoryRef.current = cat;
                }}
                className={`px-3 py-1 rounded-md text-sm font-medium flex-shrink-0 ${
                  cat === category
                    ? "bg-white text-blue-600"
                    : "bg-blue-500 bg-opacity-80 text-white"
                }`}
              >
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            ))}
          </div>
        </nav>

        {/* Content */}
        <main className="max-w-6xl mx-auto p-6">
          {/* Info / status */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Showing {filteredNews.length} results • Category:{" "}
                <span className="font-semibold">
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </span>
              </p>
            </div>
            <div>
              {loading && (
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Loading...
                </p>
              )}
            </div>
          </div>

          {/* Grid */}
          <div className="grid md:grid-cols-3 gap-6">
            {filteredNews.map((article, idx) => (
              <article
                key={`${article.url || idx}`}
                className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow hover:shadow-lg transition"
              >
                {article.image ? (
                  <img
                    src={article.image}
                    alt=""
                    className="w-full h-44 object-cover rounded-md mb-3"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : null}
                <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
                  {article.title}
                </h2>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  {article.description || "No description available."}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 dark:text-blue-300 font-medium"
                  >
                    Read More →
                  </a>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {article.source || ""}
                  </span>
                </div>
              </article>
            ))}
          </div>

          {/* No results / Error */}
          {!loading && filteredNews.length === 0 && (
            <div className="text-center mt-10">
              <p className="text-gray-600 dark:text-gray-300">
                {error ? error : "No news found for this query/category."}
              </p>
            </div>
          )}

          {/* Loading spinner or end message */}
          <div className="mt-8 text-center">
            {loading && <p className="text-gray-600 dark:text-gray-300">Loading more articles...</p>}
            {!hasMore && !loading && (
              <p className="text-gray-500 dark:text-gray-400">You've reached the end.</p>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
