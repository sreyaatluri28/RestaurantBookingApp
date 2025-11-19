import React from 'react';
import styles from './RejectionModal.module.css';

const RejectionModal = ({ 
  isOpen, 
  onClose, 
  restaurantName, 
  onConfirm, 
  error 
}) => {
  const [rejectionNote, setRejectionNote] = React.useState('');

  const handleConfirm = () => {
    onConfirm(rejectionNote);
  };

  const handleClose = () => {
    setRejectionNote('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modal}>
        <h2>Reject Restaurant</h2>
        <p>Please provide a reason for rejecting {restaurantName}</p>
        {error && <div className={styles.error}>{error}</div>}
        <textarea
          value={rejectionNote}
          onChange={(e) => setRejectionNote(e.target.value)}
          placeholder="Enter rejection reason..."
          className={styles.rejectionTextarea}
          rows={4}
        />
        <div className={styles.modalActions}>
          <button
            onClick={handleClose}
            className={styles.cancelButton}
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className={styles.rejectButton}
          >
            Confirm Rejection
          </button>
        </div>
      </div>
    </div>
  );
};

export default RejectionModal; 