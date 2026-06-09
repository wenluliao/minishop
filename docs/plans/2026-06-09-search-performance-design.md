# Search Performance Optimization Design

## Problem

Product search is slow due to no debounce, no caching, no request cancellation, and a Navbar search navigation bug that silently discards search terms.

## Scope

Frontend only. No backend changes, no new dependencies.

## Solution: Custom Hooks

### New Files

#### `src/hooks/useDebounce.js`
- Generic debounce hook: `useDebounce(value, delay = 300)`
- Uses `useState` + `useEffect` + `setTimeout`
- Returns the debounced value

#### `src/hooks/useSearchCache.js`
- Module-level `Map` storing `keyword -> { data, timestamp }`
- Exports `get(key)` and `set(key, data)` functions
- TTL: 5 minutes
- Max entries: 50 (evicts oldest when full)

### Modified Files

| File | Change |
|------|--------|
| `Navbar.jsx` | Fix navigation: `/products?search=` -> `/search?q=` |
| `Products.jsx` | Wire search input through `useDebounce` before `useMemo` filter |
| `SearchResults.jsx` | Add cache lookup + `AbortController` for request cancellation |
| `AdminOrders.jsx` | Wire search input through `useDebounce` |
| `AdminCategories.jsx` | Wire search input through `useDebounce` |

### Data Flow (SearchResults)

```
User types -> useDebounce(300ms) -> check cache
  |-- cache hit (< 5min) -> return cached data
  |-- cache miss -> abort previous request -> API call -> store in cache -> render
```

### Out of Scope

- No new npm dependencies
- No backend changes
- No pagination
- No data model changes
