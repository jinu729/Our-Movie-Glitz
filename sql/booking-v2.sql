-- Apply only to a backed-up staging database after reconciliation of historical tickets.
-- Existing screen/seat/ticket tables must use InnoDB. Do not apply automatically to production.
-- Check duplicate screen slots and seat names before adding uniqueness.
SELECT sc_movie_no,sc_cinema_no,screen_date,screen_starttime,COUNT(*) FROM screen GROUP BY sc_movie_no,sc_cinema_no,screen_date,screen_starttime HAVING COUNT(*)>1;
SELECT seat_screen_no,seat_name,COUNT(*) FROM seat GROUP BY seat_screen_no,seat_name HAVING COUNT(*)>1;
ALTER TABLE screen ADD UNIQUE KEY uq_screen_slot(sc_movie_no,sc_cinema_no,screen_date,screen_starttime);
ALTER TABLE seat ADD UNIQUE KEY uq_screen_seat(seat_screen_no,seat_name);
CREATE TABLE booking_seat (
 seat_no INT NOT NULL PRIMARY KEY,
 ticket_no INT NOT NULL,
 screen_no INT NOT NULL,
 KEY idx_booking_ticket(ticket_no),
 CONSTRAINT fk_booking_seat FOREIGN KEY(seat_no) REFERENCES seat(seat_no),
 CONSTRAINT fk_booking_ticket FOREIGN KEY(ticket_no) REFERENCES ticket(ticket_no),
 CONSTRAINT fk_booking_screen FOREIGN KEY(screen_no) REFERENCES screen(screen_no)
) ENGINE=InnoDB;
-- Legacy deletion trigger restores seats across screenings. Disable only after staging review.
-- DROP TRIGGER IF EXISTS after_ticket_delete;
-- Legacy screen cleanup/deletion must also be reviewed before enabling this feature in production.
