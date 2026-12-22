import React, { useEffect, useState } from 'react';
import { Alert, Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap';
import { templeService } from '../../services/templeService';
import { aiService } from '../../services/aiService';
import { extractErrorMessage, getImageUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

const TempleFormModal = ({ show, onHide, temple, onSaved }) => {
  const isEditing = Boolean(temple);
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    location: '',
    timings: '',
    description: '',
  });
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [aiDrafting, setAiDrafting] = useState(false);

  useEffect(() => {
    if (show) {
      if (temple) {
        setFormData({
          name: temple.name || '',
          location: temple.location || '',
          timings: temple.timings || '',
          description: temple.description || '',
        });
        setExistingImages(temple.images || []);
      } else {
        setFormData({ name: '', location: '', timings: '', description: '' });
        setExistingImages([]);
      }
      setNewFiles([]);
      setErrors({});
      setServerError('');
    }
  }, [show, temple]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 5) {
      setErrors((prev) => ({ ...prev, images: 'Maximum 5 images can be uploaded at once.' }));
      return;
    }

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setErrors((prev) => ({
          ...prev,
          images: `"${file.name}" is unsupported. Only JPG, PNG, and WEBP images are allowed.`,
        }));
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setErrors((prev) => ({
          ...prev,
          images: `"${file.name}" exceeds the 5MB file size limit.`,
        }));
        return;
      }
    }

    setErrors((prev) => ({ ...prev, images: '' }));
    setNewFiles(files);
  };

  const handleRemoveExistingImage = (imgPath) => {
    setExistingImages((prev) => prev.filter((img) => img !== imgPath));
  };

  const handleAiDraftDescription = async () => {
    if (!formData.name.trim() || !formData.location.trim()) {
      showToast('Enter Temple Name and Location first to generate an AI draft.', 'warning');
      return;
    }
    setAiDrafting(true);
    try {
      const data = await aiService.generateTempleContent({
        type: 'temple_description',
        name: formData.name.trim(),
        location: formData.location.trim(),
        timings: formData.timings.trim(),
      });
      setFormData((prev) => ({ ...prev, description: data.content }));
      setErrors((prev) => ({ ...prev, description: '' }));
      showToast('AI temple description drafted!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setAiDrafting(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim() || formData.name.trim().length < 3) {
      newErrors.name = 'Temple name must be at least 3 characters.';
    }
    if (!formData.location.trim() || formData.location.trim().length < 2) {
      newErrors.location = 'Location is required.';
    }
    if (!formData.timings.trim() || formData.timings.trim().length < 3) {
      newErrors.timings = 'Operating timings are required (e.g., 05:00 AM - 09:00 PM).';
    }
    if (!formData.description.trim() || formData.description.trim().length < 10) {
      newErrors.description = 'Description must be at least 10 characters.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateForm()) return;

    const payload = new FormData();
    payload.append('name', formData.name.trim());
    payload.append('location', formData.location.trim());
    payload.append('timings', formData.timings.trim());
    payload.append('description', formData.description.trim());

    if (isEditing) {
      payload.append('existingImages', JSON.stringify(existingImages));
    }

    for (const file of newFiles) {
      payload.append('images', file);
    }

    setSubmitting(true);
    try {
      if (isEditing) {
        await templeService.updateTemple(temple._id, payload);
        showToast('Temple profile updated successfully.', 'success');
      } else {
        await templeService.createTemple(payload);
        showToast('Temple created successfully!', 'success');
      }
      onSaved();
      onHide();
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton className="bg-light">
        <Modal.Title className="font-display fw-bold text-dark">
          <i className="bi bi-bank2 me-2 text-warning" />
          {isEditing ? 'Update Temple Profile' : 'Add New Temple'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit} noValidate>
        <Modal.Body className="p-4">
          {serverError && <Alert variant="danger">{serverError}</Alert>}

          <Row className="g-3">
            <Col md={6}>
              <Form.Group controlId="templeName">
                <Form.Label className="fw-semibold">Temple Name *</Form.Label>
                <Form.Control
                  type="text"
                  name="name"
                  placeholder="e.g. Sri Kashi Vishwanath Temple"
                  value={formData.name}
                  onChange={handleChange}
                  isInvalid={Boolean(errors.name)}
                />
                <Form.Control.Feedback type="invalid">{errors.name}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group controlId="templeLocation">
                <Form.Label className="fw-semibold">Location *</Form.Label>
                <Form.Control
                  type="text"
                  name="location"
                  placeholder="e.g. Varanasi, Uttar Pradesh"
                  value={formData.location}
                  onChange={handleChange}
                  isInvalid={Boolean(errors.location)}
                />
                <Form.Control.Feedback type="invalid">{errors.location}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            <Col xs={12}>
              <Form.Group controlId="templeTimings">
                <Form.Label className="fw-semibold">Operating Timings *</Form.Label>
                <Form.Control
                  type="text"
                  name="timings"
                  placeholder="e.g. 04:00 AM - 11:00 PM (Daily)"
                  value={formData.timings}
                  onChange={handleChange}
                  isInvalid={Boolean(errors.timings)}
                />
                <Form.Control.Feedback type="invalid">{errors.timings}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            <Col xs={12}>
              <Form.Group controlId="templeDescription">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <Form.Label className="fw-semibold mb-0">Temple Description *</Form.Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-warning"
                    className="text-dark fw-semibold py-0 px-2"
                    onClick={handleAiDraftDescription}
                    disabled={aiDrafting || submitting}
                  >
                    {aiDrafting ? (
                      <>
                        <Spinner size="sm" className="me-1" /> Drafting...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-stars me-1 text-warning" /> AI Draft Description
                      </>
                    )}
                  </Button>
                </div>
                <Form.Control
                  as="textarea"
                  rows={4}
                  name="description"
                  placeholder="Share heritage, deity details, dress code, and darshan guidance..."
                  value={formData.description}
                  onChange={handleChange}
                  isInvalid={Boolean(errors.description)}
                />
                <Form.Control.Feedback type="invalid">{errors.description}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            {isEditing && existingImages.length > 0 && (
              <Col xs={12}>
                <Form.Label className="fw-semibold d-block">Current Temple Images</Form.Label>
                <div className="d-flex flex-wrap gap-2">
                  {existingImages.map((imgPath) => (
                    <div key={imgPath} className="position-relative border rounded overflow-hidden">
                      <img
                        src={getImageUrl(imgPath)}
                        alt="Temple"
                        style={{ width: 96, height: 68, objectFit: 'cover' }}
                      />
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleRemoveExistingImage(imgPath)}
                        title="Remove image"
                        className="position-absolute top-0 end-0 py-0 px-1"
                        style={{ fontSize: '0.7rem' }}
                      >
                        <i className="bi bi-x-lg" />
                      </Button>
                    </div>
                  ))}
                </div>
              </Col>
            )}

            <Col xs={12}>
              <Form.Group controlId="templeImages">
                <Form.Label className="fw-semibold">
                  {isEditing ? 'Upload Additional Images' : 'Temple Images'} (JPG, PNG, WEBP — max 5MB each)
                </Form.Label>
                <Form.Control
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  multiple
                  onChange={handleFileChange}
                  isInvalid={Boolean(errors.images)}
                />
                <Form.Control.Feedback type="invalid">{errors.images}</Form.Control.Feedback>
                {newFiles.length > 0 && (
                  <div className="small text-success mt-1">
                    {newFiles.length} image(s) selected: {newFiles.map((f) => f.name).join(', ')}
                  </div>
                )}
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" className="btn-saffron px-4" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner size="sm" className="me-2" /> Saving...
              </>
            ) : isEditing ? (
              'Update Temple'
            ) : (
              'Create Temple'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default TempleFormModal;
