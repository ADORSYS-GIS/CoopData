-- Migration 71: separate postal and physical addresses, and name the sector of a
-- cooperative registered under "Other".
--
-- address stays the physical address; postal_address is added next to it.
-- sector_other: the sector typed by the Regional Officer when sector = 'other'.

ALTER TABLE cooperatives
    ADD COLUMN IF NOT EXISTS postal_address VARCHAR(500),
    ADD COLUMN IF NOT EXISTS sector_other   VARCHAR(100);
