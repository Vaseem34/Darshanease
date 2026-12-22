import React from 'react';
import { Button, Card, Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const NotFoundPage = () => {
  return (
    <Container className="py-5 text-center">
      <Card className="de-card p-5 mx-auto" style={{ maxWidth: 560 }}>
        <div className="display-1 fw-bold" style={{ color: '#e65100' }}>
          404
        </div>
        <h2 className="font-display fw-bold mb-2">Page Not Found</h2>
        <p className="text-muted mb-4">
          The page you are looking for might have been moved or does not exist.
        </p>
        <div className="d-flex justify-content-center gap-3">
          <Button as={Link} to="/" className="btn-saffron px-4">
            Go Home
          </Button>
          <Button as={Link} to="/temples" className="btn-outline-maroon px-4">
            Browse Temples
          </Button>
        </div>
      </Card>
    </Container>
  );
};

export default NotFoundPage;
