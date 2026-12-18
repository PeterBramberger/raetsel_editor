import { Component, computed, input } from '@angular/core';
import { crosswordClues } from '../puzzles/crossword';
import { CrosswordPuzzle } from '../puzzles/puzzle';

/** Feldgröße wie im Druck: 10 von 160 mm Seitenbreite. */
const CELL_PERCENT = (10 / 160) * 100;

@Component({
  selector: 'app-crossword-preview',
  template: `
    <h2>{{ puzzle().title }}</h2>
    <div class="page">
      <div
        class="grid"
        role="img"
        [attr.aria-label]="'Kreuzworträtsel mit ' + columns() + ' mal ' + rows() + ' Feldern'"
        [style.width.%]="columns() * cellPercent"
        [style.grid-template-columns]="'repeat(' + columns() + ', 1fr)'"
      >
        @for (cell of cells(); track $index) {
          <span [class.letter]="cell.letter !== null">
            @if (cell.number) {
              <small class="number">{{ cell.number }}</small>
            }
            @if (cell.solutionIndex) {
              <small class="circle">{{ cell.solutionIndex }}</small>
            }
            @if (showSolution() && cell.letter) {
              <b>{{ cell.letter }}</b>
            }
          </span>
        }
      </div>

      @if (puzzle().solutionWord; as solution) {
        <h3>Lösungswort</h3>
        <div class="solution-word" [style.width.%]="solution.word.length * cellPercent">
          @for (letter of solution.word; track $index) {
            <span class="letter">
              <small class="circle">{{ $index + 1 }}</small>
              @if (showSolution()) {
                <b>{{ letter }}</b>
              }
            </span>
          }
        </div>
      }
    </div>

    <div class="clues">
      @for (group of clues(); track group.heading) {
        <section>
          <h3>{{ group.heading }}</h3>
          <ol>
            @for (clue of group.clues; track clue.number) {
              <li>
                <span class="clue-number">{{ clue.number }}</span>
                <span>{{ clue.text }}</span>
              </li>
            }
          </ol>
        </section>
      }
    </div>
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
    .grid,
    .solution-word {
      display: grid;
      font-family: Arial, Helvetica, sans-serif;
      color: #111;
    }
    .solution-word {
      grid-auto-flow: column;
      grid-auto-columns: 1fr;
    }
    .grid > span,
    .solution-word > span {
      position: relative;
      display: grid;
      place-items: center;
      aspect-ratio: 1;
      min-width: 0;
    }
    .letter {
      outline: 1px solid #111;
      outline-offset: -0.5px;
    }
    b {
      color: #666;
      font-size: 3.4cqw;
      font-weight: bold;
    }
    .number {
      position: absolute;
      top: 0.15cqw;
      left: 0.35cqw;
      font-size: 1.4cqw;
      line-height: 1;
    }
    .circle {
      position: absolute;
      right: 0.25cqw;
      bottom: 0.25cqw;
      display: grid;
      place-items: center;
      width: 2.2cqw;
      height: 2.2cqw;
      border: 1px solid #111;
      border-radius: 50%;
      font-size: 1.3cqw;
      line-height: 1;
    }
    h3 {
      margin: 1rem 0 0.4rem;
    }
    .clues {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }
    ol {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 0.2rem;
    }
    .clue-number {
      flex: none;
      min-width: 1.5rem;
      text-align: right;
      font-weight: bold;
    }
  `,
})
export class CrosswordPreview {
  readonly puzzle = input.required<CrosswordPuzzle>();
  readonly showSolution = input(false);

  protected readonly cellPercent = CELL_PERCENT;
  protected readonly columns = computed(() => this.puzzle().grid[0].length);
  protected readonly rows = computed(() => this.puzzle().grid.length);
  protected readonly clues = computed(() => crosswordClues(this.puzzle()));
  protected readonly cells = computed(() => {
    const { grid, entries, solutionWord } = this.puzzle();
    const numbers = new Map(entries.map((e) => [`${e.cells[0].x},${e.cells[0].y}`, e.number]));
    const solution = new Map(
      (solutionWord?.cells ?? []).map((c, i) => [`${c.x},${c.y}`, i + 1] as const),
    );
    return grid.flatMap((row, y) =>
      row.map((letter, x) => ({
        letter,
        number: numbers.get(`${x},${y}`),
        solutionIndex: solution.get(`${x},${y}`),
      })),
    );
  });
}
