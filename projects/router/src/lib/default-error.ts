import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ERROR_COMPONENT_CONTEXT } from './route';

@Component({
    selector: 'default-error,DefaultError',
    template: `
        <div style="display:flex; align-items: center; gap: .5rem">
            <strong style="font-size: 1rem">Something went wrong!</strong>
            <button
                style="appearance: none; font-size: .6em; border: 1px solid currentColor; padding: .1rem .2rem; font-weight: bold; border-radius: .25rem"
                (click)="show.set(!show())"
            >
                {{ show() ? 'Hide error' : 'Show error' }}
            </button>
        </div>
        <div style="height: .25rem"></div>
        @if (show()) {
            <div>
                <pre
                    style="font-size: .7em; border: 1px solid red; border-radius: .25rem; padding: .3rem; color: red; overflow: auto"
                >
                    <code>{{errorContext.error.message ?? null}}</code>
                </pre>
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    styles: `
        :host {
            display: block;
            padding: 0.5rem;
            max-width: 100%;
        }
    `,
})
export class DefaultError {
    // default to show when in dev mode
    protected show = signal(!!ngDevMode);
    protected errorContext = inject(ERROR_COMPONENT_CONTEXT);
}
