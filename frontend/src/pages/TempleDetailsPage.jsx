import React, { useEffect, useState } from 'react';
import { Alert, Badge, Breadcrumb, Button, Card, Carousel, Col, Container, Row, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { templeService } from '../services/templeService';
import { feedbackService } from '../services/feedbackService';
import { createSocketConnection } from '../services/socket';
import { aiService } from '../services/aiService';
import { extractErrorMessage, getImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isTempleSaved, toggleSavedTemple } from '../utils/savedTemples';
import LoadingSpinner from '../components/common/LoadingSpinner';

const TempleDetailsPage = () => {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [temple, setTemple] = useState(null);
  const [saved, setSaved] = useState(() => isTempleSaved(id));
  const [services, setServices] = useState([]);
  const [chargePercent, setChargePercent] = useState(5);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [visitGuide, setVisitGuide] = useState('');
  const [guideLoading, setGuideLoading] = useState(false);
  const [guideError, setGuideError] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const [feedbacks, setFeedbacks] = useState([]);
  const [feedbackStats, setFeedbackStats] = useState({ totalReviews: 0, averageRating: 0 });
  const [locationInfo, setLocationInfo] = useState(null);
  const [locationLoading, setLocationLoading] = useState(true);

  useEffect(() => {
    const loadTemple = async () => {
      setLoading(true);
      setLocationLoading(true);
      setError('');
      try {
        const [data, fbRes] = await Promise.all([
          templeService.getTempleById(id),
          feedbackService.getTempleFeedback(id).catch(() => null),
        ]);
        setTemple(data.temple);
        setServices(data.darshanServices || []);
        setChargePercent(data.convenienceChargePercent ?? 5);
        if (fbRes) {
          setFeedbacks(fbRes.feedbacks || []);
          setFeedbackStats(fbRes.stats || { totalReviews: 0, averageRating: 0 });
        }
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }

      try {
        const locRes = await templeService.getLocationInfo(id);
        setLocationInfo(locRes);
      } catch {
        setLocationInfo(null);
      } finally {
        setLocationLoading(false);
      }
    };
    loadTemple();
  }, [id]);

  // Listen for live feedback updates on this temple via Socket.IO
  useEffect(() => {
    const socket = createSocketConnection();
    socket.on('new_feedback', (fb) => {
      if (fb?.temple === id) {
        setFeedbacks((prev) => [fb, ...prev]);
        setFeedbackStats((prev) => {
          const nextCount = (prev.totalReviews || 0) + 1;
          const nextAvg = Number(
            (
              ((prev.averageRating || 0) * (prev.totalReviews || 0) + fb.rating) /
              nextCount
            ).toFixed(1)
          );
          return { ...prev, totalReviews: nextCount, averageRating: nextAvg };
        });
      }
    });
    return () => socket.disconnect();
  }, [id]);

  const handleGenerateVisitGuide = async () => {
    if (!temple?._id) return;
    setGuideLoading(true);
    setGuideError('');
    try {
      const data = await aiService.generateVisitGuide(temple._id);
      setVisitGuide(data.guide);
    } catch (err) {
      setGuideError(extractErrorMessage(err));
    } finally {
      setGuideLoading(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading temple details..." />;

  if (error || !temple) {
    return (
      <Container className="py-5">
        <Alert variant="danger">{error || 'Temple not found.'}</Alert>
        <Button as={Link} to="/temples" className="btn-maroon">
          Back to Temples
        </Button>
      </Container>
    );
  }

  const canBook = !isAuthenticated || user?.role === 'devotee';

  return (
    <Container className="py-4 py-md-5">
      <Breadcrumb className="mb-3 small">
        <Breadcrumb.Item linkAs={Link} linkProps={{ to: '/' }}>
          Home
        </Breadcrumb.Item>
        <Breadcrumb.Item linkAs={Link} linkProps={{ to: '/temples' }}>
          Temples
        </Breadcrumb.Item>
        <Breadcrumb.Item active>{temple.name}</Breadcrumb.Item>
      </Breadcrumb>

      <Row className="g-4 mb-4">
        <Col lg={7}>
          <Card className="de-card overflow-hidden">
            {temple.images?.length > 0 ? (
              <Carousel
                activeIndex={activeSlide}
                onSelect={(idx) => setActiveSlide(idx)}
                interval={4500}
              >
                {temple.images.map((img, idx) => (
                  <Carousel.Item key={`${img}-${idx}`}>
                    <img
                      src={getImageUrl(img)}
                      alt={`${temple.name} view ${idx + 1}`}
                      className="d-block w-100"
                      style={{ height: 390, objectFit: 'cover' }}
                    />
                  </Carousel.Item>
                ))}
              </Carousel>
            ) : (
              <div className="de-temple-fallback" style={{ height: 360 }}>
                <i className="bi bi-bank2 display-3 mb-2" />
                <span>Sacred Temple Sanctuary</span>
              </div>
            )}
          </Card>
          {temple.images?.length > 1 && (
            <div className="d-flex flex-wrap gap-2 mt-2">
              {temple.images.map((img, idx) => (
                <img
                  key={`thumb-${img}-${idx}`}
                  src={getImageUrl(img)}
                  alt={`${temple.name} thumbnail ${idx + 1}`}
                  className={`de-thumb ${activeSlide === idx ? 'active' : ''}`}
                  onClick={() => setActiveSlide(idx)}
                />
              ))}
            </div>
          )}
        </Col>

        <Col lg={5}>
          <Card className="de-card h-100 p-4">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <Badge bg="" className="badge-saffron px-3 py-2">
                Verified Temple Trust
              </Badge>
              <Button
                size="sm"
                variant={saved ? 'danger' : 'outline-danger'}
                onClick={() => {
                  const next = toggleSavedTemple(temple._id);
                  setSaved(next);
                  showToast(next ? 'Temple saved to favorites!' : 'Removed from favorites.', 'info');
                }}
              >
                <i className={`bi ${saved ? 'bi-heart-fill' : 'bi-heart'} me-1`} />
                {saved ? 'Saved' : 'Save'}
              </Button>
            </div>
            <h1 className="font-display fw-bold fs-2 mb-3">{temple.name}</h1>

            <div className="mb-2 d-flex align-items-start gap-2">
              <i className="bi bi-geo-alt-fill text-danger mt-1" />
              <div>
                <span className="fw-semibold">Location: </span>
                <span>{temple.location}</span>
              </div>
            </div>

            <div className="mb-2 d-flex align-items-start gap-2">
              <i className="bi bi-clock-fill text-warning mt-1" />
              <div>
                <span className="fw-semibold">Darshan Timings: </span>
                <span>{temple.timings}</span>
              </div>
            </div>

            {temple.organizer?.name && (
              <div className="mb-3 d-flex align-items-start gap-2">
                <i className="bi bi-person-badge-fill text-secondary mt-1" />
                <div>
                  <span className="fw-semibold">Managed By: </span>
                  <span>{temple.organizer.name}</span>
                </div>
              </div>
            )}

            <hr />
            <p className="text-secondary mb-0" style={{ lineHeight: 1.65 }}>
              {temple.description}
            </p>
          </Card>
        </Col>
      </Row>

      {/* Pilgrim Facilities & Guidelines Strip */}
      <Row className="g-3 mb-5">
        <Col xs={6} md={3}>
          <Card className="de-card p-3 h-100 text-center">
            <i className="bi bi-qr-code-scan fs-4 text-warning mb-1" />
            <div className="small fw-bold">QR Entry Verification</div>
            <div className="text-muted" style={{ fontSize: '0.78rem' }}>
              Digital or printed PDF pass accepted
            </div>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="de-card p-3 h-100 text-center">
            <i className="bi bi-person-vcard fs-4 text-danger mb-1" />
            <div className="small fw-bold">Original Photo ID</div>
            <div className="text-muted" style={{ fontSize: '0.78rem' }}>
              Carry Aadhaar / Passport / DL at gate
            </div>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="de-card p-3 h-100 text-center">
            <i className="bi bi-bag-check fs-4 text-success mb-1" />
            <div className="small fw-bold">Cloak &amp; Footwear Desk</div>
            <div className="text-muted" style={{ fontSize: '0.78rem' }}>
              Dedicated pilgrim counters available
            </div>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="de-card p-3 h-100 text-center">
            <i className="bi bi-heart-pulse fs-4 text-primary mb-1" />
            <div className="small fw-bold">Senior Citizen Assistance</div>
            <div className="text-muted" style={{ fontSize: '0.78rem' }}>
              Wheelchair &amp; helpdesk support
            </div>
          </Card>
        </Col>
      </Row>

      {/* Darshan Categories */}
      <div className="mb-5">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-3 gap-2">
          <div>
            <h2 className="font-display fw-bold mb-1">Available Darshan Categories</h2>
            <p className="text-muted small mb-0">
              Select a category below to reserve your darshan tickets (+{chargePercent}% convenience
              fee applies).
            </p>
          </div>
        </div>

        {!canBook && (
          <Alert variant="info" className="mb-4">
            <i className="bi bi-info-circle me-2" />
            You are signed in as <strong>{user?.role}</strong>. Darshan bookings are available for{' '}
            <strong>Devotee</strong> accounts.
          </Alert>
        )}

        {services.length === 0 ? (
          <Card className="de-card p-4 text-center">
            <p className="text-muted mb-0">
              No active darshan categories are currently configured for this temple.
            </p>
          </Card>
        ) : (
          <Row className="g-4">
            {services.map((svc) => (
              <Col key={svc._id} md={6}>
                <Card className="de-card de-card-hover h-100 p-4">
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div>
                      <Badge
                        bg=""
                        className={`mb-2 px-3 py-2 ${
                          svc.category === 'VIP' ? 'badge-vip' : 'badge-saffron'
                        }`}
                      >
                        {svc.category} Darshan
                      </Badge>
                      <h4 className="font-display fw-bold mb-0">{svc.category} Entry Pass</h4>
                    </div>
                    <div className="text-end">
                      <span className="fs-3 fw-bold" style={{ color: '#6b1d1d' }}>
                        ₹{svc.price}
                      </span>
                      <div className="small text-muted">per ticket</div>
                    </div>
                  </div>

                  <p className="text-secondary flex-grow-1 mb-4">{svc.description}</p>

                  {canBook ? (
                    <Button
                      as={Link}
                      to={`/temples/${temple._id}/book?service=${svc._id}`}
                      className="btn-saffron w-100 py-2"
                    >
                      Book {svc.category} Darshan <i className="bi bi-arrow-right ms-1" />
                    </Button>
                  ) : (
                    <Button variant="secondary" disabled className="w-100 py-2">
                      Devotee Account Required to Book
                    </Button>
                  )}
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </div>

      {/* AI Pilgrim Visit Guide */}
      <Card className="de-summary-box p-4 mb-5">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-2">
          <div>
            <h4 className="font-display fw-bold mb-1">
              <i className="bi bi-stars text-warning me-2" /> AI Pilgrim Visit Guide
            </h4>
            <p className="text-muted small mb-0">
              Get instant recommendations on optimal visit hours, Normal vs VIP choice, dress code,
              and temple etiquette for {temple.name}.
            </p>
          </div>
          <Button
            onClick={handleGenerateVisitGuide}
            className="btn-maroon px-4"
            disabled={guideLoading}
          >
            {guideLoading ? (
              <>
                <Spinner size="sm" className="me-2" /> Generating Guide...
              </>
            ) : visitGuide ? (
              'Refresh AI Guide'
            ) : (
              'Generate Smart Visit Plan'
            )}
          </Button>
        </div>

        {guideError && (
          <Alert variant="danger" className="mt-3 mb-0">
            {guideError}
          </Alert>
        )}

        {visitGuide && (
          <Card className="bg-white border mt-3 p-3 p-md-4">
            <div className="small text-dark" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
              {visitGuide}
            </div>
          </Card>
        )}
      </Card>

      {/* Google Places Map, Directions & Nearby Pilgrim Essentials */}
      <Card className="de-card p-4 mb-5">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <div>
            <h3 className="font-display fw-bold mb-1">
              <i className="bi bi-geo-alt-fill text-danger me-2" />
              Temple Map &amp; Nearby Pilgrim Essentials
            </h3>
            <p className="text-muted small mb-0">
              Live location verification, directions, and nearby stays/transit powered by Google
              Places.
            </p>
          </div>
          {locationInfo?.place?.rating && (
            <Badge bg="light" text="dark" className="border px-3 py-2">
              <i className="bi bi-google text-primary me-1" />★ {locationInfo.place.rating} (
              {Number(locationInfo.place.userRatingCount || 0).toLocaleString('en-IN')} reviews)
            </Badge>
          )}
        </div>

        {locationLoading ? (
          <div className="text-center py-4 text-muted small">
            <Spinner size="sm" className="me-2" /> Loading live Google Maps location &amp; nearby
            services...
          </div>
        ) : locationInfo?.found && locationInfo.place ? (
          <Row className="g-4">
            <Col lg={6}>
              <div className="rounded-3 overflow-hidden border mb-3" style={{ height: 280 }}>
                <iframe
                  title={`${temple.name} map`}
                  src={locationInfo.place.embedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <div className="small mb-2">
                <strong>Verified Address:</strong> {locationInfo.place.formattedAddress}
              </div>
              <div className="d-flex flex-wrap gap-2">
                <Button
                  as="a"
                  href={locationInfo.place.directionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-saffron btn-sm px-3"
                >
                  <i className="bi bi-sign-turn-right-fill me-1" /> Get Directions
                </Button>
                <Button
                  as="a"
                  href={locationInfo.place.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline-maroon btn-sm px-3"
                >
                  <i className="bi bi-map me-1" /> Open in Google Maps
                </Button>
              </div>
            </Col>

            <Col lg={6}>
              <h6 className="fw-bold mb-2">Nearby Stays, Dining &amp; Transit (within 5 km)</h6>
              {locationInfo.nearby?.length > 0 ? (
                <Row className="g-2">
                  {locationInfo.nearby.map((item, idx) => (
                    <Col sm={6} key={`${item.name}-${idx}`}>
                      <Card className="p-2 border h-100 bg-light-subtle">
                        <div className="d-flex justify-content-between align-items-start gap-1 mb-1">
                          <span className="fw-semibold small text-dark">{item.name}</span>
                          {item.rating && (
                            <Badge bg="warning" text="dark" style={{ fontSize: '0.66rem' }}>
                              ★ {item.rating}
                            </Badge>
                          )}
                        </div>
                        <div
                          className="text-uppercase fw-semibold mb-1"
                          style={{ fontSize: '0.68rem', color: '#e65100' }}
                        >
                          {item.type}
                        </div>
                        <div className="text-muted small text-truncate mb-1" title={item.address}>
                          {item.address}
                        </div>
                        {item.mapsUrl && (
                          <a
                            href={item.mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="small fw-semibold text-decoration-none mt-auto"
                            style={{ color: '#6b1d1d' }}
                          >
                            View on Map <i className="bi bi-arrow-up-right" />
                          </a>
                        )}
                      </Card>
                    </Col>
                  ))}
                </Row>
              ) : (
                <p className="small text-muted mb-0">
                  Nearby transit and lodging listings unavailable for this query.
                </p>
              )}
            </Col>
          </Row>
        ) : (
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <span className="small text-muted">
              Location: <strong>{temple.location}</strong>
            </span>
            <Button
              as="a"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${temple.name}, ${temple.location}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="btn-saffron btn-sm"
            >
              <i className="bi bi-map me-1" /> Search on Google Maps
            </Button>
          </div>
        )}
      </Card>

      {/* Verified Pilgrim Feedback */}
      <div>
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <div>
            <h3 className="font-display fw-bold mb-1">Verified Pilgrim Feedback</h3>
            <p className="text-muted small mb-0">
              Reviews shared by devotees after completing their reservations (updates live).
            </p>
          </div>
          {feedbackStats.totalReviews > 0 && (
            <Badge bg="warning" text="dark" className="px-3 py-2 fs-6">
              ★ {feedbackStats.averageRating} / 5 ({feedbackStats.totalReviews} reviews)
            </Badge>
          )}
        </div>

        {feedbacks.length === 0 ? (
          <Card className="de-card p-4 text-center">
            <p className="text-muted mb-0">
              No pilgrim feedback yet for this temple. Book a darshan and share the first review!
            </p>
          </Card>
        ) : (
          <Row className="g-3">
            {feedbacks.map((fb) => (
              <Col md={6} key={fb._id}>
                <Card className="de-card p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold small text-dark">{fb.reviewerLabel}</span>
                    <Badge bg="warning" text="dark">
                      ★ {fb.rating}/5
                    </Badge>
                  </div>
                  <p className="small text-secondary mb-2">&ldquo;{fb.comment}&rdquo;</p>
                  <div className="text-muted" style={{ fontSize: '0.74rem' }}>
                    Booking Experience: {fb.queueExperience || 5}/5 •{' '}
                    {new Date(fb.createdAt).toLocaleDateString('en-IN')}
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </div>
    </Container>
  );
};

export default TempleDetailsPage;
