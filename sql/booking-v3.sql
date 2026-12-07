-- Staging only; apply after booking-v2.sql. Historical tickets remain LEGACY.
ALTER TABLE ticket ADD COLUMN booking_status ENUM('LEGACY','HOLD','PAID','EXPIRED','CANCELLED') NOT NULL DEFAULT 'LEGACY', ADD COLUMN expires_at DATETIME NULL, ADD KEY idx_booking_expiry(booking_status,expires_at);
CREATE TABLE mock_payment (
 ticket_no INT NOT NULL PRIMARY KEY,
 amount INT NOT NULL,
 paid_at DATETIME NOT NULL,
 FOREIGN KEY(ticket_no) REFERENCES ticket(ticket_no)
) ENGINE=InnoDB;
