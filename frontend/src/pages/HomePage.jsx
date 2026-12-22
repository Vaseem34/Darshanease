import React, { useEffect, useState } from 'react';
import { Badge, Button, Card, Col, Container, Form, InputGroup, Row } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { templeService } from '../services/templeService';
import { utilityService } from '../services/utilityService';
import TempleCard from '../components/common/TempleCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import AnimatedCounter from '../components/common/AnimatedCounter';

const POPULAR_DESTINATIONS = [
  'Varanasi',
  'Tirumala',
  'Madurai',
  'Ujjain',
  'Puri',
  'Mumbai',
  'Uttarakhand',
  'Gujarat',
  'Rameswaram',
  'Katra',
  'Thanjavur',
  'Guwahati',
  'Kolkata',
];

const HomePage = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [allTemples, setAllTemples] = useState([]);
  const [panchang, setPanchang] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const [data, panchangRes] = await Promise.all([
          templeService.getTemples(),
          utilityService.getDailyPanchang().catch(() => null),
        ]);
        setAllTemples(data.temples || []);
        if (panchangRes?.panchang) setPanchang(panchangRes.panchang);
      } catch {
        setAllTemples([]);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchTerm.trim();
    navigate(query ? `/temples?search=${encodeURIComponent(query)}` : '/temples');
  };

  const featuredTemples = allTemples.slice(0, 6);
  const totalServicesCount = allTemples.reduce(
    (sum, t) => sum + (t.darshanServices?.length || 0),
    0
  );

  return (
    <>
      {/* Hero Banner */}
      <section className="de-hero py-5">
        <div className="de-hero-ornament" />
        <div className="de-hero-mandala" aria-hidden="true" />
        <Container className="position-relative py-lg-4">
          <Row className="align-items-center gy-4">
            <Col lg={7}>
              <span className="badge bg-warning text-dark px-3 py-2 mb-3 fw-semibold">
                <i className="bi bi-stars me-1" /> India&apos;s Unified Sacred Darshan Portal
              </span>
              <h1 className="display-5 fw-bold mb-3">
                Hassle-Free Temple Darshan Booking
              </h1>
              <p className="lead mb-4 opacity-90">
                Explore revered temples across India, compare Normal &amp; VIP Darshan passes with
                transparent pricing, and download your QR-verified PDF e-ticket in seconds.
              </p>

              <Form onSubmit={handleSearchSubmit} className="mb-4">
                <InputGroup size="lg" className="shadow-sm">
                  <Form.Control
                    type="text"
                    placeholder="Search temples by name or city (e.g., Varanasi, Madurai, Kedarnath)..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Button type="submit" className="btn-saffron px-4">
                    <i className="bi bi-search me-2" /> Find Temples
                  </Button>
                </InputGroup>
              </Form>

              <div className="d-flex flex-wrap gap-3">
                <Button as={Link} to="/temples" variant="light" className="fw-semibold px-4 py-2">
                  Explore All {allTemples.length > 0 ? allTemples.length : ''} Temples
                </Button>
                {!isAuthenticated ? (
                  <Button
                    as={Link}
                    to="/register"
                    variant="outline-warning"
                    className="fw-semibold px-4 py-2"
                  >
                    Create Free Account
                  </Button>
                ) : user?.role === 'organizer' ? (
                  <Button
                    as={Link}
                    to="/organizer/dashboard"
                    variant="outline-warning"
                    className="fw-semibold px-4 py-2"
                  >
                    Go to Organizer Dashboard
                  </Button>
                ) : user?.role === 'admin' ? (
                  <Button
                    as={Link}
                    to="/admin/dashboard"
                    variant="outline-warning"
                    className="fw-semibold px-4 py-2"
                  >
                    Go to Admin Dashboard
                  </Button>
                ) : (
                  <Button
                    as={Link}
                    to="/my-bookings"
                    variant="outline-warning"
                    className="fw-semibold px-4 py-2"
                  >
                    View My Bookings
                  </Button>
                )}
              </div>
            </Col>

            <Col lg={5}>
              <Card className="bg-white text-dark border-0 rounded-4 shadow-lg p-4 de-float-card">
                <h5 className="font-display fw-bold mb-3" style={{ color: '#6b1d1d' }}>
                  Why Pilgrims Trust DarshanEase
                </h5>
                <div className="d-flex align-items-start gap-3 mb-3">
                  <div className="p-2 rounded-3 badge-saffron">
                    <i className="bi bi-calendar2-check fs-4" />
                  </div>
                  <div>
                    <h6 className="fw-bold mb-1">Unified Slot Reservation</h6>
                    <p className="small text-muted mb-0">
                      Compare Normal &amp; VIP darshan categories across major shrines in one place.
                    </p>
                  </div>
                </div>
                <div className="d-flex align-items-start gap-3 mb-3">
                  <div className="p-2 rounded-3 badge-saffron">
                    <i className="bi bi-qr-code-scan fs-4" />
                  </div>
                  <div>
                    <h6 className="fw-bold mb-1">Instant PDF &amp; QR Pass</h6>
                    <p className="small text-muted mb-0">
                      Download verified e-tickets with embedded QR codes right after confirmation.
                    </p>
                  </div>
                </div>
                <div className="d-flex align-items-start gap-3">
                  <div className="p-2 rounded-3 badge-saffron">
                    <i className="bi bi-stars fs-4" />
                  </div>
                  <div>
                    <h6 className="fw-bold mb-1">AI Pilgrim Assistant (DarshanSaathi)</h6>
                    <p className="small text-muted mb-0">
                      Get live answers on temple timings, pricing breakdowns, and smart visit guides.
                    </p>
                  </div>
                </div>
              </Card>
            </Col>
          </Row>
        </Container>
      </section>

      {/* Platform Scale Ribbon */}
      <section className="de-stats-ribbon py-4">
        <Container>
          <Row className="text-center g-3">
            <Col xs={6} md={3}>
              <div className="fs-2 fw-bold" style={{ color: '#6b1d1d' }}>
                <AnimatedCounter target={allTemples.length || 15} suffix="+" />
              </div>
              <div className="small text-muted fw-semibold">Verified Temples</div>
            </Col>
            <Col xs={6} md={3}>
              <div className="fs-2 fw-bold" style={{ color: '#e65100' }}>
                <AnimatedCounter target={totalServicesCount || 30} suffix="+" />
              </div>
              <div className="small text-muted fw-semibold">Normal &amp; VIP Passes</div>
            </Col>
            <Col xs={6} md={3}>
              <div className="fs-2 fw-bold" style={{ color: '#1b5e20' }}>
                <AnimatedCounter target={100} suffix="%" />
              </div>
              <div className="small text-muted fw-semibold">QR-Verified PDF Passes</div>
            </Col>
            <Col xs={6} md={3}>
              <div className="fs-2 fw-bold" style={{ color: '#b8860b' }}>
                24/7
              </div>
              <div className="small text-muted fw-semibold">Voice &amp; AI Concierge</div>
            </Col>
          </Row>
        </Container>
      </section>

      {/* Daily Panchang & Live Community Chat Strip */}
      {panchang && (
        <section className="pt-4">
          <Container>
            <Card className="de-summary-box p-3 p-md-4">
              <Row className="align-items-center gy-3">
                <Col lg={8}>
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <Badge bg="" className="badge-saffron">
                      Today&apos;s Sacred Panchang
                    </Badge>
                    <span className="small fw-bold text-dark">
                      {panchang.weekday} • {panchang.paksha} (Day {panchang.tithiDay}) •{' '}
                      {panchang.nakshatra} Nakshatra
                    </span>
                  </div>
                  <div className="small text-muted">
                    <strong>Brahma Muhurat:</strong> {panchang.brahmaMuhurat} |{' '}
                    <strong>Abhijit Muhurat:</strong> {panchang.abhijitMuhurat} |{' '}
                    <strong>Sandhya Aarti:</strong> {panchang.sandhyaAartiWindow}
                  </div>
                </Col>
                <Col lg={4} className="text-lg-end">
                  <Button as={Link} to="/live-chat" className="btn-maroon btn-sm px-3 py-2">
                    <i className="bi bi-broadcast me-2 text-warning" /> Join Live Pilgrim Chat
                  </Button>
                </Col>
              </Row>
            </Card>
          </Container>
        </section>
      )}

      {/* Popular Sacred Destinations Quick-Browse */}
      <section className="pt-5 pb-2">
        <Container>
          <div className="text-center mb-3">
            <span className="text-uppercase small fw-bold" style={{ color: '#e65100' }}>
              Explore Across India
            </span>
            <h3 className="font-display fw-bold mb-2">Browse by Sacred Destination</h3>
          </div>
          <div className="d-flex flex-wrap justify-content-center gap-2">
            {POPULAR_DESTINATIONS.map((city) => (
              <Link
                key={city}
                to={`/temples?search=${encodeURIComponent(city)}`}
                className="de-chip text-decoration-none"
              >
                <i className="bi bi-geo-alt-fill me-1 text-danger" />
                {city}
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* Featured Temples */}
      <section className="py-5">
        <Container>
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4 gap-2">
            <div>
              <span className="text-uppercase small fw-bold" style={{ color: '#e65100' }}>
                Sacred Destinations
              </span>
              <h2 className="font-display fw-bold mb-0">Featured Temples</h2>
            </div>
            <Button as={Link} to="/temples" className="btn-outline-maroon">
              Explore All {allTemples.length} Temples <i className="bi bi-arrow-right ms-1" />
            </Button>
          </div>

          {loading ? (
            <LoadingSpinner message="Loading sacred temples..." />
          ) : featuredTemples.length === 0 ? (
            <Card className="de-card p-5 text-center">
              <p className="text-muted mb-3">No temples are currently listed yet.</p>
              <div>
                <Button as={Link} to="/register" className="btn-saffron">
                  Register as Temple Organizer
                </Button>
              </div>
            </Card>
          ) : (
            <Row className="g-4">
              {featuredTemples.map((temple, idx) => (
                <Col key={temple._id} md={6} lg={4}>
                  <TempleCard temple={temple} index={idx} />
                </Col>
              ))}
            </Row>
          )}
        </Container>
      </section>

      {/* Normal vs VIP Comparison */}
      <section className="py-5" style={{ backgroundColor: '#fdf4e3' }}>
        <Container>
          <div className="text-center mb-4">
            <span className="text-uppercase small fw-bold" style={{ color: '#e65100' }}>
              Flexible Seva &amp; Entry Options
            </span>
            <h2 className="font-display fw-bold">Choose Your Darshan Experience</h2>
          </div>
          <Row className="g-4 mb-5">
            <Col md={6}>
              <Card className="de-card h-100 p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <Badge bg="" className="badge-saffron px-3 py-2">
                    Normal Darshan
                  </Badge>
                  <span className="small text-muted fw-semibold">Starting ₹40</span>
                </div>
                <h4 className="font-display fw-bold mb-2">Regulated General Darshan</h4>
                <p className="text-muted small mb-3">
                  Ideal for devotees seeking peaceful, economical sanctum entry with structured
                  queue timings and transparent e-ticketing.
                </p>
                <ul className="small text-secondary mb-0 ps-3">
                  <li className="mb-1">Confirmed date &amp; QR-verified digital pass</li>
                  <li className="mb-1">Predictable queue flow during operating hours</li>
                  <li>Book up to 20 family tickets in one reservation</li>
                </ul>
              </Card>
            </Col>
            <Col md={6}>
              <Card className="de-card h-100 p-4 border-warning">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <Badge bg="" className="badge-vip px-3 py-2">
                    VIP Darshan
                  </Badge>
                  <span className="small text-muted fw-semibold">Priority Corridor</span>
                </div>
                <h4 className="font-display fw-bold mb-2">Priority &amp; Special Entry Pass</h4>
                <p className="text-muted small mb-3">
                  Designed for families, senior citizens, and travelers looking for expedited access,
                  dedicated corridors, and complimentary prasadam inclusions.
                </p>
                <ul className="small text-secondary mb-0 ps-3">
                  <li className="mb-1">Dedicated priority queue &amp; shorter wait times</li>
                  <li className="mb-1">Includes special aarti / prasad benefits per temple</li>
                  <li>Instant QR e-ticket PDF ready for entry verification</li>
                </ul>
              </Card>
            </Col>
          </Row>

          {/* How It Works */}
          <div className="text-center mb-4">
            <h3 className="font-display fw-bold">Book Your Darshan in 3 Easy Steps</h3>
          </div>
          <Row className="g-4">
            <Col md={4}>
              <Card className="de-card h-100 p-4 text-center">
                <div
                  className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle"
                  style={{ width: 64, height: 64, backgroundColor: '#fff3e0', color: '#e65100' }}
                >
                  <i className="bi bi-search fs-3" />
                </div>
                <h5 className="font-display fw-bold">1. Explore Temples</h5>
                <p className="small text-muted mb-0">
                  Search by temple name or destination, inspect timings, and generate an AI Pilgrim
                  Visit Guide before choosing.
                </p>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="de-card h-100 p-4 text-center">
                <div
                  className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle"
                  style={{ width: 64, height: 64, backgroundColor: '#fff3e0', color: '#e65100' }}
                >
                  <i className="bi bi-ticket-detailed fs-3" />
                </div>
                <h5 className="font-display fw-bold">2. Confirm Your Slot</h5>
                <p className="small text-muted mb-0">
                  Enter devotee details, pick your visit date and ticket count, and verify the live
                  itemized total before confirming.
                </p>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="de-card h-100 p-4 text-center">
                <div
                  className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle"
                  style={{ width: 64, height: 64, backgroundColor: '#fff3e0', color: '#e65100' }}
                >
                  <i className="bi bi-file-earmark-pdf fs-3" />
                </div>
                <h5 className="font-display fw-bold">3. Download QR Ticket</h5>
                <p className="small text-muted mb-0">
                  Access your booking history anytime and download your official PDF pass embedded
                  with a scannable QR code.
                </p>
              </Card>
            </Col>
          </Row>
        </Container>
      </section>

      {/* Temple Trust & Pilgrim Helpline Section */}
      <section className="py-5">
        <Container>
          <Row className="g-4 mb-4">
            <Col lg={7}>
              <Card className="de-hero rounded-4 p-4 p-md-5 border-0 shadow-lg h-100">
                <h3 className="font-display fw-bold mb-2">
                  Manage a Temple or Devasthanam Trust?
                </h3>
                <p className="mb-4 opacity-90">
                  Onboard your temple profile in minutes, upload galleries, configure Normal &amp;
                  VIP pricing with AI assistance, and track devotee bookings &amp; revenue in one
                  dedicated Organizer Dashboard.
                </p>
                <div>
                  <Button
                    as={Link}
                    to={isAuthenticated && user?.role === 'organizer' ? '/organizer/dashboard' : '/register'}
                    className="btn-saffron px-4 py-2"
                  >
                    {isAuthenticated && user?.role === 'organizer'
                      ? 'Open Organizer Dashboard'
                      : 'Register Temple Trust'}
                  </Button>
                </div>
              </Card>
            </Col>

            <Col lg={5}>
              <Card className="de-card p-4 p-md-5 h-100 border-warning">
                <Badge bg="" className="badge-saffron align-self-start mb-2 px-3 py-2">
                  24/7 Pilgrim Support Desk
                </Badge>
                <h4 className="font-display fw-bold mb-2">Need Darshan Assistance?</h4>
                <p className="small text-muted mb-3">
                  Reach our dedicated helpline anytime or tap the Voice &amp; AI Assistant button to
                  speak commands hands-free.
                </p>
                <div className="d-flex flex-column gap-2">
                  <a
                    href="tel:+919014760662"
                    className="btn btn-outline-maroon text-start d-flex align-items-center justify-content-between"
                  >
                    <span>
                      <i className="bi bi-telephone-fill me-2" /> +91 9014760662
                    </span>
                    <span className="small">Call Helpline</span>
                  </a>
                  <a
                    href="mailto:vaseemmohammad2104@gmail.com"
                    className="btn btn-outline-secondary text-start d-flex align-items-center justify-content-between"
                  >
                    <span className="text-truncate me-2">
                      <i className="bi bi-envelope-fill me-2 text-danger" />
                      vaseemmohammad2104@gmail.com
                    </span>
                    <span className="small">Email</span>
                  </a>
                </div>
              </Card>
            </Col>
          </Row>
        </Container>
      </section>
    </>
  );
};

export default HomePage;
