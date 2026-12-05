import { describe, expect, it } from 'vitest';
import { numberWords, piecesFor, sentences } from './phrases';

const keys = (t: string) => piecesFor(t).map((p) => p.key);

describe('phrases', () => {
  it('number words', () => {
    expect(numberWords(0)).toBe('zero');
    expect(numberWords(47)).toBe('forty-seven');
    expect(numberWords(305)).toBe('three hundred five');
    expect(numberWords(1087)).toBe('one thousand eighty-seven');
  });
  it('splits sentences', () => {
    expect(sentences('Great job! What is 7 plus 5?')).toEqual(['Great job!', 'What is 7 plus 5?']);
    expect(sentences('The Lost Kite. Maya flew... What color?')).toEqual(['The Lost Kite.', 'Maya flew.', 'What color?']);
    // A closing quote stays with its sentence.
    expect(sentences('She said, “Roots grow first.” He kept going.')).toEqual(['She said, "Roots grow first."', 'He kept going.']);
  });
  it('stitches math questions from phrases and numbers', () => {
    expect(keys('What is 47 plus 25?')).toEqual(['s|What is', 'n|47|', 's|plus', 'n|25|?']);
    expect(keys('Hop to 7!')).toEqual(['s|Hop to', 'n|7|.']);
    expect(keys('Count by 5s. What comes next?')).toEqual(['s|Count by fives.', 's|What comes next?']);
  });
  it('reads money, time, fractions and decimals', () => {
    expect(keys('A cake costs $3.25. You pay $5.00.')).toEqual(['s|A cake costs', 'n|3|', 's|dollars and', 'n|25|', 's|cents.', 's|You pay', 'n|5|', 's|dollars.']);
    expect(keys('In at 3:05.')).toEqual(['s|In at', 'n|3|', 's|oh', 'n|5|.']);
    expect(keys('What is 3/4 plus 1/4?')).toEqual(['s|What is', 'n|3|', 's|fourths plus', 'n|1|', 's|fourth?']);
    expect(keys('Hop to 2 1/2!')).toEqual(['s|Hop to', 'n|2|', 's|and', 'n|1|', 's|half!']);
    expect(keys('What is 2.5 plus 1.75?')).toEqual(['s|What is', 'n|2|', 's|point', 'n|5|', 's|plus', 'n|1|', 's|point', 'n|7|', 'n|5|?']);
    expect(keys('Count by 10s. 10, 20, 30, what comes next?')).toEqual(['s|Count by tens.', 'n|10|', 'n|20|', 'n|30|', 's|what comes next?']);
  });
  it('reads years', () => {
    expect(keys('In 1903, it flew.')).toEqual(['s|In', 'n|19|', 's|oh', 'n|3|', 's|it flew.']);
    expect(keys('It was signed in 1776.')).toEqual(['s|It was signed in', 'n|17|', 'n|76|.']);
    expect(keys('By 1900 it was big.')).toEqual(['s|By', 'n|19|', 's|hundred it was big.']);
  });
  it('keeps plain sentences whole', () => {
    expect(keys('Find the one that is the same color as this!')).toEqual(['s|Find the one that is the same color as this!']);
    expect(keys('Start at the tent. Go 2 steps north, then 1 step east.')).toEqual(['s|Start at the tent.', 's|Go', 'n|2|', 's|steps north, then', 'n|1|', 's|step east.']);
  });
});
