SET DEFINE OFF
WHENEVER SQLERROR EXIT SQL.SQLCODE ROLLBACK
DECLARE
 n NUMBER;
BEGIN
 SELECT COUNT(*) INTO n FROM schema_migrations WHERE migration_version='V014';
 IF n<>1 OR USER<>'PAWCARE_APP' OR SYS_CONTEXT('USERENV','CURRENT_SCHEMA')<>USER THEN RAISE_APPLICATION_ERROR(-20015,'Apply V014 first in PAWCARE_APP'); END IF;
 SELECT COUNT(*) INTO n FROM schema_migrations WHERE migration_version='V015';
 IF n<>0 THEN RAISE_APPLICATION_ERROR(-20015,'Already applied'); END IF;
END;
/
-- BEGIN V015 DDL (checksum scope starts after this line)
CREATE TABLE PC_HOURS (
 vet_id NUMBER(19) PRIMARY KEY REFERENCES users(user_id),
 opens NUMBER(2) NOT NULL CHECK(opens BETWEEN 0 AND 23),
 closes NUMBER(2) NOT NULL CHECK(closes BETWEEN 1 AND 24),
 days VARCHAR2(7) NOT NULL,
 CHECK (opens<closes)
);
CREATE TABLE PC_GOODS (
 id NUMBER(19) GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 seller NUMBER(19) NOT NULL REFERENCES users(user_id),
 buyer NUMBER(19) REFERENCES users(user_id),
 title VARCHAR2(160 CHAR) NOT NULL, category VARCHAR2(60 CHAR) NOT NULL,
 item_condition VARCHAR2(40 CHAR) NOT NULL, details VARCHAR2(800 CHAR) NOT NULL,
 price NUMBER(10) NOT NULL CHECK(price>0),
 state VARCHAR2(16) DEFAULT 'REVIEW' NOT NULL CHECK(state IN ('REVIEW','AVAILABLE','RESERVED','SOLD','REMOVED')),
 revision NUMBER DEFAULT 1 NOT NULL, rating NUMBER(1) CHECK(rating BETWEEN 1 AND 5),
 feedback VARCHAR2(500 CHAR)
);
CREATE INDEX pc_goods_idx ON pc_goods(state,seller,buyer);
CREATE TABLE PC_NOTES (
 id NUMBER(19) GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 topic VARCHAR2(20) NOT NULL, ref_id NUMBER(19) NOT NULL,
 sender NUMBER(19) NOT NULL REFERENCES users(user_id),
 recipient NUMBER(19) NOT NULL REFERENCES users(user_id),
 message VARCHAR2(700 CHAR) NOT NULL, sent_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL
);
CREATE INDEX pc_notes_in ON pc_notes(recipient,id);
CREATE INDEX pc_notes_out ON pc_notes(sender,id);
CREATE TABLE PC_RETURNS (
 order_id NUMBER(19) PRIMARY KEY REFERENCES orders(order_id), reason VARCHAR2(700 CHAR) NOT NULL,
 state VARCHAR2(16) DEFAULT 'REQUESTED' NOT NULL, updated_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL
);
CREATE TABLE PC_SANDBOX (
 ref VARCHAR2(30) PRIMARY KEY, kind VARCHAR2(12) NOT NULL, target NUMBER(19) NOT NULL,
 actor NUMBER(19) REFERENCES users(user_id), amount NUMBER(18) NOT NULL,
 state VARCHAR2(16) DEFAULT 'PENDING' NOT NULL, validation_id VARCHAR2(100) UNIQUE,
 created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL
);
CREATE UNIQUE INDEX pc_test_once ON pc_sandbox(kind,target,actor);
ALTER TABLE orders ADD (payment_choice VARCHAR2(10) DEFAULT 'UNPAID' NOT NULL CHECK(payment_choice IN ('UNPAID','COD')));
CREATE OR REPLACE TRIGGER pc_visit_alert
 AFTER INSERT OR UPDATE OF status,starts_at ON appointments FOR EACH ROW
BEGIN
 INSERT INTO notifications(user_id,kind,title,body_text) VALUES
 (:new.created_by_user_id,'VISIT','Appointment '||LOWER(:new.status),'Visit #'||:new.appointment_id||' · '||TO_CHAR(:new.starts_at AT TIME ZONE 'Asia/Dhaka','DD Mon YYYY HH24:MI')||' Dhaka');
 INSERT INTO notifications(user_id,kind,title,body_text) VALUES
 (:new.vet_user_id,'VISIT','Appointment '||LOWER(:new.status),'Visit #'||:new.appointment_id||' · '||TO_CHAR(:new.starts_at AT TIME ZONE 'Asia/Dhaka','DD Mon YYYY HH24:MI')||' Dhaka');
END;
/
CREATE TABLE PC_PHOTOS (
 topic VARCHAR2(8) NOT NULL CHECK(topic IN ('goods','lost')),
 target NUMBER(19) NOT NULL,
 file_id NUMBER(19) PRIMARY KEY REFERENCES file_assets(file_id)
);
CREATE INDEX pc_photo_idx ON pc_photos(topic,target);
ALTER TABLE lost_found_posts ADD public_summary VARCHAR2(700 BYTE);
CREATE OR REPLACE TRIGGER pc_message_alert
 AFTER INSERT ON pc_notes FOR EACH ROW
 WHEN (new.sender <> new.recipient)
BEGIN
 INSERT INTO notifications(user_id,kind,title,body_text) VALUES
 (:new.recipient,'MESSAGE','New private message','Open Private messages to read the reply about '||:new.topic||' #'||:new.ref_id);
END;
/
CREATE OR REPLACE TRIGGER pc_goods_alert
 AFTER UPDATE OF state ON pc_goods FOR EACH ROW
BEGIN
 INSERT INTO notifications(user_id,kind,title,body_text) VALUES
 (:new.seller,'MARKETPLACE','Listing '||LOWER(:new.state),'Check your marketplace activity for listing #'||:new.id);
 IF NVL(:new.buyer,:old.buyer) IS NOT NULL THEN
   INSERT INTO notifications(user_id,kind,title,body_text) VALUES
   (NVL(:new.buyer,:old.buyer),'MARKETPLACE','Listing '||LOWER(:new.state),'Check your marketplace activity for listing #'||:new.id);
 END IF;
END;
/
-- END V015 DDL (checksum scope ends before this line)
INSERT INTO schema_migrations(migration_version,description,provider,checksum_sha256,applied_at)
VALUES ('V015','V015_activity.sql','ORACLE','ac891dbc80ccc3cbd2f1837df4ba03aa4b52ca6fd384b808632fbb16d69ece2f',SYSTIMESTAMP);
COMMIT;
