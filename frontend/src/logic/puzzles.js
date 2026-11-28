const rows = [ // 0 son casillas vacias, cada cadena es una fila del tablero
  "530070000",
  "600195000",
  "098000060",
  "800060003",
  "400803001",
  "700020006",
  "060000280",
  "000419005",
  "000080079",
];

export const starterPuzzle = rows.flatMap((row) =>
  row.split("").map((value) => (value === "0" ? "" : value))
);