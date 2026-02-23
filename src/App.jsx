import React, { useState, useEffect } from 'react';
import './App.css';
import { createEmptyGrid, updateGridNumbering } from './utils/grid';
import Chatbot from './components/Chatbot';
import { validateGrid } from './utils/validation';
import ValidationModal from './components/ValidationModal';
import DialogModal from './components/DialogModal';

function App() {
  const [gridSize, setGridSize] = useState({ width: 15, height: 15 });
  const [grid, setGrid] = useState([]);
  const [acrossClues, setAcrossClues] = useState([]);
  const [downClues, setDownClues] = useState([]);
  const [activeTool, setActiveTool] = useState('letter'); // 'letter' or 'block'
  const [activeCell, setActiveCell] = useState(null); // the currently focused cell index
  const [playMode, setPlayMode] = useState(false);
  const [playerGrid, setPlayerGrid] = useState([]);
  const [showValidation, setShowValidation] = useState(false);
  const [validationResults, setValidationResults] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [savedPuzzles, setSavedPuzzles] = useState([]);
  const [currentPuzzleId, setCurrentPuzzleId] = useState(null);
  const [dialogConfig, setDialogConfig] = useState(null);

  const confirmAction = (title, message, onConfirm, confirmText = "Confirm") => {
    setDialogConfig({
      type: 'confirm',
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setDialogConfig(null);
      },
      onCancel: () => setDialogConfig(null),
      confirmText
    });
  };

  const alertMessage = (title, message) => {
    setDialogConfig({
      type: 'alert',
      title,
      message,
      onConfirm: () => setDialogConfig(null),
      confirmText: "OK"
    });
  };

  // Initialize from local storage or create empty on mount
  useEffect(() => {
    const saved = localStorage.getItem('crossword-draft');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        if (data.gridSize && data.grid && data.acrossClues && data.downClues) {
          setGridSize(data.gridSize);
          setGrid(data.grid);
          setAcrossClues(data.acrossClues);
          setDownClues(data.downClues);
          setCurrentPuzzleId(data.id || null);
          setIsLoaded(true);
          return;
        }
      } catch (err) {}
    }
    
    // Fallback: create empty grid
    const emptyGrid = createEmptyGrid(15, 15);
    const { numberedGrid, across, down } = updateGridNumbering(emptyGrid, 15, 15);
    setGridSize({ width: 15, height: 15 });
    setGrid(numberedGrid);
    setAcrossClues(across);
    setDownClues(down);
    setIsLoaded(true);
  }, []);

  // Auto-save to local storage
  useEffect(() => {
    if (isLoaded) {
      const puzzleData = { id: currentPuzzleId, gridSize, grid, acrossClues, downClues };
      localStorage.setItem('crossword-draft', JSON.stringify(puzzleData));
    }
  }, [gridSize, grid, acrossClues, downClues, currentPuzzleId, isLoaded]);

  const handleGridSizeChange = (val) => {
    setGridSize({ width: val, height: val });
    const emptyGrid = createEmptyGrid(val, val);
    const { numberedGrid, across, down } = updateGridNumbering(emptyGrid, val, val);
    setGrid(numberedGrid);
    setAcrossClues(across);
    setDownClues(down);
    setActiveCell(null);
    setCurrentPuzzleId(null);
  };

  // Handle cell clicks for tools
  const handleCellClick = (index) => {
    if (playMode) {
      const currentGrid = playerGrid;
      if (currentGrid[index].type !== 'block') {
        setActiveCell(index);
      }
      return;
    }
    
    const newGrid = [...grid];
    if (activeTool === 'block') {
      newGrid[index].type = newGrid[index].type === 'block' ? 'empty' : 'block';
      newGrid[index].value = '';
    } else {
      setActiveCell(index);
    }

    const { numberedGrid, across, down } = updateGridNumbering(newGrid, gridSize.width, gridSize.height);
    setGrid(numberedGrid);
    
    // Preserve existing clue hints
    const mergeHints = (newClues, oldClues) => {
      return newClues.map(nc => {
        const old = oldClues.find(oc => oc.cellId === nc.cellId);
        return old ? { ...nc, hint: old.hint } : nc;
      });
    };
    
    setAcrossClues(mergeHints(across, acrossClues));
    setDownClues(mergeHints(down, downClues));
  };

  // Listen for typing letters globally when a cell is active
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (activeCell === null) return;
      if (!playMode && activeTool !== 'letter') return;
      
      const currentGrid = playMode ? playerGrid : grid;
      const newGrid = [...currentGrid];
      const cell = newGrid[activeCell];
      if (cell.type === 'block') return; // Can't type on blocks
      
      if (e.key.match(/^[a-zA-Z]$/)) {
        cell.value = e.key.toUpperCase();
        if (!playMode) cell.type = 'letter';
        
        if (playMode) {
          setPlayerGrid(newGrid);
        } else {
          setGrid(newGrid);
        }
        
        // Auto-advance to the right (simple logic for now)
        if (activeCell + 1 < gridSize.width * gridSize.height && currentGrid[activeCell + 1].type !== 'block') {
          setActiveCell(activeCell + 1);
        }
      } else if (e.key === 'Backspace') {
        cell.value = '';
        if (!playMode) cell.type = 'empty';
        
        if (playMode) {
          setPlayerGrid(newGrid);
        } else {
          setGrid(newGrid);
        }
      } else if (e.key === 'ArrowRight' && activeCell % gridSize.width < gridSize.width - 1) {
        setActiveCell(activeCell + 1);
      } else if (e.key === 'ArrowLeft' && activeCell % gridSize.width > 0) {
        setActiveCell(activeCell - 1);
      } else if (e.key === 'ArrowDown' && Math.floor(activeCell / gridSize.width) < gridSize.height - 1) {
        setActiveCell(activeCell + gridSize.width);
      } else if (e.key === 'ArrowUp' && Math.floor(activeCell / gridSize.width) > 0) {
        setActiveCell(activeCell - gridSize.width);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeCell, activeTool, grid, playerGrid, gridSize, playMode]);

  const togglePlayMode = () => {
    if (!playMode) {
      setPlayerGrid(grid.map(c => ({ ...c, value: '' })));
      setActiveCell(null);
    }
    setPlayMode(!playMode);
  };

  const handleSave = () => {
    const puzzleData = { gridSize, grid, acrossClues, downClues };
    const saved = JSON.parse(localStorage.getItem('crossword-saved-puzzles') || '[]');
    let puzzleId = currentPuzzleId;
    let puzzleName = `Puzzle from ${new Date().toLocaleString()}`;

    if (puzzleId) {
      // Update existing puzzle
      const existingIndex = saved.findIndex(p => p.id === puzzleId);
      if (existingIndex !== -1) {
        saved[existingIndex].data = puzzleData;
        saved[existingIndex].lastModified = Date.now();
        puzzleName = saved[existingIndex].name;
      } else {
        // ID exists but puzzle not found (edge case), create new
        puzzleId = Date.now().toString();
        const newPuzzle = {
          id: puzzleId,
          name: puzzleName,
          lastModified: Date.now(),
          data: puzzleData
        };
        saved.push(newPuzzle);
      }
    } else {
      // Create new puzzle
      puzzleId = Date.now().toString();
      const newPuzzle = {
        id: puzzleId,
        name: puzzleName,
        lastModified: Date.now(),
        data: puzzleData
      };
      saved.push(newPuzzle);
    }

    localStorage.setItem('crossword-saved-puzzles', JSON.stringify(saved));
    setCurrentPuzzleId(puzzleId);
    alertMessage("Success", `Saved "${puzzleName}"`);
  };

  const handleClone = () => {
    const puzzleData = { gridSize, grid, acrossClues, downClues };
    const saved = JSON.parse(localStorage.getItem('crossword-saved-puzzles') || '[]');
    
    // Find base name if cloning an existing saved puzzle
    let baseName = "Crossword";
    if (currentPuzzleId) {
      const existing = saved.find(p => p.id === currentPuzzleId);
      if (existing) {
        // Strip " (Copy)" if it exists so we don't get "Crossword (Copy) (Copy)"
        baseName = existing.name.replace(/\s*\(Copy.*\)$/, '');
      }
    }

    const newId = Date.now().toString();
    const newName = `${baseName} (Copy ${new Date().toLocaleTimeString()})`;
    
    const newPuzzle = {
      id: newId,
      name: newName,
      lastModified: Date.now(),
      data: puzzleData
    };
    
    saved.push(newPuzzle);
    localStorage.setItem('crossword-saved-puzzles', JSON.stringify(saved));
    setCurrentPuzzleId(newId);
    alertMessage("Puzzle Cloned", `Cloned as "${newName}"`);
  };

  const handleOpenLoad = () => {
    const saved = JSON.parse(localStorage.getItem('crossword-saved-puzzles') || '[]');
    setSavedPuzzles(saved);
    setShowLoadModal(true);
  };

  const handleLoadPuzzle = (puzzle) => {
    confirmAction(
      "Load Puzzle",
      `Load "${puzzle.name}"? Current unsaved progress will be replaced.`,
      () => {
        setGridSize(puzzle.data.gridSize);
        setGrid(puzzle.data.grid);
        setAcrossClues(puzzle.data.acrossClues);
        setDownClues(puzzle.data.downClues);
        setCurrentPuzzleId(puzzle.id);
        setActiveCell(null);
        setShowLoadModal(false);
      },
      "Load Puzzle"
    );
  };

  const handleDeletePuzzle = (id) => {
    confirmAction(
      "Delete Puzzle",
      "Delete this saved puzzle?",
      () => {
        const saved = savedPuzzles.filter(p => p.id !== id);
        setSavedPuzzles(saved);
        localStorage.setItem('crossword-saved-puzzles', JSON.stringify(saved));
        if (currentPuzzleId === id) {
          setCurrentPuzzleId(null);
        }
      },
      "Delete"
    );
  };

  const handleClear = () => {
    confirmAction(
      "Clear Puzzle", 
      "Are you sure you want to clear the puzzle? This cannot be undone.",
      () => handleGridSizeChange(gridSize.width),
      "Clear Grid"
    );
  };

  if (!isLoaded) return null;

  return (
    <div className="app-container">
      <header className="app-header glass-panel">
        <h1>Crossword Creator {currentPuzzleId && <span style={{fontSize: '0.8rem', color: 'var(--color-text-dim)', marginLeft: '10px'}}>(Saved)</span>}</h1>
        <div className="settings">
          <button className="btn btn-secondary" onClick={handleSave}>Save</button>
          <button className="btn btn-secondary" style={{ marginLeft: '10px' }} onClick={handleClone}>Clone</button>
          <button className="btn btn-secondary" style={{ marginLeft: '10px' }} onClick={handleOpenLoad}>Load</button>
          <button className="btn btn-secondary" style={{ marginLeft: '10px' }} onClick={handleClear}>Clear</button>
          <label style={{ marginLeft: '20px' }}>
            Grid Size:
            <select
              value={gridSize.width}
              onChange={(e) => {
                const val = parseInt(e.target.value);
                handleGridSizeChange(val);
              }}
              className="input-premium"
              style={{ marginLeft: '10px' }}
              disabled={playMode}
            >
              <option value={10}>10 x 10</option>
              <option value={15}>15 x 15</option>
              <option value={20}>20 x 20</option>
              <option value={21}>21 x 21</option>
            </select>
          </label>
          <button 
            className={`btn ${playMode ? 'btn-active' : 'btn-primary'}`} 
            style={{ marginLeft: '15px' }}
            onClick={togglePlayMode}
          >
            {playMode ? 'Exit Play Mode' : 'Test Play'}
          </button>
        </div>
      </header>

      <main className="app-main">
        <aside className="tools-panel glass-panel">
          <h2>{playMode ? "Play Mode" : "Tools"}</h2>
          {playMode ? (
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-dim)' }}>
              You are currently playing your puzzle. Switch out of Play Mode to edit the grid.
            </p>
          ) : (
            <div className="tool-buttons">
              <button 
                className={`btn ${activeTool === 'letter' ? 'btn-primary btn-active' : 'btn-secondary'}`}
                onClick={() => setActiveTool('letter')}
              >Type Letter</button>
              <button 
                className={`btn ${activeTool === 'block' ? 'btn-primary btn-active' : 'btn-secondary'}`}
                onClick={() => setActiveTool('block')}
              >Place Block</button>
              <button
                className="btn btn-secondary"
                style={{ marginTop: '1rem', width: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                onClick={() => {
                  const results = validateGrid(grid, gridSize, acrossClues, downClues);
                  setValidationResults(results);
                  setShowValidation(true);
                }}
              >
                Check NYT Rules
              </button>
            </div>
          )}
        </aside>

        <section className="grid-area glass-panel">
          <div 
            className="crossword-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${gridSize.width}, 1fr)`,
              gap: '1px',
              backgroundColor: 'var(--color-grid-lines)',
              border: '2px solid var(--color-grid-lines)',
              width: '100%',
              maxWidth: 'min(70vh, 600px)',
              margin: '0 auto'
            }}
          >
            {(playMode ? playerGrid : grid).map((cell, index) => (
              <div 
                key={cell.id} 
                className={`grid-cell ${cell.type === 'block' ? 'cell-block' : 'cell-empty'}`}
                onClick={() => handleCellClick(index)}
                style={{
                  aspectRatio: '1 / 1',
                  backgroundColor: cell.type === 'block' ? 'var(--color-grid-block)' : 
                                   activeCell === index ? 'var(--color-grid-highlight-cell)' : 'var(--color-grid-bg)',
                  position: 'relative',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: gridSize.width >= 20 ? '0.9rem' : '1.2rem',
                  fontWeight: '600',
                  color: 'var(--color-grid-text)',
                  outline: activeCell === index ? '2px solid var(--color-accent)' : 'none',
                  zIndex: activeCell === index ? 10 : 1
                }}
              >
                {cell.number && (
                  <span style={{
                    position: 'absolute',
                    top: '2px',
                    left: '2px',
                    fontSize: gridSize.width >= 20 ? '0.45rem' : '0.6rem',
                    lineHeight: '1'
                  }}>{cell.number}</span>
                )}
                {cell.value}
              </div>
            ))}
          </div>
        </section>

        <aside className="clues-panel glass-panel">
          <h2>Clues</h2>
          <div className="clues-container">
            <div className="clue-section">
              <h3>Across</h3>
              {acrossClues.length === 0 ? <p className="empty-clues">No words yet</p> : (
                <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {acrossClues.map(c => (
                    <li key={c.number} style={{ display: 'flex', gap: '0.5rem', fontSize: '0.9rem' }}>
                      <strong>{c.number}.</strong>
                      {playMode ? (
                        <span style={{ flex: 1, padding: '0.25rem 0.5rem' }}>{c.hint || "-"}</span>
                      ) : (
                        <input 
                          type="text" 
                          value={c.hint} 
                          placeholder="Enter clue..." 
                          className="input-premium" 
                          style={{ flex: 1, padding: '0.25rem 0.5rem' }}
                          onChange={(e) => {
                            const newAcross = [...acrossClues];
                            const idx = newAcross.findIndex(x => x.number === c.number);
                            if (idx !== -1) {
                              newAcross[idx] = { ...newAcross[idx], hint: e.target.value };
                              setAcrossClues(newAcross);
                            }
                          }}
                        />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="clue-section">
              <h3>Down</h3>
              {downClues.length === 0 ? <p className="empty-clues">No words yet</p> : (
                <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {downClues.map(c => (
                    <li key={c.number} style={{ display: 'flex', gap: '0.5rem', fontSize: '0.9rem' }}>
                      <strong>{c.number}.</strong>
                      {playMode ? (
                        <span style={{ flex: 1, padding: '0.25rem 0.5rem' }}>{c.hint || "-"}</span>
                      ) : (
                        <input 
                          type="text" 
                          value={c.hint} 
                          placeholder="Enter clue..." 
                          className="input-premium" 
                          style={{ flex: 1, padding: '0.25rem 0.5rem' }}
                          onChange={(e) => {
                            const newDown = [...downClues];
                            const idx = newDown.findIndex(x => x.number === c.number);
                            if (idx !== -1) {
                              newDown[idx] = { ...newDown[idx], hint: e.target.value };
                              setDownClues(newDown);
                            }
                          }}
                        />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </aside>
      </main>
      
      <Chatbot acrossClues={acrossClues} downClues={downClues} />
      <ValidationModal 
        isOpen={showValidation} 
        onClose={() => setShowValidation(false)} 
        results={validationResults} 
      />
      {showLoadModal && (
        <div className="modal-overlay" style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div className="glass-panel" style={{ width: '450px', maxHeight: '80vh', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            <h2 style={{ marginTop: 0 }}>Saved Puzzles</h2>
            {savedPuzzles.length === 0 ? (
              <p>No saved puzzles found.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, overflowY: 'auto' }}>
                {savedPuzzles.sort((a, b) => b.lastModified - a.lastModified).map(p => (
                  <li key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '10px 0', padding: '10px', backgroundColor: p.id === currentPuzzleId ? 'rgba(50, 150, 255, 0.1)' : 'rgba(255,255,255,0.05)', border: p.id === currentPuzzleId ? '1px solid rgba(50, 150, 255, 0.3)' : 'border: 1px solid transparent', borderRadius: '8px' }}>
                    <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>
                      {p.name}
                      {p.id === currentPuzzleId && <span style={{ marginLeft: '10px', fontSize: '0.75rem', color: 'var(--color-primary)', backgroundColor: 'rgba(50, 150, 255, 0.2)', padding: '2px 6px', borderRadius: '4px' }}>Current</span>}
                    </span>
                    <div style={{ display: 'flex' }}>
                      <button className="btn btn-primary" style={{ marginRight: '5px', padding: '5px 10px', fontSize: '0.8rem' }} onClick={() => handleLoadPuzzle(p)}>Load</button>
                      <button className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '0.8rem', backgroundColor: 'rgba(255,50,50,0.2)', border: '1px solid rgba(255,50,50,0.5)' }} onClick={() => handleDeletePuzzle(p.id)}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <button className="btn btn-secondary" style={{ marginTop: '1rem', width: '100%' }} onClick={() => setShowLoadModal(false)}>Close</button>
          </div>
        </div>
      )}
      <DialogModal config={dialogConfig} />
    </div>
  );
}

export default App;
