import {describe,it,expect} from 'vitest';
import {services,slotEnd,localInput,matches} from '@/lib/pawcare/design';
import {samples,featured,links} from '@/lib/pawcare/catalog';
import {readFileSync} from 'node:fs';

describe('shared PawCare experience',()=>{
 it('keeps sample photos unique and searchable without live IDs',()=>{
  expect(new Set(featured.map(x=>x.photo)).size).toBe(16);
  expect(featured.every(x=>!('id' in x)&&x.photo>=0&&x.photo<16)).toBe(true);
  expect(samples(featured,'Store','')).toHaveLength(8);
  expect(samples(featured,'Store','Millet')[0].price).toBe(320);
  expect(samples(featured,'Veterinarians','feline')).toHaveLength(1);
  expect(samples(featured,'Adoption','Gulshan')).toHaveLength(0);
 });
 it('finds multiple terms in separate public listing fields',()=>{
  expect(matches({species:'DOG',generalArea:'Uttara'},'  UTTARA dog')).toBe(true);
  expect(matches({species:'DOG',generalArea:'Uttara'},'dog gulshan')).toBe(false);
 });
 it('uses the same half-hour window across midnight on both clients',()=>{
  expect(slotEnd('2030-01-01T23:45:00Z')).toBe('2030-01-02T00:15:00.000Z');
  expect(new Date(localInput('2030-01-01T10:00:00Z')).toISOString()).toBe('2030-01-01T10:00:00.000Z');
 });
 it('has five services and no empty contact URLs',()=>{
  expect(new Set(services.map(item=>item.route)).size).toBe(5);
  expect(links.every(([,url])=>['https:','mailto:'].includes(new URL(url).protocol))).toBe(true);
 });
 it('keeps the generated seed idempotent and isolated from user tables',()=>{
  const sql=readFileSync('../database/oracle/seeds/003_showcase_dev_only.sql','utf8');
  expect(sql.match(/WHERE NOT EXISTS/g)).toHaveLength(featured.length);
  expect(sql).not.toMatch(/\b(UPDATE|DELETE|DROP|USERS|ORDERS|PETS|APPOINTMENTS)\b/);
  for(const row of featured)expect(sql).toContain(row.title);
 });
});
