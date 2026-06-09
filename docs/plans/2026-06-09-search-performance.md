# Search Performance Optimization Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Optimize product search performance with debounce, caching, and request cancellation; fix Navbar search navigation bug.

**Architecture:** Create reusable custom hooks (`useDebounce`, `useSearchCache`) in `src/hooks/`. Apply debounce to all search inputs across the app. Add in-memory cache with TTL and AbortController to the SearchResults page API calls. Fix Navbar navigation to use the correct `/search?q=` route.

**Tech Stack:** React 19, React Router v7, Axios, no new dependencies

---

### Task 1: Create useDebounce hook

**Files:**
- Create: `src/hooks/useDebounce.js`

**Step 1: Create the hook file**

```jsx
import { useState, useEffect } from "react";

export default function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
```

**Step 2: Commit**

```bash
git add src/hooks/useDebounce.js
git commit -m "feat: add useDebounce hook for search input optimization"
```

---

### Task 2: Create useSearchCache hook

**Files:**
- Create: `src/hooks/useSearchCache.js`

**Step 1: Create the cache module**

```jsx
const MAX_ENTRIES = 50;
const TTL = 5 * 60 * 1000; // 5 minutes

const cache = new Map();

export function getCached(key) {
  const normalizedKey = key.trim().toLowerCase();
  const entry = cache.get(normalizedKey);

  if (!entry) return null;

  if (Date.now() - entry.timestamp > TTL) {
    cache.delete(normalizedKey);
    return null;
  }

  return entry.data;
}

export function setCache(key, data) {
  const normalizedKey = key.trim().toLowerCase();

  // Evict oldest if at capacity
  if (cache.size >= MAX_ENTRIES && !cache.has(normalizedKey)) {
    const oldestKey = cache.keys().next().value;
    cache.delete(oldestKey);
  }

  cache.set(normalizedKey, {
    data,
    timestamp: Date.now(),
  });
}
```

**Step 2: Commit**

```bash
git add src/hooks/useSearchCache.js
git commit -m "feat: add search result cache with TTL and size limit"
```

---

### Task 3: Fix Navbar search navigation bug

**Files:**
- Modify: `src/components/Navbar.jsx:67-68`

**Problem:** `handleSearch` navigates to `/products?search=${search}` but SearchResults page is at `/search?q=`. The search term is silently discarded.

**Step 1: Fix the navigate call**

Change line 67-68 from:
```jsx
navigate(
  `/products?search=${search}`
);
```

To:
```jsx
navigate(
  `/search?q=${encodeURIComponent(search)}`
);
```

**Step 2: Verify manually**

- Start the dev server: `npm run dev`
- Type a search term in the Navbar search bar and press Enter
- Confirm it navigates to `/search?q=<term>` and shows results

**Step 3: Commit**

```bash
git add src/components/Navbar.jsx
git commit -m "fix: Navbar search now navigates to correct /search?q= route"
```

---

### Task 4: Add debounce to Products page search

**Files:**
- Modify: `src/pages/Products.jsx:1-7` (imports)
- Modify: `src/pages/Products.jsx:94-145` (useMemo dependencies)

**Step 1: Import useDebounce and create debounced search value**

Add to imports (line 7):
```jsx
import useDebounce from "../hooks/useDebounce";
```

After the `search` state declaration (after line 41), add:
```jsx
const debouncedSearch = useDebounce(search);
```

**Step 2: Update useMemo to use debouncedSearch**

In the `filteredProducts` useMemo (lines 94-145):
- Replace all occurrences of `search` with `debouncedSearch` inside the filter callback (lines 102 and 107)
- Update the dependency array (line 144): change `search` to `debouncedSearch`

The filter callback becomes:
```jsx
const matchSearch =
  product.title
    .toLowerCase()
    .includes(
      debouncedSearch.toLowerCase()
    ) ||
  product.brand
    .toLowerCase()
    .includes(
      debouncedSearch.toLowerCase()
    );
```

Dependency array becomes:
```jsx
[products, debouncedSearch, category, sort]
```

Note: The `search` state and the input's `value={search}` / `onChange` remain unchanged — the input stays responsive, only the filtering is debounced.

**Step 3: Verify manually**

- Open `/products` page
- Type quickly in the search box
- Confirm the product grid updates only after a ~300ms pause (not on every keystroke)
- Confirm the input text still updates immediately (responsive typing)

**Step 4: Commit**

```bash
git add src/pages/Products.jsx
git commit -m "feat: add debounce to Products page search filter"
```

---

### Task 5: Add cache and AbortController to SearchResults page

**Files:**
- Modify: `src/pages/SearchResults.jsx:1-6` (imports)
- Modify: `src/pages/SearchResults.jsx:50-74` (useEffect)

**Step 1: Add imports**

Add after existing imports:
```jsx
import useDebounce from "../hooks/useDebounce";
import { getCached, setCache } from "../hooks/useSearchCache";
```

**Step 2: Create debounced query**

After the `query` variable (after line 38), add:
```jsx
const debouncedQuery = useDebounce(query);
```

**Step 3: Rewrite the useEffect with cache + AbortController**

Replace the entire useEffect (lines 50-74) with:

```jsx
useEffect(() => {
  if (!debouncedQuery) {
    setFilteredProducts([]);
    setLoading(false);
    return;
  }

  // Check cache first
  const cached = getCached(debouncedQuery);
  if (cached) {
    setFilteredProducts(cached);
    setLoading(false);
    return;
  }

  const controller = new AbortController();

  const fetchSearch = async () => {
    try {
      setLoading(true);

      const { data } = await API.get(
        `/products/search?q=${encodeURIComponent(debouncedQuery)}`,
        { signal: controller.signal }
      );

      setFilteredProducts(data);
      setCache(debouncedQuery, data);
    } catch (error) {
      if (error.name !== "CanceledError") {
        toast.error("Search Failed");
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  fetchSearch();

  return () => controller.abort();
}, [debouncedQuery]);
```

**Step 4: Verify manually**

- Navigate to `/search?q=phone`
- Confirm results load and display
- Navigate to `/search?q=laptop`, then back to `/search?q=phone`
- Confirm the second load of "phone" is instant (cached)
- Open Network tab, confirm no duplicate request for "phone"

**Step 5: Commit**

```bash
git add src/pages/SearchResults.jsx
git commit -m "feat: add search cache and request cancellation to SearchResults"
```

---

### Task 6: Add debounce to AdminOrders search

**Files:**
- Modify: `src/pages/admin/AdminOrders.jsx:1-6` (imports)
- Modify: `src/pages/admin/AdminOrders.jsx:117-166` (filteredOrders)

**Step 1: Import useDebounce**

Add to imports:
```jsx
import useDebounce from "../../hooks/useDebounce";
```

**Step 2: Create debounced search value**

After the `search` state (after line 29), add:
```jsx
const debouncedSearch = useDebounce(search);
```

**Step 3: Update filteredOrders to use debouncedSearch**

In the `filteredOrders` filter (line 117-166), change:
```jsx
const searchTerm =
  search.toLowerCase();
```
To:
```jsx
const searchTerm =
  debouncedSearch.toLowerCase();
```

**Step 4: Commit**

```bash
git add src/pages/admin/AdminOrders.jsx
git commit -m "feat: add debounce to AdminOrders search"
```

---

### Task 7: Add debounce to AdminCategories search

**Files:**
- Modify: `src/pages/admin/AdminCategories.jsx:1` (imports)
- Modify: `src/pages/admin/AdminCategories.jsx:220-242` (filteredCategories)

**Step 1: Import useDebounce**

Add to imports:
```jsx
import useDebounce from "../../hooks/useDebounce";
```

**Step 2: Create debounced search value**

After the `search` state (after line 27), add:
```jsx
const debouncedSearch = useDebounce(search);
```

**Step 3: Update filteredCategories to use debouncedSearch**

In the `filteredCategories` filter (line 221-242), change:
```jsx
const matchSearch =
  category.title
    ?.toLowerCase()
    .includes(
      search.toLowerCase()
    );
```
To:
```jsx
const matchSearch =
  category.title
    ?.toLowerCase()
    .includes(
      debouncedSearch.toLowerCase()
    );
```

**Step 4: Commit**

```bash
git add src/pages/admin/AdminCategories.jsx
git commit -m "feat: add debounce to AdminCategories search"
```

---

### Task 8: Final verification

**Step 1: Start dev server and test all search paths**

```bash
npm run dev
```

Test checklist:
- [ ] Navbar search → navigates to `/search?q=<term>` and shows results
- [ ] Products page search → filtering debounced, input stays responsive
- [ ] SearchResults page → results cached, repeated searches are instant
- [ ] SearchResults page → rapid navigation doesn't cause stale results (AbortController)
- [ ] AdminOrders search → filtering debounced
- [ ] AdminCategories search → filtering debounced

**Step 2: Final commit (if any fixes needed)**

```bash
git add -A
git commit -m "chore: final search optimization cleanup"
```
