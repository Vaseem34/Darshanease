import React from 'react';
import { Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="de-footer py-4 mt-auto">
      <Container>
        <Row className="align-items-start gy-4">
          <Col lg={5} md={6}>
            <div className="d-flex align-items-center gap-2 mb-2">
              <i className="bi bi-brightness-high-fill text-warning" />
              <span className="font-display fw-bold fs-5 text-light">DarshanEase</span>
            </div>
            <p className="small mb-0 opacity-75" style={{ lineHeight: 1.6 }}>
              Hassle-Free Temple Darshan Booking System — Seamless sacred visits for devotees,
              AI-assisted planning, and unified management for temple trusts.
            </p>
          </Col>

          <Col lg={4} md={6}>
            <div className="fw-bold small text-warning text-uppercase mb-2">
              24/7 Pilgrim Helpline &amp; Support
            </div>
            <div className="small mb-1">
              <i className="bi bi-telephone-fill text-warning me-2" />
              <a href="tel:+919014760662" className="text-light text-decoration-none fw-semibold">
                +91 9014760662
              </a>
            </div>
            <div className="small">
              <i className="bi bi-envelope-fill text-warning me-2" />
              <a
                href="mailto:vaseemmohammad2104@gmail.com"
                className="text-light text-decoration-none"
              >
                vaseemmohammad2104@gmail.com
              </a>
            </div>
          </Col>

          <Col lg={3} className="text-lg-end">
            <div className="d-flex justify-content-lg-end gap-3 small mb-2">
              <Link to="/" className="text-warning text-decoration-none">
                Home
              </Link>
              <Link to="/temples" className="text-warning text-decoration-none">
                Browse Temples
              </Link>
              <Link to="/login" className="text-warning text-decoration-none">
                Sign In
              </Link>
            </div>
            <div className="small opacity-75">
              &copy; {new Date().getFullYear()} DarshanEase Platform. All rights reserved.
            </div>
          </Col>
        </Row>
      </Container>
    </footer>
  );
};

export default Footer;
