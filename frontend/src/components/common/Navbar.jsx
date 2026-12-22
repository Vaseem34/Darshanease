import React from 'react';
import { Badge, Button, Container, Nav, Navbar as BsNavbar } from 'react-bootstrap';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast('You have been logged out.', 'info', 'Signed Out');
    navigate('/');
  };

  const roleBadgeLabel =
    user?.role === 'admin'
      ? 'Administrator'
      : user?.role === 'organizer'
      ? 'Temple Organizer'
      : 'Devotee';

  return (
    <>
      {/* Top Pilgrim Helpline & Announcement Strip */}
      <div className="de-top-helpline py-1 px-3 small text-center">
        <Container className="d-flex flex-wrap justify-content-center justify-content-md-between align-items-center gap-2">
          <span>
            <i className="bi bi-stars text-warning me-1" />
            Instant QR Darshan E-Tickets &amp; Voice AI Assistant
          </span>
          <div className="d-flex flex-wrap align-items-center gap-3">
            <a href="tel:+919014760662" className="text-warning text-decoration-none fw-semibold">
              <i className="bi bi-telephone-fill me-1" /> Helpline: 9014760662
            </a>
            <a
              href="mailto:vaseemmohammad2104@gmail.com"
              className="text-light text-decoration-none d-none d-sm-inline"
            >
              <i className="bi bi-envelope-fill me-1 text-warning" />
              vaseemmohammad2104@gmail.com
            </a>
          </div>
        </Container>
      </div>

      <BsNavbar expand="lg" variant="dark" sticky="top" className="de-navbar py-2">
        <Container>
          <BsNavbar.Brand as={Link} to="/" className="d-flex align-items-center gap-2">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-circle de-brand-orb"
              style={{ width: 34, height: 34, backgroundColor: '#f57c00', color: '#fff' }}
            >
              <i className="bi bi-brightness-high-fill" />
            </span>
            <span>DarshanEase</span>
          </BsNavbar.Brand>

          <BsNavbar.Toggle aria-controls="darshanease-navbar" />
          <BsNavbar.Collapse id="darshanease-navbar">
            <Nav className="me-auto gap-1 mt-2 mt-lg-0">
              <Nav.Link as={NavLink} to="/" end>
                <i className="bi bi-house-door me-1" /> Home
              </Nav.Link>
              <Nav.Link as={NavLink} to="/temples">
                <i className="bi bi-building me-1" /> Temples
              </Nav.Link>
              <Nav.Link as={NavLink} to="/live-chat">
                <i className="bi bi-broadcast me-1 text-warning" /> Live Chat
              </Nav.Link>

              {isAuthenticated && user?.role === 'devotee' && (
                <Nav.Link as={NavLink} to="/my-bookings">
                  <i className="bi bi-ticket-perforated me-1" /> My Bookings
                </Nav.Link>
              )}

              {isAuthenticated && user?.role === 'organizer' && (
                <Nav.Link as={NavLink} to="/organizer/dashboard">
                  <i className="bi bi-speedometer2 me-1" /> Organizer Dashboard
                </Nav.Link>
              )}

              {isAuthenticated && user?.role === 'admin' && (
                <Nav.Link as={NavLink} to="/admin/dashboard">
                  <i className="bi bi-shield-lock me-1" /> Admin Dashboard
                </Nav.Link>
              )}
            </Nav>

            <Nav className="align-items-lg-center gap-2 mt-2 mt-lg-0">
              {!isAuthenticated ? (
                <>
                  <Nav.Link as={NavLink} to="/login">
                    Login
                  </Nav.Link>
                  <Button as={Link} to="/register" className="btn-saffron btn-sm px-3 py-2">
                    Register
                  </Button>
                </>
              ) : (
                <div className="d-flex flex-column flex-lg-row align-items-lg-center gap-2">
                  <div className="text-light small d-flex align-items-center gap-2">
                    <i className="bi bi-person-circle fs-5 text-warning" />
                    <span>{user.name}</span>
                    <Badge bg="warning" text="dark" className="text-uppercase">
                      {roleBadgeLabel}
                    </Badge>
                  </div>
                  <Button
                    variant="outline-light"
                    size="sm"
                    onClick={handleLogout}
                    className="px-3"
                  >
                    <i className="bi bi-box-arrow-right me-1" /> Logout
                  </Button>
                </div>
              )}
            </Nav>
          </BsNavbar.Collapse>
        </Container>
      </BsNavbar>
    </>
  );
};

export default Navbar;
