/**
 * Validates a crossword grid against New York Times guidelines.
 * @param {Array} grid - The crossword grid objects
 * @param {Object} gridSize - { width, height }
 * @param {Array} acrossClues - The generated across clues
 * @param {Array} downClues - The generated down clues
 * @returns {Array} - Array of validation results { name, passed, message }
 */
export const validateGrid = (grid, gridSize, acrossClues, downClues) => {
  const results = [];

  // 1. Grid Size
  const is15x15 = gridSize.width === 15 && gridSize.height === 15;
  const is21x21 = gridSize.width === 21 && gridSize.height === 21;
  results.push({
    name: "Grid Size",
    passed: is15x15 || is21x21,
    message: is15x15 || is21x21 
      ? `Valid NYT size (${gridSize.width}x${gridSize.height}).` 
      : `NYT puzzles must be 15x15 (daily) or 21x21 (Sunday). Current size is ${gridSize.width}x${gridSize.height}.`
  });

  // 2. Rotational Symmetry
  let symmetryPassed = true;
  for (let i = 0; i < grid.length / 2; i++) {
    const oppIndex = grid.length - 1 - i;
    const isBlock1 = grid[i].type === 'block';
    const isBlock2 = grid[oppIndex].type === 'block';
    if (isBlock1 !== isBlock2) {
      symmetryPassed = false;
      break;
    }
  }
  results.push({
    name: "Rotational Symmetry",
    passed: symmetryPassed,
    message: symmetryPassed
      ? "Black squares have 180-degree rotational symmetry."
      : "Black squares are not symmetrically placed. Rotating the grid 180 degrees changes the pattern."
  });

  // 3. Maximum Word Counts
  let wordCountRule = { max: 78, desc: '15x15' };
  if (is21x21) {
    wordCountRule = { max: 140, desc: '21x21' };
  }
  
  const totalWords = acrossClues.length + downClues.length;
  // If we aren't a standard size, we just warn or apply the proportional logic, 
  // but NYT rejects non-standard sizes anyway. We'll use 78 as default fallback if not 21x21.
  const maxWords = is21x21 ? 140 : 78;
  const maxWordPassed = totalWords <= maxWords;
  
  results.push({
    name: "Maximum Word Counts",
    passed: maxWordPassed,
    message: maxWordPassed
      ? `Total words (${totalWords}) is within the NYT max (${maxWords}).`
      : `Too many words (${totalWords}). NYT allows a max of ${maxWords} for this size.`
  });

  // 4. Minimum Word Length & 5. Unchecked Squares
  // We need to calculate the length of every word in the grid to check for 2-letter words.
  // We also need to see if any cell doesn't belong to an across word AND a down word.
  
  let hasTooShortWords = false;
  let hasUncheckedSquares = false;

  // Build a map of which words a cell belongs to
  const cellAppearsInAcross = new Array(grid.length).fill(false);
  const cellAppearsInDown = new Array(grid.length).fill(false);

  // Helper to trace a word
  const traceWord = (startIndex, isAcross) => {
    let length = 0;
    let curr = startIndex;
    const step = isAcross ? 1 : gridSize.width;
    
    while (curr < grid.length) {
      // Check boundaries if across
      if (isAcross && curr !== startIndex && curr % gridSize.width === 0) {
        break; // Moved to next row
      }
      
      const cell = grid[curr];
      if (cell.type === 'block') break;
      
      length++;
      if (isAcross) {
        cellAppearsInAcross[curr] = true;
      } else {
        cellAppearsInDown[curr] = true;
      }
      curr += step;
    }
    return length;
  };

  // Trace from starts
  acrossClues.forEach(clue => {
    const len = traceWord(clue.cellId, true);
    if (len < 3) hasTooShortWords = true;
  });

  downClues.forEach(clue => {
    const len = traceWord(clue.cellId, false);
    if (len < 3) hasTooShortWords = true;
  });

  // Find unchecked squares (cells that are not blocks, and don't belong to both across and down)
  for (let i = 0; i < grid.length; i++) {
    if (grid[i].type !== 'block') {
      if (!cellAppearsInAcross[i] || !cellAppearsInDown[i]) {
        hasUncheckedSquares = true;
        break;
      }
    }
  }

  results.push({
    name: "Minimum Word Length",
    passed: !hasTooShortWords,
    message: !hasTooShortWords
      ? "All words are at least 3 letters long."
      : "Found words shorter than 3 letters. 1- and 2-letter words are forbidden."
  });

  results.push({
    name: "Unchecked Squares",
    passed: !hasUncheckedSquares,
    message: !hasUncheckedSquares
      ? "All letters cross across and down words (no unchecked squares)."
      : "Found unchecked squares. Every letter must be part of an Across AND a Down word."
  });

  return results;
};
