-- Development schema only. Run with SQL*Plus. Isolated from real catalog and account records.
WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET DEFINE OFF
BEGIN
 EXECUTE IMMEDIATE 'CREATE TABLE PAWCARE_DEMO_CARDS (photo NUMBER PRIMARY KEY, category VARCHAR2(64), title VARCHAR2(160), description VARCHAR2(800), detail VARCHAR2(400), price_bdt NUMBER(10))';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -955 THEN RAISE; END IF;
END;
/
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 0,'Adoption','Milo','Ginger domestic shorthair · 2 years · Male · Dhanmondi','Healthy, vaccinated and neutered. Loves sunny windows and quiet homes.',0 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=0);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 1,'Adoption','Maple','Golden retriever · 3 years · Female · Uttara','Vaccinated and healthy. Enjoys long walks and needs daily exercise.',0 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=1);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 2,'Marketplace','Pip','Budgerigar · Male · Banani','Hand-raised, 6 months old. Available for welfare-checked inquiries.',1800 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=2);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 3,'Marketplace','Snow','Persian cat · Female · Mirpur','One year old. Needs regular brushing. Available for inquiries.',12000 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=3);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 4,'Lost & found','Lost · Kaju','Brown puppy · Lalmatia · 18 December 2026','White chest, blue collar. Last seen near the park.',0 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=4);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 5,'Lost & found','Found · Grey tabby','Cat · Gulshan · 20 December 2026','Striped tail, green eyes and a white chin.',0 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=5);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 6,'Veterinarians','Dr Nila Rahman','DVM · Feline medicine · Dhaka','Sun–Thu, 9 am–1 pm · 30 minute consultations',850 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=6);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 7,'Veterinarians','Dr Arif Hasan','DVM, MS · Canine care · Dhaka','Sat–Wed, 1 pm–5 pm · 30 minute consultations',1000 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=7);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 8,'Store','Salmon cat kibble','Whisker Bay · Cat food · 1 kg','Adult dry food in a resealable pouch. 24 in stock.',890 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=8);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 9,'Store','Chicken & rice','Trail Bowl · Dog food · 2 kg','Dry adult dog food. 12 in stock.',1490 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=9);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 10,'Store','Millet seed mix','Wing & Leaf · Bird food · 500 g','Mixed seeds for small birds. 16 in stock.',320 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=10);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 11,'Store','Mini biscuits','Trail Bowl · Treats · 150 g','Crunchy dog training rewards. 18 in stock.',270 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=11);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 12,'Store','Cotton tug rope','Playtime · Toys','Braided cotton with knotted ends. 11 in stock.',390 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=12);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 13,'Store','Soft grip brush','Coat Club · Grooming','Curved handle and stainless pins. 8 in stock.',620 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=13);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 14,'Store','Unscented paw balm','Soft Steps · Healthcare · 40 g','Protective wax for paw pads. 14 in stock.',490 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=14);
INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT 15,'Store','Cloud bed','Nap Nest · Beds & accessories · 55 cm','Washable plush cushion with a raised edge. 5 in stock.',2190 FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo=15);
COMMIT;
SET DEFINE ON
