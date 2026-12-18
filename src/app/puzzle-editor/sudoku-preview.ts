import { Component, computed, input } from '@angular/core';
import { SudokuPuzzle } from '../puzzles/puzzle';
import { SUDOKU_RULE } from '../puzzles/sudoku';

@Component({
  selector: 'app-sudoku-preview',
  template: `
    <h2>{{ puzzle().title }}</h2>
    <svg viewBox="-0.05 -0.05 9.1 9.1" role="img" aria-label="Sudoku mit 9 mal 9 Feldern">
      @for (cell of cells(); track $index) {
        @if (cell.given !== null) {
          <text [attr.x]="cell.x + 0.5" [attr.y]="cell.y + 0.5">{{ cell.given }}</text>
        } @else if (showSolution()) {
          <text class="solution" [attr.x]="cell.x + 0.5" [attr.y]="cell.y + 0.5">
            {{ cell.solution }}
          </text>
        }
      }
      @for (i of lines; track i) {
        <line [class.box]="i % 3 === 0" [attr.x1]="i" y1="0" [attr.x2]="i" y2="9" />
        <line [class.box]="i % 3 === 0" x1="0" [attr.y1]="i" x2="9" [attr.y2]="i" />
      }
    </svg>
    <p>{{ rule }}</p>
  `,
  styles: `
    :host {
      display: block;
      max-width: 44rem;
    }
    h2 {
      margin-top: 0;
      font-size: 1.6rem;
    }
    /* 14,4 von 16 cm Seitenbreite, wie im Druck */
    svg {
      display: block;
      width: 90%;
    }
    line {
      stroke: #111;
      stroke-width: 0.02;
      stroke-linecap: square;
    }
    line.box {
      stroke-width: 0.05;
    }
    text {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 0.55px;
      text-anchor: middle;
      dominant-baseline: central;
      fill: #111;
    }
    text.solution {
      fill: #888;
    }
  `,
})
export class SudokuPreview {
  readonly puzzle = input.required<SudokuPuzzle>();
  readonly showSolution = input(false);

  protected readonly rule = SUDOKU_RULE;
  protected readonly lines = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  protected readonly cells = computed(() => {
    const { givens, solution } = this.puzzle();
    return givens.flatMap((row, y) =>
      row.map((given, x) => ({ x, y, given, solution: solution[y][x] })),
    );
  });
}
