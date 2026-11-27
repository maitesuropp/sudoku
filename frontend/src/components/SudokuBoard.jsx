import { useState } from "react";
import { hasDuplicateInRow } from "../logic/validateMove";

const EMPTY_BOARD = Array(81).fill("");

export default function SudokuBoard() {
  const [cells, setCells] = useState(EMPTY_BOARD);

  function handleChange(index, value) {
    const digit = value.replace(/[^1-9]/g, "").slice(-1);
    const nextCells = [...cells];
    nextCells[index] = digit;
    setCells(nextCells);
  }

  return (
    <div className="sudoku-board" aria-label="Tablero de Sudoku">
      {cells.map((value, index) => {
        const row = Math.floor(index / 9);
        const column = index % 9;
        const classes = [
          "sudoku-cell",
          column % 3 === 2 && column !== 8 ? "box-right" : "",
          row % 3 === 2 && row !== 8 ? "box-bottom" : "",
          value && hasDuplicateInRow(cells, row, column, value) ? "duplicate" : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
        <input aria-invalid={value !== "" && hasDuplicateInRow(cells, row, column, value)}
            key={index}
            className={classes}
            aria-label={`Fila ${row + 1}, columna ${column + 1}`}
            inputMode="numeric"
            value={value}
            onChange={(event) => handleChange(index, event.target.value)}
          />
        );
      })}
    </div>
  );
}