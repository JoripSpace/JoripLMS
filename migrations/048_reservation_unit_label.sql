-- 예약 수량의 단위(명·팀·개·실 등). 상품마다 정하고, 예약에는 접수 당시 단위를 함께 남긴다.
ALTER TABLE reservation_programs ADD COLUMN unit_label TEXT NOT NULL DEFAULT '명';
ALTER TABLE reservations ADD COLUMN unit_label TEXT NOT NULL DEFAULT '명';
