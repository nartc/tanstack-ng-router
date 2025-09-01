import { ChangeDetectionStrategy, Component, effect, input } from '@angular/core';
import type { RouterOptions } from '@tanstack/router-core';
import { Matches } from './matches';
import { injectRouter } from './router';

@Component({
    selector: 'router-root',
    template: `
        <matches />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Matches],
})
export class RouterRoot {
    router = injectRouter();
    options = input<
        Omit<
            RouterOptions<
                (typeof this.router)['routeTree'],
                NonNullable<(typeof this.router)['options']['trailingSlash']>,
                false,
                (typeof this.router)['history'],
                // TODO: (chau) what does it mean for Angular TS Router to hydrate?
                Record<string, any>
            >,
            'context'
        >
    >();
    context = input<
        RouterOptions<
            (typeof this.router)['routeTree'],
            NonNullable<(typeof this.router)['options']['trailingSlash']>,
            false,
            (typeof this.router)['history'],
            // TODO: (chau) what does it mean for Angular TS Router to hydrate?
            Record<string, any>
        >['context']
    >();

    constructor() {
        effect(() => {
            const options = this.options();
            const context = this.context();

            this.router.update({
                ...this.router.options,
                ...options,
                context: {
                    ...this.router.options.context,
                    ...context,
                },
            });
        });
    }
}
