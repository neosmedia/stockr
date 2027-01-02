import {describe,it,expect} from 'vitest';
import {weekStart,seasonStart,challengeWeek,seasonAt,reviewYear,fmtNYD} from '../../src/components/challenge.jsx';

const iso=ms=>new Date(ms).toISOString();

describe('weeks run Friday 00:00 UTC to Thursday 23:59 UTC',()=>{
  it('week 1 opens Friday Jan 1, 2027 at 00:00 UTC',()=>{expect(iso(weekStart(0))).toBe('2027-01-01T00:00:00.000Z');expect(new Date(weekStart(0)).getUTCDay()).toBe(5)});
  it('every week starts on a Friday, 7 days apart, with no daylight saving drift',()=>{for(let k=0;k<60;k++){expect(new Date(weekStart(k)).getUTCDay()).toBe(5);expect(weekStart(k+1)-weekStart(k)).toBe(7*864e5)}});
  it('the last millisecond of a week still belongs to that week',()=>{expect(challengeWeek(weekStart(1)-1).n).toBe(1);expect(challengeWeek(weekStart(1)).n).toBe(2)});
  it('before Jan 1, 2027 the challenge is not live',()=>{expect(challengeWeek(Date.UTC(2026,11,31,23,59)).live).toBe(false)});
});

describe('seasons are calendar quarters in UTC',()=>{
  it('Season 1 is Q1 2027 and Season 5 is Q1 2028',()=>{expect(iso(seasonStart(1))).toBe('2027-01-01T00:00:00.000Z');expect(iso(seasonStart(2))).toBe('2027-04-01T00:00:00.000Z');expect(iso(seasonStart(5))).toBe('2028-01-01T00:00:00.000Z')});
  it('switches season at 00:00 UTC on the first of the quarter',()=>{expect(seasonAt(seasonStart(2)-1).n).toBe(1);expect(seasonAt(seasonStart(2)).n).toBe(2)});
  it('formats the last day of a season in UTC',()=>{expect(fmtNYD(seasonStart(2)-1)).toBe('Mar 31, 2027')});
});

describe('year in review',()=>{
  it('shows for the year that just ended during the first week of January',()=>{expect(reviewYear(Date.UTC(2028,0,3))).toBe(2027);expect(reviewYear(Date.UTC(2028,0,20))).toBe(0)});
});
