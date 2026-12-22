import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap';
import { darshanService } from '../../services/darshanService';
import { aiService } from '../../services/aiService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const DarshanManagerModal = ({ show, onHide, temple, onUpdated }) => {
  const { showToast } = useToast();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingService, setEditingService] = useState(null);

  const [category, setCategory] = useState('Normal');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [aiSuggesting, setAiSuggesting] = useState(false);

  const resetForm = useCallback(() => {
    setEditingService(null);
    setCategory('Normal');
    setPrice('');
    setDescription('');
    setIsActive(true);
    setError('');
  }, []);

  const loadServices = useCallback(async () => {
    if (!temple?._id) return;
    setLoading(true);
    try {
      const data = await darshanService.getByTemple(temple._id, true);
      setServices(data.services || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [temple]);

  useEffect(() => {
    if (show && temple) {
      resetForm();
      loadServices();
    }
  }, [show, temple, loadServices, resetForm]);

  const handleEditClick = (svc) => {
    setEditingService(svc);
    setCategory(svc.category);
    setPrice(String(svc.price));
    setDescription(svc.description);
    setIsActive(svc.isActive);
    setError('');
  };

  const handleAiSuggestDescription = async () => {
    setAiSuggesting(true);
    try {
      const data = await aiService.generateTempleContent({
        type: 'darshan_description',
        templeName: temple?.name,
        category,
        price: price || 100,
      });
      setDescription(data.content);
      showToast('AI description suggested!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setAiSuggesting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parsedPrice = Number(price);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0 || price === '') {
      setError('Please enter a valid non-negative ticket price.');
      return;
    }
    if (!description.trim() || description.trim().length < 5) {
      setError('Please provide a description of at least 5 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingService) {
        await darshanService.updateService(editingService._id, {
          category,
          price: parsedPrice,
          description: description.trim(),
          isActive,
        });
        showToast(`${category} darshan updated successfully.`, 'success');
      } else {
        await darshanService.createService({
          temple: temple._id,
          category,
          price: parsedPrice,
          description: description.trim(),
          isActive,
        });
        showToast(`${category} darshan service created!`, 'success');
      }
      resetForm();
      await loadServices();
      onUpdated();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton className="bg-light">
        <Modal.Title className="font-display fw-bold text-dark">
          Darshan Services — {temple?.name}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-4">
        {error && <Alert variant="danger">{error}</Alert>}

        <h6 className="fw-bold mb-2">Configured Darshan Categories</h6>
        {loading ? (
          <div className="text-center py-3">
            <Spinner size="sm" /> Loading services...
          </div>
        ) : services.length === 0 ? (
          <Alert variant="warning" className="small">
            No darshan services added yet. Create Normal or VIP darshan options below.
          </Alert>
        ) : (
          <Table responsive bordered hover size="sm" className="de-table mb-4 align-middle">
            <thead>
              <tr>
                <th>Category</th>
                <th>Price (₹)</th>
                <th>Description</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {services.map((svc) => (
                <tr key={svc._id}>
                  <td>
                    <Badge bg="" className={svc.category === 'VIP' ? 'badge-vip' : 'badge-saffron'}>
                      {svc.category}
                    </Badge>
                  </td>
                  <td className="fw-semibold">₹{svc.price}</td>
                  <td className="small">{svc.description}</td>
                  <td>
                    <Badge bg={svc.isActive ? 'success' : 'secondary'}>
                      {svc.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td>
                    <Button
                      size="sm"
                      variant="outline-primary"
                      onClick={() => handleEditClick(svc)}
                    >
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}

        <div className="de-summary-box p-3">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="fw-bold mb-0">
              {editingService ? `Edit ${editingService.category} Darshan` : 'Add Darshan Category'}
            </h6>
            {editingService && (
              <Button size="sm" variant="link" onClick={resetForm}>
                Cancel Edit
              </Button>
            )}
          </div>

          <Form onSubmit={handleSubmit}>
            <Row className="g-3">
              <Col md={4}>
                <Form.Group controlId="darshanCategory">
                  <Form.Label className="small fw-semibold">Category</Form.Label>
                  <Form.Select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    disabled={Boolean(editingService)}
                  >
                    <option value="Normal">Normal</option>
                    <option value="VIP">VIP</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group controlId="darshanPrice">
                  <Form.Label className="small fw-semibold">Ticket Price (₹)</Form.Label>
                  <Form.Control
                    type="number"
                    min="0"
                    step="1"
                    placeholder="e.g. 100"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </Form.Group>
              </Col>
              <Col md={4} className="d-flex align-items-end">
                <Form.Check
                  type="switch"
                  id="darshanActive"
                  label="Service Active"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="mb-2 fw-medium"
                />
              </Col>
              <Col xs={12}>
                <Form.Group controlId="darshanDescription">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <Form.Label className="small fw-semibold mb-0">
                      Description &amp; Inclusions
                    </Form.Label>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-warning"
                      className="text-dark fw-semibold py-0 px-2"
                      onClick={handleAiSuggestDescription}
                      disabled={aiSuggesting || submitting}
                    >
                      {aiSuggesting ? (
                        <>
                          <Spinner size="sm" className="me-1" /> Suggesting...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-stars me-1 text-warning" /> AI Suggest
                        </>
                      )}
                    </Button>
                  </div>
                  <Form.Control
                    type="text"
                    placeholder="e.g. Priority queue entry with prasad distribution"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </Form.Group>
              </Col>
              <Col xs={12} className="text-end">
                <Button type="submit" className="btn-saffron px-4" disabled={submitting}>
                  {submitting
                    ? 'Saving...'
                    : editingService
                    ? 'Save Changes'
                    : 'Add Darshan Service'}
                </Button>
              </Col>
            </Row>
          </Form>
        </div>
      </Modal.Body>
    </Modal>
  );
};

export default DarshanManagerModal;
