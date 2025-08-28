import {
    assertInInjectionContext,
    computed,
    effect,
    inject,
    Injector,
    runInInjectionContext,
    signal,
    type Signal,
} from '@angular/core';
import { last, type ParsedLocation } from '@tanstack/router-core';
import { match } from './match';
import { injectRouter } from './router';
import { routerState } from './router-state';

export interface LocationResult {
    activeLocation: Signal<ParsedLocation> & { set: (location: ParsedLocation) => void };
    getFromPath: (from?: string) => Signal<string>;
}

export function activeLocation({
    location,
    injector,
}: {
    location?: ParsedLocation;
    injector?: Injector;
}): LocationResult {
    !injector && assertInInjectionContext(activeLocation);

    if (!injector) {
        injector = inject(Injector);
    }

    return runInInjectionContext(injector, () => {
        const router = injectRouter();
        // we are not using a variable here for router state location
        // since we need to only calculate that if the location is not passed in.
        // It can result in unnecessary history actions if we do that.
        const activeLocation = signal(location ?? routerState({ select: (s) => s.location })());
        const customActiveLocation = signal(location);

        effect(() => {
            activeLocation.set(customActiveLocation() ?? routerState({ select: (s) => s.location })());
        });

        const matchIndex = match({ strict: false, select: (match) => match.index });

        const getFromPath = (from?: string) =>
            computed(() => {
                const activeLocationMatches = router.matchRoutes(customActiveLocation() ?? activeLocation(), {
                    _buildLocation: false,
                });

                const activeLocationMatch = last(activeLocationMatches);

                return from ?? activeLocationMatch?.fullPath ?? router.state.matches[matchIndex()]!.fullPath;
            });

        return {
            activeLocation: Object.assign(activeLocation.asReadonly(), {
                set: customActiveLocation.set.bind(customActiveLocation),
            }),
            getFromPath,
        };
    });
}
