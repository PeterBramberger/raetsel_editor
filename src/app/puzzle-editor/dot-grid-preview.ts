import { Component, computed, input } from '@angular/core';
import { DotGridPuzzle } from '../puzzles/puzzle';

@Component({
  selector: 'app-dot-grid-preview',
  template: `
    <h2>{{ puzzle().title }}</h2>
    @for (withFigure of [false, true]; track withFigure) {
      <svg
        viewBox="-1.5 -1.5 103 103"
        role="img"
        [attr.aria-label]="withFigure ? 'Vorgezeichnete Figur' : 'Leeres Punkteraster'"
      >
        @if (withFigure) {
          @for (edge of puzzle().edges; track $index) {
            <line
              [attr.x1]="edge[0].x * stepX()"
              [attr.y1]="edge[0].y * stepY()"
              [attr.x2]="edge[1].x * stepX()"
              [attr.y2]="edge[1].y * stepY()"
            />
          }
        }
        @for (dot of dots(); track $index) {
          <circle [attr.cx]="dot.x" [attr.cy]="dot.y" r="1" />
        }
      </svg>
    }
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
    /* 10 von 16 cm Seitenbreite, wie im Druck */
    svg {
      display: block;
      width: 62.5%;
      margin-bottom: 12%;
    }
    line {
      stroke: #111;
      stroke-width: 1;
      stroke-linecap: round;
    }
    circle {
      fill: #111;
    }
  `,
})
export class DotGridPreview {
  readonly puzzle = input.required<DotGridPuzzle>();

  protected readonly stepX = computed(() => 100 / (this.puzzle().columns - 1));
  protected readonly stepY = computed(() => 100 / (this.puzzle().rows - 1));
  protected readonly dots = computed(() => {
    const { columns, rows } = this.puzzle();
    return Array.from({ length: columns * rows }, (_, i) => ({
      x: (i % columns) * this.stepX(),
      y: Math.floor(i / columns) * this.stepY(),
    }));
  });
}
