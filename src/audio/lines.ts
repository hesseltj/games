// Everything the app says outside the question generators, in one place so the recording script
// (tools/export-vo-lines.ts) records exactly these lines. Recordings can't know a kid's name, so
// lines are written to work without it; the name is only added when using the device's voice.

export const PRAISE = [
  'Great job!', 'You got it!', 'Awesome!', 'Woo-hoo!', 'Super!', 'Way to go!', 'Nailed it!', 'Boom! That’s right!',
  'Amazing!', 'Fantastic!', 'Yes! High five!', 'You’re a star!', 'Brilliant!', 'Look at you go!', 'Wow, nice!',
];
export const PRAISE_NAMED = ['Awesome, {name}!', 'You did it, {name}!', 'Great thinking, {name}!', 'Nice one, {name}!', 'Way to go, {name}!'];
export const STREAK = ['{n} in a row! You’re on fire!', '{n} in a row! Unstoppable!', 'Whoa, {n} in a row!', '{n} in a row! Keep it going!'];
export const TRY_AGAIN = ['Oops! Try again!', 'So close! Try again!', 'Hmm, not quite. You can do it!', 'Almost! Give it another try!', 'Good try! Let’s try again!'];
export const HINT = 'Here’s a hint!';

/** Short excited lines that get the cheerful recording. */
export const CHEERS = [
  ...PRAISE, 'Perfect round!', 'Great work!', 'Perfect!', 'Level up!', 'Treasure!', 'Yum!', 'You found them all!', 'Perfect puzzle!',
  'You solved it!', 'Beep boop! Battery found!', 'You beat the robot!', 'Whoa!', 'Unstoppable!', 'You’re on fire!', 'Keep it going!',
  'Yay! It’s yours!', 'Your new room is ready!', 'Amazing!',
];

export const withName = (line: string, name?: string) => (name ? line.replace('{name}', name) : line.replace(/,? ?\{name\}/, ''));

export function rewardLines(o: {
  name?: string; perfect: boolean; earned: number; currency: string; level?: number; evolvedInto?: string; streakDays?: number;
}): string[] {
  const out = [o.perfect ? withName('Perfect round, {name}!', o.name) : withName('Great work, {name}!', o.name), `You earned ${o.earned} ${o.currency}!`];
  if (o.level) out.push(`Level up! You are now level ${o.level}!`);
  if (o.evolvedInto) out.push(`Whoa! Your buddy evolved into ${o.evolvedInto}!`);
  else if (o.streakDays && o.streakDays > 1) out.push(`${o.streakDays} days in a row!`);
  return out;
}

export const breakLine = (name?: string) => `${withName('Great playing today, {name}!', name)} Time for a break. Your games will be ready again tomorrow!`;

export function streakHubLine(current: number, playedToday: boolean) {
  if (current === 0) return 'Play today to start a streak!';
  return playedToday ? `${current} days in a row! Great job!` : `You have a ${current} day streak. Play today to keep it going!`;
}

export const newBadgesLine = (names: string[]) => (names.length === 1 ? `New badge: ${names[0]}!` : `You got ${names.length} new badges!`);
export const badgeLine = (b: { name: string; how: string; earned: boolean }) => (b.earned ? `${b.name}! ${b.how}.` : `To get this badge: ${b.how}.`);
export const buddyLine = (creature: string) => `${creature} is your buddy now!`;
export const giftLine = (say: string, itemName?: string) => (itemName ? `${say} You got ${itemName}!` : say);

/** Fixed lines spoken by screens and games. */
export const FIXED = [
  'Your new room is ready!', 'Yay! It’s yours!', 'Goal removed', 'Saving up for it!',
  'Hi! Let’s play and learn together! Great job!', 'Woo-hoo! You got it! 5 in a row! You’re on fire!',
  'Who could this be? Find it in the shop, or keep leveling up!',
  'You are X. Get three in a row to beat the robot!', 'A tie with the smartest robot! That counts as a win!',
  'It’s a tie! Try to get three in a row next time.', 'The robot got three in a row this time. You’ll get it next time!',
  'Find the matching pictures!', 'Flip two cards. Find all the pairs!',
  'Every row, every column, and every box needs one of each picture. Tap an empty square, then pick a picture.',
  'Every row and every column needs one of each picture. Tap an empty square, then pick a picture.',
  'Oops! That picture is already in this row, column, or box. Try another one!', 'Oops! That picture is already in this row, column. Try another one!',
  'Help the robot get to the battery! Tap a square next to the robot.', 'Plan the robot’s moves with the arrows, then press Go!',
  'Tap a square next to the robot to move it to the battery.', 'Use the arrows to plan the moves, then press Go.',
  'The robot can only move one square at a time.', 'Oops, that’s a wall!', 'Bonk! The robot hit a wall. Try a new plan!', 'Not quite there. Try again!',
  'Beep boop! Battery found!', 'Perfect puzzle!', 'You solved it!', 'You beat the robot!', 'Treasure!', 'Yum!', 'You found them all!',
  'You need more.', 'That’s too many.', 'What comes next?', 'What word comes next?', 'Which word comes first?', 'Listen carefully!', HINT,
];
