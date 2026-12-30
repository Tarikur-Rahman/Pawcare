// Generate the optional development schema seed from the same data shipped with both clients.
import {readFileSync,writeFileSync} from 'node:fs';
const rows=JSON.parse(readFileSync(new URL('../frontend/lib/pawcare/examples.json',import.meta.url),'utf8'));
const quote=x=>typeof x==='number'?x:"'"+x.replaceAll("'","''")+"'";
const inserts=rows.map(({photo,category,title,description,detail,price})=>
 'INSERT INTO PAWCARE_DEMO_CARDS (photo,category,title,description,detail,price_bdt) SELECT '+
 [photo,category,title,description,detail,price].map(quote).join(',')+
 ' FROM dual WHERE NOT EXISTS (SELECT 1 FROM PAWCARE_DEMO_CARDS WHERE photo='+photo+');');
writeFileSync(new URL('../database/oracle/seeds/003_showcase_dev_only.sql',import.meta.url),[
 '-- Development schema only. Run with SQL*Plus. Isolated from real catalog and account records.',
 'WHENEVER SQLERROR EXIT FAILURE ROLLBACK','SET DEFINE OFF','BEGIN',
 " EXECUTE IMMEDIATE 'CREATE TABLE PAWCARE_DEMO_CARDS (photo NUMBER PRIMARY KEY, category VARCHAR2(64), title VARCHAR2(160), description VARCHAR2(800), detail VARCHAR2(400), price_bdt NUMBER(10))';",
 'EXCEPTION WHEN OTHERS THEN IF SQLCODE != -955 THEN RAISE; END IF;', 'END;', '/', ...inserts,'COMMIT;', 'SET DEFINE ON',''
].join('\n'));
