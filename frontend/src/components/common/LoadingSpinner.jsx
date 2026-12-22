import React from 'react';

const LoadingSpinner = ({ message = 'Loading sacred details...' }) => {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 my-4 de-fade-up">
      <div className="de-orbital-loader mb-3" role="status" aria-label={message}>
        <div className="de-orbital-ring outer" />
        <div className="de-orbital-ring inner" />
        <div className="de-orbital-dot">
          <i className="bi bi-brightness-high-fill" />
        </div>
      </div>
      <p className="mt-1 text-muted fw-semibold mb-0 de-pulse-text">{message}</p>
    </div>
  );
};

export default LoadingSpinner;
