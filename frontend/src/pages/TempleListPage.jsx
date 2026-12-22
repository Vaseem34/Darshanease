import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Col, Container, Form, InputGroup, Row } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { templeService } from '../services/templeService';
import { extractErrorMessage } from '../services/api';
import TempleCard from '../components/common/TempleCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { getSavedTempleIds } from '../utils/savedTemples';

const QUICK_FILTERS = [
  'All',
  'Varanasi',
  'Tirumala',
  'Gujarat',
  'Tamil Nadu',
  'Uttarakhand',
  'Ujjain',
  'Puri',
  'Mumbai',
  'Katra',
  'Guwahati',
  'Kolkata',
];

const TempleListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [temples, setTemples] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('featured');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState(() => getSavedTempleIds());

  useEffect(() => {
    const sync = () => setSavedIds(getSavedTempleIds());
    window.addEventListener('darshanease:saved-change', sync);
    return () => window.removeEventListener('darshanease:saved-change', sync);
  }, []);

  const fetchTemples = useCallback(async (query) => {
    setLoading(true);
    setError('');
    try {
      const data = await templeService.getTemples(query);
      setTemples(data.temples || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    setSearchInput(q);
    fetchTemples(q);
  }, [searchParams, fetchTemples]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed) {
      setSearchParams({ search: trimmed });
    } else {
      setSearchParams({});
    }
  };

  const handleQuickCity = (city) => {
    if (city === 'All') {
      setSearchInput('');
      setSearchParams({});
    } else {
      setSearchInput(city);
      setSearchParams({ search: city });
    }
  };

  const handleClear = () => {
    setSearchInput('');
    setCategoryFilter('ALL');
    setSortBy('featured');
    setSavedOnly(false);
    setSearchParams({});
  };

  const displayedTemples = useMemo(() => {
    let list = [...temples];

    if (savedOnly) {
      list = list.filter((t) => savedIds.includes(t._id));
    }

    if (categoryFilter === 'VIP') {
      list = list.filter((t) => t.darshanServices?.some((s) => s.category === 'VIP'));
    } else if (categoryFilter === 'BUDGET') {
      list = list.filter((t) => typeof t.startingPrice === 'number' && t.startingPrice <= 100);
    }

    if (sortBy === 'price_asc') {
      list.sort(
        (a, b) =>
          (a.startingPrice ?? Number.MAX_SAFE_INTEGER) -
          (b.startingPrice ?? Number.MAX_SAFE_INTEGER)
      );
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => (b.startingPrice ?? -1) - (a.startingPrice ?? -1));
    } else if (sortBy === 'name_asc') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [temples, categoryFilter, sortBy, savedOnly, savedIds]);

  const activeQuery = searchParams.get('search') || '';

  return (
    <>
      <section className="de-page-header py-4">
        <Container>
          <h1 className="font-display fw-bold mb-1">Explore Sacred Temples</h1>
          <p className="mb-0 opacity-90">
            Browse temple galleries, operating timings, and book Normal or VIP Darshan passes
            across India.
          </p>
        </Container>
      </section>

      <Container className="py-4 py-md-5">
        {/* Search, Filter & Sort Controls */}
        <Form onSubmit={handleSearch} className="mb-3">
          <Row className="g-2 align-items-center">
            <Col lg={5}>
              <InputGroup>
                <InputGroup.Text className="bg-white">
                  <i className="bi bi-search text-muted" />
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Search by temple name or city/state..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                {searchInput && (
                  <Button variant="outline-secondary" onClick={handleClear}>
                    Clear
                  </Button>
                )}
                <Button type="submit" className="btn-saffron px-4">
                  Search
                </Button>
              </InputGroup>
            </Col>

            <Col sm={6} lg={3}>
              <Form.Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter darshan availability"
              >
                <option value="ALL">All Darshan Options</option>
                <option value="VIP">VIP Darshan Available</option>
                <option value="BUDGET">Budget Friendly (≤ ₹100)</option>
              </Form.Select>
            </Col>

            <Col sm={6} lg={2}>
              <Form.Select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort temples"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
              </Form.Select>
            </Col>

            <Col lg={2} className="d-flex justify-content-lg-end align-items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={savedOnly ? 'danger' : 'outline-danger'}
                onClick={() => setSavedOnly((prev) => !prev)}
                title="Show only saved temples"
              >
                <i className={`bi ${savedOnly ? 'bi-heart-fill' : 'bi-heart'} me-1`} />
                Saved ({savedIds.length})
              </Button>
              <span className="small text-muted fw-semibold text-nowrap">
                {!loading && `${displayedTemples.length}`}
              </span>
            </Col>
          </Row>
        </Form>

        {/* Quick Destination Filter Chips */}
        <div className="d-flex flex-wrap gap-2 mb-4">
          {QUICK_FILTERS.map((city) => {
            const isActive =
              (city === 'All' && !activeQuery) ||
              activeQuery.toLowerCase() === city.toLowerCase();
            return (
              <button
                key={city}
                type="button"
                onClick={() => handleQuickCity(city)}
                className={`de-chip ${isActive ? 'active' : ''}`}
              >
                {city}
              </button>
            );
          })}
        </div>

        {error && <Alert variant="danger">{error}</Alert>}

        {loading ? (
          <LoadingSpinner message="Fetching temples..." />
        ) : displayedTemples.length === 0 ? (
          <div className="de-card p-5 text-center">
            <i className="bi bi-building-slash fs-1 text-muted d-block mb-2" />
            <h5 className="font-display fw-bold">No Temples Found</h5>
            <p className="text-muted mb-3">
              We could not find any temples matching your search or filter criteria.
            </p>
            <Button onClick={handleClear} className="btn-saffron">
              Reset Filters &amp; Show All
            </Button>
          </div>
        ) : (
          <Row className="g-4">
            {displayedTemples.map((temple, idx) => (
              <Col key={temple._id} md={6} lg={4}>
                <TempleCard temple={temple} index={idx} />
              </Col>
            ))}
          </Row>
        )}
      </Container>
    </>
  );
};

export default TempleListPage;
