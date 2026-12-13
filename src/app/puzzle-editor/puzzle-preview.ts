import { Component, computed, input } from '@angular/core';
import {
  cellSize,
  SearchPuzzle,
  solutionCells,
  solutionHeading,
  wordColumns,
} from '../puzzles/puzzle';

@Component({
  selector: 'app-puzzle-preview',
  template: `
    <h2>{{ puzzle().title }}</h2>
    <div class="page">
      <div
        class="grid"
        role="img"
        [attr.aria-label]="label()"
        [style.width.%]="columns() * cellPercent()"
        [style.font-size.cqw]="cellPercent() * 0.75"
        [style.grid-template-columns]="'repeat(' + columns() + ', 1fr)'"
      >
        @for (letter of letters(); track $index) {
          <span [class.solution]="showSolution() && solution().has($index)">{{ letter }}</span>
        }
      </div>
    </div>
    <h3>{{ heading() }}</h3>
    <ul [style.column-count]="wordColumns()">
      @for (placement of puzzle().placements; track $index) {
        <li>{{ placement.text }}</li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      max-width: 44rem;
    }
    h2 {
      margin-top: 0;
      font-size: 1.6rem;
      overflow-wrap: anywhere;
    }
    .page {
      container-type: inline-size;
    }
    .grid {
      display: grid;
      box-sizing: border-box;
      border: 1px solid #111;
      font-family: Arial, Helvetica, sans-serif;
      line-height: 1;
      color: #111;
    }
    .grid span {
      display: grid;
      place-items: center;
      aspect-ratio: 1;
      min-width: 0;
    }
    .solution {
      background: #d2d2d2;
      font-weight: bold;
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    li {
      break-inside: avoid;
      overflow-wrap: anywhere;
    }
  `,
})
export class PuzzlePreview {
  readonly puzzle = input.required<SearchPuzzle>();
  readonly showSolution = input(false);

  protected readonly columns = computed(() => this.puzzle().grid[0].length);
  protected readonly letters = computed(() => this.puzzle().grid.flat());
  protected readonly solution = computed(() => solutionCells(this.puzzle()));
  protected readonly wordColumns = computed(() => wordColumns(this.puzzle()));
  protected readonly heading = computed(() => solutionHeading(this.puzzle()));
  /** Zellbreite als Anteil der 160 mm zwischen den Seitenrändern. */
  protected readonly cellPercent = computed(() => (cellSize(this.puzzle()) / 160) * 100);
  protected readonly label = computed(
    () =>
      `${this.puzzle().type === 'number-search' ? 'Zifferngitter' : 'Buchstabengitter'} mit ${this.columns()} mal ${this.puzzle().grid.length} Feldern`,
  );
}
