import React, { useEffect, useState } from 'react';
import { Badge, Button, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../../services/api';
import { isTempleSaved, toggleSavedTemple } from '../../utils/savedTemples';
import { useToast } from '../../context/ToastContext';

const TempleCard = ({ temple, index = 0 }) => {
  const { showToast } = useToast();
  const [imgError, setImgError] = useState(false);
  const [saved, setSaved] = useState(() => isTempleSaved(temple._id));

  useEffect(() => {
    const syncSaved = () => setSaved(isTempleSaved(temple._id));
    window.addEventListener('darshanease:saved-change', syncSaved);
    return () => window.removeEventListener('darshanease:saved-change', syncSaved);
  }, [temple._id]);

  const handleToggleSave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const nowSaved = toggleSavedTemple(temple._id);
    setSaved(nowSaved);
    showToast(
      nowSaved ? `Saved ${temple.name} to favorites.` : `Removed ${temple.name} from favorites.`,
      'info'
    );
  };

  const coverImage = temple.images?.length ? getImageUrl(temple.images[0]) : '';
  const services = temple.darshanServices || [];

  return (
    <Card
      className="de-card de-card-hover h-100 overflow-hidden de-stagger-card"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <div className="position-relative overflow-hidden">
        {coverImage && !imgError ? (
          <img
            src={coverImage}
            alt={temple.name}
            className="de-temple-img de-img-zoom"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="de-temple-fallback">
            <i className="bi bi-bank2 fs-1 mb-2" />
            <span className="small fw-semibold">Sacred Temple</span>
          </div>
        )}
        <button
          type="button"
          onClick={handleToggleSave}
          aria-label={saved ? 'Remove from saved temples' : 'Save temple'}
          title={saved ? 'Saved to favorites' : 'Save temple'}
          className="de-save-pill position-absolute top-0 end-0 m-2"
        >
          <i className={`bi ${saved ? 'bi-heart-fill text-danger' : 'bi-heart'}`} />
        </button>
      </div>

      <Card.Body className="d-flex flex-column p-4">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <Card.Title className="font-display fw-bold mb-0 fs-5 text-dark">
            {temple.name}
          </Card.Title>
          {temple.reviewCount > 0 && (
            <Badge bg="warning" text="dark" className="text-nowrap">
              ★ {temple.averageRating} ({temple.reviewCount})
            </Badge>
          )}
        </div>

        <div className="small text-muted mb-2">
          <i className="bi bi-geo-alt-fill text-danger me-1" />
          {temple.location}
        </div>

        <div className="small text-muted mb-3">
          <i className="bi bi-clock-fill text-warning me-1" />
          {temple.timings}
        </div>

        <Card.Text className="small text-secondary flex-grow-1" style={{ lineHeight: 1.55 }}>
          {temple.description.length > 125
            ? `${temple.description.slice(0, 125)}...`
            : temple.description}
        </Card.Text>

        <div className="d-flex flex-wrap gap-2 mb-3">
          {services.length > 0 ? (
            services.map((svc) => (
              <Badge
                key={svc._id}
                bg=""
                className={svc.category === 'VIP' ? 'badge-vip' : 'badge-saffron'}
              >
                {svc.category}: ₹{svc.price}
              </Badge>
            ))
          ) : (
            <Badge bg="" className="badge-maroon">
              Darshan Slots Updating
            </Badge>
          )}
        </div>

        <Button
          as={Link}
          to={`/temples/${temple._id}`}
          className="btn-saffron w-100 mt-auto"
        >
          View Darshan &amp; Book <i className="bi bi-arrow-right ms-1" />
        </Button>
      </Card.Body>
    </Card>
  );
};

export default TempleCard;
