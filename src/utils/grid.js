/**
 * Grid initialization and numbering logic.
 */

export const createEmptyGrid = (width, height) => {
  return Array.from({ length: width * height }, (_, i) => ({
    id: i,
    x: i % width,
    y: Math.floor(i / width),
    type: 'empty', // 'empty', 'letter', 'block'
    value: '',
    number: null,
  }));
};

export const updateGridNumbering = (grid, width, height) => {
  let currentWordNumber = 1;
  const newGrid = [...grid];
  const newAcrossClues = [];
  const newDownClues = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const cell = newGrid[index];

      if (cell.type === 'block') {
        newGrid[index] = { ...cell, number: null };
        continue;
      }

      // Check if it's the start of an across word
      const isAcrossStart = (x === 0 || newGrid[y * width + (x - 1)].type === 'block') && 
                            // Only consider it a word if it can have at least 2 letters
                            (x < width - 1 && newGrid[y * width + (x + 1)].type !== 'block');

      // Check if it's the start of a down word
      const isDownStart = (y === 0 || newGrid[(y - 1) * width + x].type === 'block') &&
                          // Only consider it a word if it can have at least 2 letters
                          (y < height - 1 && newGrid[(y + 1) * width + x].type !== 'block');

      if (isAcrossStart || isDownStart) {
        newGrid[index] = { ...cell, number: currentWordNumber };
        
        if (isAcrossStart) {
          newAcrossClues.push({ number: currentWordNumber, cellId: index, hint: '' });
        }
        if (isDownStart) {
          newDownClues.push({ number: currentWordNumber, cellId: index, hint: '' });
        }

        currentWordNumber++;
      } else {
        newGrid[index] = { ...cell, number: null };
      }
    }
  }

  return { numberedGrid: newGrid, across: newAcrossClues, down: newDownClues };
};
